import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PageHeader from '@/components/layout/PageHeader'
import Avatar from '@/components/ui/Avatar'
import Badge, { StatusBadge } from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'
import QueryBoundary from '@/components/ui/QueryBoundary'
import { PERMISSIONS as P } from '@/constants/permissions'
import { APPOINTMENT_STATUS } from '@/constants/status'
import StaffForm from '@/features/staff/components/StaffForm'
import { formatShift, isDoctor, isOnShift, licenceStatus } from '@/features/staff/utils/staffUtils'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useToast } from '@/hooks/useToast'
import { formatDate } from '@/utils/date'
import ScheduleEditor from '../components/ScheduleEditor'
import { doctorAppointmentStats, doctorAvailability } from '../utils/doctorStats'

const WEEK = [
  { day: 1, label: 'Mon' },
  { day: 2, label: 'Tue' },
  { day: 3, label: 'Wed' },
  { day: 4, label: 'Thu' },
  { day: 5, label: 'Fri' },
  { day: 6, label: 'Sat' },
  { day: 0, label: 'Sun' },
]

export default function DoctorProfilePage() {
  const { doctorId } = useParams()
  const { can } = useAuth()
  const toast = useToast()
  const audit = useAudit()
  const lookups = useLookups()
  const appointmentsQuery = entities.appointments.useList()
  const departments = [...lookups.departmentById.values()]
  const update = entities.staff.useUpdate()
  const [editing, setEditing] = useState(false)
  const [scheduling, setScheduling] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const doctor = lookups.staffById.get(doctorId)

  const toggleActive = async () => {
    const active = doctor.status === 'active'
    await update.mutateAsync({ id: doctor.id, changes: { status: active ? 'inactive' : 'active' } })
    await audit('edited', `${active ? 'Deactivated' : 'Activated'} ${doctor.name}`)
    toast.success(`${doctor.name} ${active ? 'deactivated' : 'activated'}`)
    setConfirming(false)
  }

  let content
  if (!doctor || !isDoctor(doctor)) {
    content = <EmptyState title="Doctor not found" action={<Link to="/doctors" className="font-semibold text-accent">Back to doctors</Link>} />
  } else {
    const availability = doctorAvailability(doctor, isOnShift)
    const stats = doctorAppointmentStats(appointmentsQuery.data ?? [], doctor.id)
    const licence = licenceStatus(doctor)
    const patientCount = [...lookups.patientById.values()].filter((p) => p.doctorId === doctor.id && p.status === 'active').length

    content = (
      <>
        <PageHeader title="Doctor profile" />
        <Card className="flex flex-wrap items-center gap-5">
          <Avatar name={doctor.name} size="xl" />
          <div className="min-w-[200px] flex-1">
            <h2 className="text-3xl font-semibold tracking-tight">{doctor.name}</h2>
            <p className="text-muted">{doctor.title}, {lookups.departmentById.get(doctor.departmentId)?.name}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone={availability.tone}>{availability.label}</Badge>
              <Badge tone={licence.tone}>Licence: {licence.label}</Badge>
            </div>
          </div>
          {can(P.STAFF_WRITE) && (
            <div className="flex gap-2 no-print">
              <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
              <Button variant={doctor.status === 'active' ? 'danger' : 'primary'} onClick={() => setConfirming(true)}>
                {doctor.status === 'active' ? 'Deactivate' : 'Activate'}
              </Button>
            </div>
          )}
        </Card>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[['Today', stats.today], ['Upcoming', stats.upcoming], ['Completed', stats.completed], ['Active patients', patientCount]].map(([label, value]) => (
            <div key={label} className="rounded-[24px] bg-surface px-5 py-4">
              <div className="text-sm text-muted">{label}</div>
              <div className="text-3xl font-semibold tracking-tight">{value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-semibold tracking-tight">Availability schedule</h2>
              {can(P.STAFF_WRITE) && (
                <Button variant="outline" size="sm" onClick={() => setScheduling(true)}>
                  Edit schedule
                </Button>
              )}
            </div>
            <p className="text-sm text-muted">{formatShift(doctor)}</p>
            <ul className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold">
              {WEEK.map(({ day, label }) => {
                const works = doctor.shiftDays.includes(day)
                return (
                  <li key={day} className={`rounded-xl py-3 ${works ? 'bg-accent-soft text-accent-strong' : 'bg-shell text-muted'}`}>
                    {label}
                    <span className="mt-1 block text-[10px] font-medium">{works ? `${doctor.shiftStart}-${doctor.shiftEnd}` : 'Off'}</span>
                  </li>
                )
              })}
            </ul>
            <dl className="mt-2 text-sm">
              <div className="flex justify-between py-1.5"><dt className="text-muted">Email</dt><dd className="font-semibold">{doctor.email}</dd></div>
              <div className="flex justify-between py-1.5"><dt className="text-muted">Phone</dt><dd className="font-semibold">{doctor.phone}</dd></div>
            </dl>
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold tracking-tight">Next appointments</h2>
            {stats.nextUp.length === 0 ? (
              <EmptyState title="No upcoming appointments" />
            ) : (
              <ul className="flex flex-col gap-2">
                {stats.nextUp.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 rounded-2xl bg-shell px-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="truncate font-bold">{lookups.patientById.get(a.patientId)?.name}</div>
                      <div className="text-xs text-muted">{formatDate(a.date, 'EEE d MMM')}, {a.time}, {a.reason}</div>
                    </div>
                    <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {scheduling && <ScheduleEditor doctor={doctor} onClose={() => setScheduling(false)} />}
        <Modal open={editing} onClose={() => setEditing(false)} title="Edit doctor" size="lg">
          {editing && <StaffForm member={doctor} fixedRole="Physician" departments={departments} onDone={() => setEditing(false)} />}
        </Modal>
        <ConfirmDialog
          open={confirming}
          title={doctor.status === 'active' ? 'Deactivate doctor?' : 'Activate doctor?'}
          message={doctor.status === 'active' ? `${doctor.name} will no longer be offered for new bookings. Existing history is kept.` : `${doctor.name} will be available for bookings again.`}
          confirmLabel={doctor.status === 'active' ? 'Deactivate' : 'Activate'}
          tone={doctor.status === 'active' ? 'danger' : 'primary'}
          loading={update.isPending}
          onConfirm={toggleActive}
          onCancel={() => setConfirming(false)}
        />
      </>
    )
  }

  return (
    <QueryBoundary isLoading={lookups.isLoading || appointmentsQuery.isLoading} isError={lookups.isError}>
      {content}
    </QueryBoundary>
  )
}
