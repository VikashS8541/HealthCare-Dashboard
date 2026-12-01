import { useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Modal from '@/components/ui/Modal'
import { DEMO_NOW_TIME } from '@/constants/demo'
import { PERMISSIONS as P } from '@/constants/permissions'
import { APPOINTMENT_STATUS } from '@/constants/status'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useToast } from '@/hooks/useToast'
import { formatDate } from '@/utils/date'
import { ACTION_DEFS, STATUS_ACTIONS, isEditable } from '../utils/appointmentActions'

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  )
}

export default function AppointmentDetailsModal({ appointment, onClose, onEdit, onReschedule }) {
  const { can } = useAuth()
  const toast = useToast()
  const audit = useAudit()
  const { patientById, staffById, departmentById } = useLookups()
  const update = entities.appointments.useUpdate()
  const [pendingAction, setPendingAction] = useState(null)

  if (!appointment) return null
  const patient = patientById.get(appointment.patientId)
  const clinician = staffById.get(appointment.doctorId)
  const canWrite = can(P.APPOINTMENTS_WRITE)
  const actions = canWrite ? STATUS_ACTIONS[appointment.status] : []

  const run = async (key) => {
    const def = ACTION_DEFS[key]
    const changes = { status: def.status }
    if (key === 'check_in') changes.checkedInAt = DEMO_NOW_TIME
    try {
      await update.mutateAsync({ id: appointment.id, changes })
      await audit('edited', `Appointment for ${patient?.name} ${def.verb}`, appointment.patientId)
      toast.success(`Appointment ${def.verb}`)
      setPendingAction(null)
      onClose()
    } catch (error) {
      toast.error(error.message ?? 'Could not update the appointment')
    }
  }

  const handle = (key) => (ACTION_DEFS[key].needsConfirm ? setPendingAction(key) : run(key))

  return (
    <>
      <Modal open onClose={onClose} title="Appointment details" description={appointment.reason}>
        <dl className="divide-y divide-line">
          <Row label="Patient">
            {patient ? (
              can(P.PATIENTS_VIEW) ? (
                <Link to={`/patients/${patient.id}`} className="text-accent hover:underline">
                  {patient.name}
                </Link>
              ) : (
                patient.name
              )
            ) : (
              'Unknown'
            )}
          </Row>
          <Row label="Clinician">{clinician?.name}</Row>
          <Row label="Department">{departmentById.get(clinician?.departmentId)?.name}</Row>
          <Row label="Date and time">
            {formatDate(appointment.date, 'EEE d MMM yyyy')}, {appointment.time} ({appointment.duration} min)
          </Row>
          <Row label="Status">
            <StatusBadge map={APPOINTMENT_STATUS} value={appointment.status} />
          </Row>
          {appointment.checkedInAt && <Row label="Checked in at">{appointment.checkedInAt}</Row>}
          {appointment.notes && <Row label="Notes">{appointment.notes}</Row>}
        </dl>

        {canWrite && (
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            {isEditable(appointment.status) && (
              <>
                <Button variant="secondary" onClick={() => onEdit(appointment)}>
                  Edit
                </Button>
                <Button variant="secondary" onClick={() => onReschedule(appointment)}>
                  Reschedule
                </Button>
              </>
            )}
            {actions.map((key) => (
              <Button key={key} variant={ACTION_DEFS[key].variant} disabled={update.isPending} onClick={() => handle(key)}>
                {ACTION_DEFS[key].label}
              </Button>
            ))}
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={pendingAction ? ACTION_DEFS[pendingAction].label : ''}
        message={`This will mark the visit for ${patient?.name} as ${pendingAction ? ACTION_DEFS[pendingAction].verb : ''}. This cannot be undone in the demo.`}
        confirmLabel="Yes, continue"
        loading={update.isPending}
        onConfirm={() => run(pendingAction)}
        onCancel={() => setPendingAction(null)}
      />
    </>
  )
}
