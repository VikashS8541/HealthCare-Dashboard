import { useMemo, useState } from 'react'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { useAudit } from '@/hooks/useAudit'
import { useToast } from '@/hooks/useToast'
import Modal from '@/components/ui/Modal'
import { DEMO_TODAY } from '@/constants/demo'
import { departmentRoster, isDoctor } from '@/features/staff/utils/staffUtils'
import * as entities from '@/hooks/useEntities'
import { monthKey } from '@/utils/date'

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-shell px-4 py-3">
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  )
}

export default function DepartmentDetailsModal({ department, staff, canEdit, onEdit, onClose }) {
  const toast = useToast()
  const audit = useAudit()
  const remove = entities.departments.useRemove()
  const [confirming, setConfirming] = useState(false)
  const appointmentsQuery = entities.appointments.useList()
  const appointments = useMemo(() => appointmentsQuery.data ?? [], [appointmentsQuery.data])

  const details = useMemo(() => {
    if (!department) return null
    const members = staff.filter((s) => s.departmentId === department.id)
    const ids = new Set(members.map((m) => m.id))
    const visits = appointments.filter((a) => ids.has(a.doctorId) && a.status !== 'cancelled' && monthKey(a.date) === monthKey(DEMO_TODAY)).length
    return { members, doctors: members.filter(isDoctor), roster: departmentRoster(department, staff), visits }
  }, [department, staff, appointments])

  if (!department) return null
  const head = staff.find((s) => s.id === department.headId)

  const deleteDepartment = async () => {
    await remove.mutateAsync(department.id)
    await audit('edited', `Deleted the ${department.name} department`)
    toast.success('Department deleted')
    setConfirming(false)
    onClose()
  }

  return (
    <Modal open onClose={onClose} title={department.name} description={`${department.site}. ${department.description}`} size="lg">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total staff" value={details.roster.total} />
        <Stat label="On shift now" value={details.roster.onShift} />
        <Stat label="Doctors" value={details.doctors.length} />
        <Stat label="Visits this month" value={details.visits} />
      </div>
      <p className="mt-4 text-sm text-muted">
        Head: <strong className="text-ink">{head?.name ?? 'Not assigned'}</strong>
      </p>
      <h3 className="mb-2 mt-4 font-bold">Assigned staff</h3>
      <ul className="grid gap-2 sm:grid-cols-2">
        {details.members.map((m) => (
          <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-shell px-3 py-2">
            <Avatar name={m.name} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold">{m.name}</div>
              <div className="truncate text-xs text-muted">{m.title}</div>
            </div>
            {m.status !== 'active' && <Badge>Inactive</Badge>}
            {m.onLeave && <Badge tone="warning">Leave</Badge>}
          </li>
        ))}
        {details.members.length === 0 && <li className="text-sm text-muted">No staff assigned yet.</li>}
      </ul>
      {canEdit && (
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          {details.members.length > 0 && <p className="mr-auto text-xs text-muted">Reassign or remove all staff before deleting this department.</p>}
          <Button variant="outline" disabled={details.members.length > 0} onClick={() => setConfirming(true)}>
            Delete department
          </Button>
          <Button variant="secondary" onClick={() => onEdit(department)}>
            Edit department
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        title="Delete department?"
        message={`${department.name} will be permanently removed. This cannot be undone in the demo.`}
        confirmLabel="Delete department"
        loading={remove.isPending}
        onConfirm={deleteDepartment}
        onCancel={() => setConfirming(false)}
      />
    </Modal>
  )
}
