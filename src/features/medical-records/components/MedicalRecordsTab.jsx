import { Pencil } from 'lucide-react'
import { useMemo, useState } from 'react'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'
import SearchField from '@/components/ui/SearchField'
import { PERMISSIONS as P } from '@/constants/permissions'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { formatDate } from '@/utils/date'
import MedicalRecordForm from './MedicalRecordForm'

export default function MedicalRecordsTab({ patient }) {
  const { can } = useAuth()
  const { staffById } = useLookups()
  const query = entities.medicalRecords.useList()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new, object = editing

  const records = useMemo(
    () =>
      (query.data ?? [])
        .filter((r) => r.patientId === patient.id)
        .filter((r) => !q.trim() || `${r.diagnosis} ${r.notes}`.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [query.data, patient.id, q],
  )

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning-strong">
        Demo records with fictional content. Nothing here is medical advice and no diagnosis is generated automatically.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchField value={q} onChange={setQ} placeholder="Search diagnosis or notes" label="Search medical records" className="min-w-60 flex-1" />
        {can(P.RECORDS_WRITE) && <Button onClick={() => setEditing(null)}>Add visit note</Button>}
      </div>
      {records.length === 0 ? (
        <EmptyState title="No records found" description={q ? 'Try a different search.' : 'No visit notes have been recorded yet.'} />
      ) : (
        <ol className="flex flex-col gap-3">
          {records.map((r) => (
            <li key={r.id} className="rounded-2xl bg-shell p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold">{r.diagnosis}</h3>
                  <p className="text-[13px] text-muted">
                    {formatDate(r.date)} with {staffById.get(r.doctorId)?.name}
                  </p>
                </div>
                {can(P.RECORDS_WRITE) && (
                  <Button variant="outline" size="sm" icon={Pencil} onClick={() => setEditing(r)} aria-label={`Edit note from ${formatDate(r.date)}`}>
                    Edit
                  </Button>
                )}
              </div>
              <p className="mt-2 text-sm">{r.notes}</p>
            </li>
          ))}
        </ol>
      )}
      <Modal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? 'Edit visit note' : 'Add visit note'} description={patient.name}>
        {editing !== undefined && <MedicalRecordForm patient={patient} record={editing} onDone={() => setEditing(undefined)} />}
      </Modal>
    </div>
  )
}
