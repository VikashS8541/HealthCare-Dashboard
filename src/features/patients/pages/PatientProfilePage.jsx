import { Archive, ArchiveRestore, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import PageHeader from '@/components/layout/PageHeader'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'
import QueryBoundary from '@/components/ui/QueryBoundary'
import Tabs from '@/components/ui/Tabs'
import { PERMISSIONS as P } from '@/constants/permissions'
import MedicalRecordsTab from '@/features/medical-records/components/MedicalRecordsTab'
import PrescriptionsTab from '@/features/prescriptions/components/PrescriptionsTab'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useToast } from '@/hooks/useToast'
import { ageFromDob, formatDate } from '@/utils/date'
import AccessTab from '../components/AccessTab'
import PatientForm from '../components/PatientForm'
import PatientSummaryTab from '../components/PatientSummaryTab'
import RestrictedChart from '../components/RestrictedChart'
import { usePatientAccess } from '../hooks/usePatientAccess'

export default function PatientProfilePage() {
  const { patientId } = useParams()
  const navigate = useNavigate()
  const { can } = useAuth()
  const toast = useToast()
  const audit = useAudit()
  const lookups = useLookups()
  const { allPatients, canOpen, isLoading, isError } = usePatientAccess()
  const update = entities.patients.useUpdate()
  const [tab, setTab] = useState('summary')
  const [editing, setEditing] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const [unlockedId, setUnlockedId] = useState(null) // break-glass unlock, kept in memory only

  const patient = allPatients.find((p) => p.id === patientId)

  // A patient can be deleted only when no appointment or invoice refers to them
  // (billing history must be kept). Otherwise archive instead.
  const appointmentsQuery = entities.appointments.useList()
  const invoicesQuery = entities.invoices.useList()
  const notes = entities.medicalRecords.useList().data ?? []
  const prescriptions = entities.prescriptions.useList().data ?? []
  const removePatient = entities.patients.useRemove()
  const removeNote = entities.medicalRecords.useRemove()
  const removePrescription = entities.prescriptions.useRemove()
  const [deleting, setDeleting] = useState(false)
  const hasLinkedRecords =
    (appointmentsQuery.data ?? []).some((a) => a.patientId === patientId) || (invoicesQuery.data ?? []).some((i) => i.patientId === patientId)

  const deletePatient = async () => {
    await Promise.all([
      ...notes.filter((n) => n.patientId === patientId).map((n) => removeNote.mutateAsync(n.id)),
      ...prescriptions.filter((r) => r.patientId === patientId).map((r) => removePrescription.mutateAsync(r.id)),
    ])
    await removePatient.mutateAsync(patientId)
    await audit('edited', `Deleted the record for ${patient.name}`)
    toast.success('Patient deleted')
    navigate('/patients')
  }

  const tabs = [
    { value: 'summary', label: 'Summary' },
    can(P.RECORDS_VIEW) && { value: 'notes', label: 'Visit notes' },
    can(P.PRESCRIPTIONS_VIEW) && { value: 'prescriptions', label: 'Prescriptions' },
    can(P.ACCESS_VIEW) && { value: 'access', label: 'Access' },
  ].filter(Boolean)

  const toggleArchive = async () => {
    const next = patient.status === 'active' ? 'archived' : 'active'
    await update.mutateAsync({ id: patient.id, changes: { status: next } })
    await audit('edited', `${next === 'archived' ? 'Archived' : 'Restored'} the record for ${patient.name}`, patient.id)
    toast.success(next === 'archived' ? 'Patient archived' : 'Patient restored')
    setArchiving(false)
  }

  let content
  if (!patient) {
    content = <EmptyState title="Patient not found" description="This patient does not exist in the demo data." />
  } else if (!canOpen(patient) && unlockedId !== patient.id) {
    content = <RestrictedChart patient={patient} onUnlock={() => setUnlockedId(patient.id)} />
  } else {
    const doctor = lookups.staffById.get(patient.doctorId)
    content = (
      <>
        <PageHeader title="Patient record" />
        <Card className="flex flex-wrap items-center gap-5">
          <Avatar name={patient.name} size="xl" />
          <div className="min-w-[200px] flex-1">
            <h2 className="text-3xl font-semibold tracking-tight">{patient.name}</h2>
            <p className="text-sm text-muted">
              {patient.gender === 'F' ? 'Female' : patient.gender === 'M' ? 'Male' : 'Other'}, {ageFromDob(patient.dob)} / DOB {formatDate(patient.dob)} / MRN {patient.mrn}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {patient.status === 'archived' && <Badge>Archived</Badge>}
              {patient.alert && <Badge tone="danger">{patient.alert}</Badge>}
            </div>
          </div>
          <dl className="flex gap-8 text-sm">
            <div>
              <dt className="text-muted">Primary clinician</dt>
              <dd className="text-lg font-bold">{doctor?.name}</dd>
            </div>
            <div>
              <dt className="text-muted">Department</dt>
              <dd className="text-lg font-bold">{lookups.departmentById.get(patient.departmentId)?.name}</dd>
            </div>
          </dl>
          {can(P.PATIENTS_WRITE) && (
            <div className="flex gap-2 no-print">
              <Button variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>
                Edit
              </Button>
              {can(P.PATIENTS_ARCHIVE) && (
                <Button variant="outline" icon={patient.status === 'active' ? Archive : ArchiveRestore} onClick={() => setArchiving(true)}>
                  {patient.status === 'active' ? 'Archive' : 'Restore'}
                </Button>
              )}
              {can(P.PATIENTS_ARCHIVE) && (
                <Button
                  variant="danger"
                  icon={Trash2}
                  disabled={hasLinkedRecords}
                  title={hasLinkedRecords ? 'This patient has appointments or invoices, so archive instead.' : undefined}
                  onClick={() => setDeleting(true)}
                >
                  Delete
                </Button>
              )}
            </div>
          )}
        </Card>

        <Tabs label="Patient record sections" tabs={tabs} value={tabs.some((t) => t.value === tab) ? tab : 'summary'} onChange={setTab} />
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === 'summary' && <PatientSummaryTab patient={patient} />}
          {tab === 'notes' && <Card><MedicalRecordsTab patient={patient} /></Card>}
          {tab === 'prescriptions' && <Card><PrescriptionsTab patient={patient} /></Card>}
          {tab === 'access' && <AccessTab patient={patient} />}
        </div>

        <Modal open={editing} onClose={() => setEditing(false)} title="Edit patient" size="lg">
          {editing && <PatientForm patient={patient} onDone={() => setEditing(false)} />}
        </Modal>
        <ConfirmDialog
          open={deleting}
          title="Delete patient permanently?"
          message={`${patient.name} and their visit notes and prescriptions will be permanently removed from the demo data. This cannot be undone.`}
          confirmLabel="Delete patient"
          loading={removePatient.isPending}
          onConfirm={deletePatient}
          onCancel={() => setDeleting(false)}
        />
        <ConfirmDialog
          open={archiving}
          title={patient.status === 'active' ? 'Archive patient?' : 'Restore patient?'}
          message={patient.status === 'active' ? `${patient.name} will be hidden from the active list. The record is kept and can be restored.` : `${patient.name} will return to the active list.`}
          confirmLabel={patient.status === 'active' ? 'Archive' : 'Restore'}
          tone={patient.status === 'active' ? 'danger' : 'primary'}
          loading={update.isPending}
          onConfirm={toggleArchive}
          onCancel={() => setArchiving(false)}
        />
      </>
    )
  }

  return (
    <QueryBoundary isLoading={isLoading || lookups.isLoading} isError={isError || lookups.isError}>
      {content}
    </QueryBoundary>
  )
}
