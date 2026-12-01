import { useState } from 'react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Modal from '@/components/ui/Modal'
import { useAudit } from '@/hooks/useAudit'
import * as entities from '@/hooks/useEntities'
import { useToast } from '@/hooks/useToast'
import { formatShift, licenceStatus } from '../utils/staffUtils'

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  )
}

export default function StaffDetailsModal({ member, departmentName, canEdit, onEdit, onClose }) {
  const toast = useToast()
  const audit = useAudit()
  const update = entities.staff.useUpdate()
  const [confirming, setConfirming] = useState(false)

  if (!member) return null
  const licence = licenceStatus(member)
  const active = member.status === 'active'

  const toggleActive = async () => {
    await update.mutateAsync({ id: member.id, changes: { status: active ? 'inactive' : 'active' } })
    await audit('edited', `${active ? 'Deactivated' : 'Activated'} ${member.name}`)
    toast.success(`${member.name} ${active ? 'deactivated' : 'activated'}`)
    setConfirming(false)
    onClose()
  }

  return (
    <>
      <Modal open onClose={onClose} title={member.name} description={member.title}>
        <dl className="divide-y divide-line">
          <Row label="Role">{member.role}</Row>
          <Row label="Department">{departmentName}</Row>
          <Row label="Status">
            <Badge tone={active ? 'success' : 'neutral'}>{active ? 'Active' : 'Inactive'}</Badge>
            {member.onLeave && <Badge tone="warning" className="ml-1.5">On leave</Badge>}
          </Row>
          <Row label="Schedule">{formatShift(member)}</Row>
          <Row label="Licence"><Badge tone={licence.tone}>{licence.label}</Badge></Row>
          <Row label="Email">{member.email}</Row>
          <Row label="Phone">{member.phone}</Row>
        </dl>
        {canEdit && (
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => update.mutateAsync({ id: member.id, changes: { onLeave: !member.onLeave } }).then(() => toast.success(member.onLeave ? 'Marked as back from leave' : 'Marked as on leave'))}>
              {member.onLeave ? 'Mark back from leave' : 'Mark on leave'}
            </Button>
            <Button variant="secondary" onClick={() => onEdit(member)}>
              Edit
            </Button>
            <Button variant={active ? 'danger' : 'primary'} onClick={() => setConfirming(true)}>
              {active ? 'Deactivate' : 'Activate'}
            </Button>
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={confirming}
        title={active ? 'Deactivate staff member?' : 'Activate staff member?'}
        message={active ? `${member.name} will no longer appear in booking lists or rosters. Their history is kept.` : `${member.name} will be available again.`}
        confirmLabel={active ? 'Deactivate' : 'Activate'}
        tone={active ? 'danger' : 'primary'}
        loading={update.isPending}
        onConfirm={toggleActive}
        onCancel={() => setConfirming(false)}
      />
    </>
  )
}
