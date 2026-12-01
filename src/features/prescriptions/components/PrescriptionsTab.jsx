import { Pencil } from 'lucide-react'
import { useMemo, useState } from 'react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'
import { PERMISSIONS as P } from '@/constants/permissions'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { formatDate } from '@/utils/date'
import PrescriptionForm from './PrescriptionForm'

export default function PrescriptionsTab({ patient }) {
  const { can } = useAuth()
  const { staffById } = useLookups()
  const query = entities.prescriptions.useList()
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new

  const list = useMemo(
    () => (query.data ?? []).filter((r) => r.patientId === patient.id).sort((a, b) => b.date.localeCompare(a.date)),
    [query.data, patient.id],
  )

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning-strong">
        Demo data only. These prescriptions are fictional, are not medical advice, and Carevia never recommends medication.
      </p>
      {can(P.PRESCRIPTIONS_WRITE) && (
        <div>
          <Button onClick={() => setEditing(null)}>Create prescription</Button>
        </div>
      )}
      {list.length === 0 ? (
        <EmptyState title="No prescriptions" description="Prescription history will appear here." />
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((rx) => (
            <li key={rx.id} className="rounded-2xl bg-shell p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{formatDate(rx.date)}</p>
                  <p className="text-[13px] text-muted">Prescribed by {staffById.get(rx.doctorId)?.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={rx.status === 'active' ? 'success' : 'neutral'}>{rx.status === 'active' ? 'Active' : 'Completed'}</Badge>
                  {can(P.PRESCRIPTIONS_WRITE) && (
                    <Button variant="outline" size="sm" icon={Pencil} onClick={() => setEditing(rx)} aria-label={`Edit prescription from ${formatDate(rx.date)}`}>
                      Edit
                    </Button>
                  )}
                </div>
              </div>
              <ul className="mt-3 flex flex-col gap-2">
                {rx.items.map((item) => (
                  <li key={item.id} className="rounded-xl bg-surface px-3 py-2 text-sm">
                    <span className="font-bold">{item.medication}</span>, {item.dosage}
                    <span className="block text-muted">{item.instructions}</span>
                  </li>
                ))}
              </ul>
              {rx.notes && <p className="mt-2 text-sm text-muted">{rx.notes}</p>}
            </li>
          ))}
        </ul>
      )}
      <Modal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? 'Edit prescription' : 'Create prescription'} description={patient.name} size="lg">
        {editing !== undefined && <PrescriptionForm patient={patient} prescription={editing} onDone={() => setEditing(undefined)} />}
      </Modal>
    </div>
  )
}
