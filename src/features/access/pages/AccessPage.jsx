import { differenceInMinutes, parseISO } from 'date-fns'
import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import PageHeader from '@/components/layout/PageHeader'
import Badge, { StatusBadge } from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import DataTable from '@/components/ui/DataTable'
import EmptyState from '@/components/ui/EmptyState'
import FilterPills from '@/components/ui/FilterPills'
import Modal from '@/components/ui/Modal'
import Pagination from '@/components/ui/Pagination'
import QueryBoundary from '@/components/ui/QueryBoundary'
import StatTile from '@/components/ui/StatTile'
import Switch from '@/components/ui/Switch'
import { DEMO_NOW_TIME, DEMO_TODAY } from '@/constants/demo'
import { useNavigate } from 'react-router-dom'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { PERMISSIONS as P, permissionsForLevels } from '@/constants/permissions'
import { AUDIT_TYPE } from '@/constants/status'
import { accessSummary } from '@/features/dashboard/utils/stats'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useModalParam } from '@/hooks/useModalParam'
import { usePagination } from '@/hooks/usePagination'
import { useSettings } from '@/hooks/useSettings'
import { useToast } from '@/hooks/useToast'
import { downloadCsv, toCsv } from '@/utils/csv'
import { addDaysIso, daysBetween, formatDate } from '@/utils/date'
import { pluralize } from '@/utils/format'
import { isAppwrite } from '@/services/dataSource'
import AccountApprovals from '../components/AccountApprovals'
import RoleForm from '../components/RoleForm'

const EVENT_FILTERS = [
  { value: 'all', label: 'All events' },
  { value: 'denied', label: 'Denied' },
  { value: 'exported', label: 'Exports' },
]

const levelTone = (level) => (level === 'Full' ? 'success' : ['Own patients', 'Assigned ward', 'Results only', 'Payments'].includes(level) ? 'info' : 'neutral')

function waitingFor(createdAt) {
  const minutes = differenceInMinutes(parseISO(`${DEMO_TODAY}T${DEMO_NOW_TIME}`), parseISO(createdAt))
  return minutes >= 120 ? `${Math.round(minutes / 60)} hours` : `${Math.max(1, minutes)} minutes`
}

export default function AccessPage() {
  const { can } = useAuth()
  const canManage = can(P.ACCESS_MANAGE)
  const toast = useToast()
  const audit = useAudit()
  const lookups = useLookups()
  const { settings, save } = useSettings()
  const newRole = useModalParam('new')
  const requestsQuery = entities.accessRequests.useList()
  const rolesQuery = entities.roles.useList()
  const eventsQuery = entities.auditEvents.useList()
  const updateRequest = entities.accessRequests.useUpdate()
  const createGrant = entities.accessGrants.useCreate()
  const removeRole = entities.roles.useRemove()
  const { startPreview } = useAuth()
  const navigate = useNavigate()
  const [filter, setFilter] = useState('all')
  const [roleToDelete, setRoleToDelete] = useState(null)

  // Lets you experience the app as a custom role: navigation and buttons follow its levels.
  const previewRole = (role) => {
    startPreview(role.name, permissionsForLevels(role))
    toast.info(`Previewing "${role.name}"`)
    navigate('/')
  }
  const deleteRole = async () => {
    await removeRole.mutateAsync(roleToDelete.id)
    await audit('edited', `Deleted the custom role ${roleToDelete.name}`)
    toast.success('Role deleted')
    setRoleToDelete(null)
  }

  const requests = useMemo(() => requestsQuery.data ?? [], [requestsQuery.data])
  const pending = requests.filter((r) => r.status === 'pending')
  const events = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data])
  const staffList = [...lookups.staffById.values()]
  const activeUsers = staffList.filter((s) => s.status === 'active').length
  const summary = accessSummary(requests)
  const denied30 = events.filter((e) => e.type === 'denied' && daysBetween(DEMO_TODAY, e.at.slice(0, 10)) <= 30).length
  const oldest = pending.length ? [...pending].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0] : null

  const rolesWithCounts = useMemo(
    () => (rolesQuery.data ?? []).map((r) => ({ ...r, users: r.staffRole ? staffList.filter((s) => s.role === r.staffRole && s.status === 'active').length : 0 })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rolesQuery.data, lookups.staffById],
  )

  const visibleEvents = useMemo(() => events.filter((e) => filter === 'all' || e.type === filter), [events, filter])
  const paging = usePagination(visibleEvents, 8, filter)

  const columns = useMemo(
    () => [
      { id: 'at', header: 'When', cell: ({ row }) => `${row.original.at.slice(0, 10) === DEMO_TODAY ? 'Today' : formatDate(row.original.at.slice(0, 10), 'd MMM')}, ${row.original.at.slice(11)}` },
      { id: 'actor', header: 'Who', cell: ({ row }) => <span className="font-bold">{lookups.staffById.get(row.original.actorId)?.name ?? 'Unknown'}</span> },
      { id: 'text', header: 'What', cell: ({ row }) => row.original.text },
      { id: 'type', header: 'Type', cell: ({ row }) => <StatusBadge map={AUDIT_TYPE} value={row.original.type} /> },
    ],
    [lookups.staffById],
  )

  const resolve = async (request, decision) => {
    const requester = lookups.staffById.get(request.requesterId)
    await updateRequest.mutateAsync({ id: request.id, changes: { status: decision } })
    if (decision === 'approved' && request.kind === 'chart') {
      await createGrant.mutateAsync({ staffId: request.requesterId, patientId: request.patientId, scope: 'Notes and results', reason: 'Approved request', expiresAt: addDaysIso(DEMO_TODAY, 7) })
    }
    await audit('edited', `${decision === 'approved' ? 'Approved' : 'Declined'} the access request from ${requester?.name}`, request.patientId)
    toast.success(`Request ${decision}`)
  }

  const toggleSetting = async (key, value) => {
    await save({ [key]: value })
    await audit('edited', `Turned ${value ? 'on' : 'off'} the ${key === 'twoStep' ? 'two-step sign-in' : key === 'autoSignOut' ? 'auto sign-out' : 'break-glass reason'} rule`)
  }

  const exportLog = async () => {
    const csv = toCsv(visibleEvents, [
      { header: 'When', value: (e) => e.at },
      { header: 'Who', value: (e) => lookups.staffById.get(e.actorId)?.name },
      { header: 'Type', value: (e) => AUDIT_TYPE[e.type].label },
      { header: 'Event', value: (e) => e.text },
    ])
    downloadCsv('carevia-audit-log-demo.csv', csv)
    await audit('exported', `Exported ${pluralize(visibleEvents.length, 'audit event')} as CSV`)
    toast.success('Audit log exported')
  }

  const requestText = (r) =>
    r.kind === 'chart' ? `Wants to open ${lookups.patientById.get(r.patientId)?.name ?? 'a'}'s chart. Reason: ${r.reason}` : r.summary

  return (
    <>
      <PageHeader title="Roles and access" actions={<Button variant="outline" icon={Download} onClick={exportLog}>Export audit log</Button>} />
      <QueryBoundary isLoading={lookups.isLoading || requestsQuery.isLoading || rolesQuery.isLoading || eventsQuery.isLoading} isError={requestsQuery.isError || rolesQuery.isError || eventsQuery.isError}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
          <StatTile label="Active users" value={activeUsers} bar={{ pct: 100, tone: 'accent' }} note={`${staffList.length - activeUsers} inactive`} />
          <StatTile label="Roles" value={rolesWithCounts.length} bar={{ pct: 100, tone: 'info' }} note={`${rolesWithCounts.filter((r) => r.custom).length} custom role`} />
          <StatTile label="Pending requests" value={pending.length} bar={{ pct: summary.pct ? 100 - summary.pct : 0, tone: 'warning' }} note={oldest ? `Oldest waiting ${waitingFor(oldest.createdAt)}` : 'Nothing waiting'} />
          <StatTile label="Denied attempts, 30 days" value={denied30} bar={{ pct: Math.min(100, denied30 * 4), tone: 'danger' }} note="All logged" />
        </div>

        {isAppwrite && canManage && <AccountApprovals />}

        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1fr_340px]">
          <Card className="flex min-w-0 flex-col gap-3">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Role permissions</h2>
              <p className="text-sm text-muted">What each role can do across the system. Changes apply at next sign-in.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-separate border-spacing-y-1.5 text-left text-sm">
                <thead>
                  <tr className="text-xs font-bold uppercase tracking-wide text-muted">
                    {['Role', 'Clinical notes', 'Appointments', 'Billing', 'Staff data', ''].map((h, i) => (
                      <th key={h || i} scope="col" className="px-3 pb-1">{h || <span className="sr-only">Actions</span>}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rolesWithCounts.map((role) => (
                    <tr key={role.id} className="even:bg-shell odd:bg-shell/50">
                      <th scope="row" className="rounded-l-2xl px-3 py-2.5 text-left font-bold">
                        {role.name}
                        <span className="block text-xs font-medium text-muted">{pluralize(role.users, 'user')}</span>
                      </th>
                      {[role.clinical, role.appointments, role.billing, role.staffData].map((level, i) => (
                        <td key={i} className="px-3 py-2.5">
                          <Badge tone={levelTone(level)}>{level}</Badge>
                        </td>
                      ))}
                      <td className="rounded-r-2xl px-3 py-2.5">
                        {role.custom && (
                          <div className="flex gap-1.5">
                            <Button variant="dark" size="sm" aria-label={`Preview as ${role.name}`} onClick={() => previewRole(role)}>
                              Preview
                            </Button>
                            {canManage && (
                              <Button variant="outline" size="sm" aria-label={`Delete role ${role.name}`} onClick={() => setRoleToDelete(role)}>
                                Delete
                              </Button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-3 rounded-card bg-accent-soft p-5 sm:p-6">
              <h2 className="text-2xl font-semibold tracking-tight">Pending requests</h2>
              {pending.length === 0 && <p className="text-sm text-subtle">No requests are waiting.</p>}
              <ul className="flex flex-col gap-3">
                {pending.map((r) => (
                  <li key={r.id} className="rounded-2xl bg-surface p-4">
                    <p className="font-bold">{lookups.staffById.get(r.requesterId)?.name}</p>
                    <p className="mt-0.5 text-[13px] text-muted">{requestText(r)}</p>
                    {canManage && (
                      <div className="mt-3 flex gap-2">
                        <Button variant="dark" size="sm" disabled={updateRequest.isPending} onClick={() => resolve(r, 'approved')}>
                          Approve
                        </Button>
                        <Button variant="secondary" size="sm" disabled={updateRequest.isPending} onClick={() => resolve(r, 'declined')}>
                          Decline
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <Card className="flex flex-col gap-4">
              <h2 className="text-2xl font-semibold tracking-tight">Security rules</h2>
              <Switch label="Two-step sign-in" description="Required for every user" checked={settings.twoStep} onChange={(v) => canManage && toggleSetting('twoStep', v)} />
              <Switch label="Auto sign-out" description="After 15 minutes idle" checked={settings.autoSignOut} onChange={(v) => canManage && toggleSetting('autoSignOut', v)} />
              <Switch label="Break-glass reason" description="Ask why before opening restricted charts" checked={settings.breakGlass} onChange={(v) => canManage && toggleSetting('breakGlass', v)} />
              {!canManage && <p className="text-xs text-muted">Only a Super Admin can change these rules.</p>}
            </Card>
          </div>
        </div>

        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-tight">Recent audit events</h2>
            <FilterPills label="Audit event filter" options={EVENT_FILTERS} value={filter} onChange={setFilter} />
          </div>
          {visibleEvents.length === 0 ? <EmptyState title="No events" /> : <DataTable columns={columns} data={paging.pageItems} caption="Audit events" />}
          <Pagination {...paging} onPageChange={paging.setPage} />
        </Card>
      </QueryBoundary>

      <ConfirmDialog
        open={Boolean(roleToDelete)}
        title="Delete this role?"
        message={`The custom role "${roleToDelete?.name}" will be removed from the permissions table.`}
        confirmLabel="Delete role"
        loading={removeRole.isPending}
        onConfirm={deleteRole}
        onCancel={() => setRoleToDelete(null)}
      />
      <Modal open={newRole.isOpen && canManage} onClose={newRole.close} title="New role" description="Add a role to the permissions matrix.">
        <RoleForm roles={rolesQuery.data ?? []} onDone={newRole.close} />
      </Modal>
    </>
  )
}
