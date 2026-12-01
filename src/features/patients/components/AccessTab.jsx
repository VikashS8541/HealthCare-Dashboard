import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import Avatar from '@/components/ui/Avatar'
import Badge, { StatusBadge } from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import { PERMISSIONS as P } from '@/constants/permissions'
import { AUDIT_TYPE } from '@/constants/status'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useToast } from '@/hooks/useToast'
import { addDaysIso, formatDate, today } from '@/utils/date'

const SCOPES = ['Summary, read only', 'Notes and results', 'Full chart']

const grantSchema = z.object({
  staffId: z.string().min(1, 'Select a staff member'),
  scope: z.string().min(1),
  reason: z.string().trim().min(3, 'Give a reason'),
  expiresAt: z.string().min(1, 'Choose an end date').refine((v) => v > today(), 'The end date must be after today'),
})

function GrantForm({ patient, staff, onDone }) {
  const toast = useToast()
  const audit = useAudit()
  const create = entities.accessGrants.useCreate()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(grantSchema),
    defaultValues: { staffId: '', scope: SCOPES[0], reason: '', expiresAt: addDaysIso(today(), 7) },
  })

  const onSubmit = async (values) => {
    await create.mutateAsync({ ...values, patientId: patient.id })
    await audit('edited', `Granted temporary access to ${patient.name}'s chart`, patient.id)
    toast.success('Temporary access granted')
    onDone()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <Select label="Staff member" required placeholder="Select" options={staff.map((s) => ({ value: s.id, label: `${s.name}, ${s.role}` }))} error={errors.staffId?.message} {...register('staffId')} />
      <Select label="Access level" options={SCOPES.map((s) => ({ value: s, label: s }))} {...register('scope')} />
      <Input label="Reason" required error={errors.reason?.message} {...register('reason')} />
      <Input label="Access ends" type="date" required error={errors.expiresAt?.message} {...register('expiresAt')} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          Grant access
        </Button>
      </div>
    </form>
  )
}

/** Who can open this chart, why, and the audit trail. Access is derived from role, care team and grants. */
export default function AccessTab({ patient }) {
  const { can } = useAuth()
  const { staffById } = useLookups()
  const grantsQuery = entities.accessGrants.useList()
  const eventsQuery = entities.auditEvents.useList()
  const [granting, setGranting] = useState(false)

  const staff = useMemo(() => [...staffById.values()].filter((s) => s.status === 'active'), [staffById])

  const rows = useMemo(() => {
    const list = []
    const treating = staffById.get(patient.doctorId)
    if (treating) list.push({ key: 'treating', person: treating, scope: 'Full chart', tone: 'success', basis: 'Treating clinician', until: 'Ongoing' })
    staff
      .filter((s) => s.departmentId === patient.departmentId && s.id !== patient.doctorId && (s.role === 'Nurse' || s.role === 'Physician'))
      .slice(0, 3)
      .forEach((s) => list.push({ key: `team-${s.id}`, person: s, scope: 'Notes and results', tone: 'info', basis: 'Care team', until: 'Ongoing' }))
    ;(grantsQuery.data ?? [])
      .filter((g) => g.patientId === patient.id && g.expiresAt >= today())
      .forEach((g) => {
        const person = staffById.get(g.staffId)
        if (person) list.push({ key: g.id, person, scope: g.scope, tone: 'neutral', basis: `${g.reason}, ends ${formatDate(g.expiresAt, 'd MMM')}`, until: formatDate(g.expiresAt) })
      })
    const roleRow = (role, scope) => {
      const person = staff.find((s) => s.role === role)
      if (person) list.push({ key: `role-${role}`, person, scope, tone: 'neutral', basis: `Role: ${role}`, until: 'Ongoing' })
    }
    roleRow('Front desk', 'Demographics and visits')
    roleRow('Billing officer', 'Invoices and claims')
    return list
  }, [patient, staff, staffById, grantsQuery.data])

  const events = (eventsQuery.data ?? []).filter((e) => e.patientId === patient.id).slice(0, 8)
  const grantable = staff.filter((s) => s.id !== patient.doctorId)

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
      <section className="flex flex-col gap-3 rounded-2xl bg-shell p-4 sm:p-5">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Who can open this chart</h2>
          <p className="text-sm text-muted">Access comes from role, department and care-team membership.</p>
        </div>
        {can(P.ACCESS_MANAGE) && (
          <div>
            <Button variant="dark" onClick={() => setGranting(true)}>
              Grant temporary access
            </Button>
          </div>
        )}
        <ul className="flex flex-col gap-2">
          {rows.map((row) => (
            <li key={row.key} className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface px-3 py-2.5">
              <Avatar name={row.person.name} />
              <div className="min-w-[140px] flex-1">
                <div className="font-bold">{row.person.name}</div>
                <div className="text-xs text-muted">{row.person.title}</div>
              </div>
              <Badge tone={row.tone}>{row.scope}</Badge>
              <div className="w-full text-xs text-muted sm:w-auto sm:text-right">
                {row.basis}
                <span className="block">Until: {row.until}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl bg-accent-soft p-4 sm:p-5">
        <h2 className="text-xl font-semibold tracking-tight">Audit trail</h2>
        {events.length === 0 ? (
          <EmptyState title="No audited activity" />
        ) : (
          <ul className="flex flex-col gap-2">
            {events.map((event) => (
              <li key={event.id} className="rounded-2xl bg-surface p-3 text-sm">
                <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted">
                  <span>
                    {event.at.slice(0, 10) === today() ? 'Today' : formatDate(event.at.slice(0, 10), 'd MMM')}, {event.at.slice(11)}
                  </span>
                  <StatusBadge map={AUDIT_TYPE} value={event.type} />
                </div>
                <span className="font-bold">{staffById.get(event.actorId)?.name}</span> {event.text}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={granting} onClose={() => setGranting(false)} title="Grant temporary access" description={`Chart of ${patient.name}`}>
        {granting && <GrantForm patient={patient} staff={grantable} onDone={() => setGranting(false)} />}
      </Modal>
    </div>
  )
}
