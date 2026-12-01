import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '@/components/layout/PageHeader'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import BarcodeMeter from '@/components/ui/BarcodeMeter'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import DataTable from '@/components/ui/DataTable'
import Modal from '@/components/ui/Modal'
import Pagination from '@/components/ui/Pagination'
import QueryBoundary from '@/components/ui/QueryBoundary'
import SearchField from '@/components/ui/SearchField'
import Select from '@/components/ui/Select'
import StatTile from '@/components/ui/StatTile'
import { PERMISSIONS as P } from '@/constants/permissions'
import { STAFF_ROLES } from '@/constants/status'
import DepartmentDetailsModal from '@/features/departments/components/DepartmentDetailsModal'
import DepartmentForm from '@/features/departments/components/DepartmentForm'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useModalParam } from '@/hooks/useModalParam'
import { usePagination } from '@/hooks/usePagination'
import { staffOnShift } from '@/features/dashboard/utils/stats'
import StaffDetailsModal from '../components/StaffDetailsModal'
import StaffForm from '../components/StaffForm'
import { departmentRoster, formatShift, licenceStatus } from '../utils/staffUtils'

export default function StaffPage() {
  const { can } = useAuth()
  const canWrite = can(P.STAFF_WRITE)
  const [params] = useSearchParams()
  const createParam = useModalParam('new')
  const staffQuery = entities.staff.useList()
  const departmentsQuery = entities.departments.useList()
  const staff = useMemo(() => staffQuery.data ?? [], [staffQuery.data])
  const departments = useMemo(() => departmentsQuery.data ?? [], [departmentsQuery.data])

  const [q, setQ] = useState(params.get('q') ?? '')
  const [role, setRole] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [licenceOnly, setLicenceOnly] = useState(false)
  const [statusFilter, setStatusFilter] = useState('active')
  const [staffForm, setStaffForm] = useState(undefined) // undefined closed, null new, object edit
  const [departmentForm, setDepartmentForm] = useState(undefined)
  const [selectedStaffId, setSelectedStaffId] = useState(null)
  const [selectedDepartmentId, setSelectedDepartmentId] = useState(null)

  const departmentName = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments])
  const shift = staffOnShift(staff)
  const expiring = staff.filter((s) => s.status === 'active' && licenceStatus(s).expiring)

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return staff.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (role && s.role !== role) return false
      if (departmentId && s.departmentId !== departmentId) return false
      if (licenceOnly && !licenceStatus(s).expiring) return false
      return !query || `${s.name} ${s.title} ${s.role} ${departmentName.get(s.departmentId)}`.toLowerCase().includes(query)
    })
  }, [staff, q, role, departmentId, licenceOnly, statusFilter, departmentName])

  const paging = usePagination(filtered, 8, [q, role, departmentId, licenceOnly, statusFilter].join('|'))

  const columns = useMemo(
    () => [
      {
        id: 'name',
        header: 'Staff member',
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <Avatar name={row.original.name} />
            <div>
              <div className="font-bold">{row.original.name}</div>
              <div className="text-xs text-muted">{row.original.title}</div>
            </div>
          </div>
        ),
      },
      { id: 'department', header: 'Department', cell: ({ row }) => departmentName.get(row.original.departmentId) },
      { id: 'schedule', header: 'Schedule', cell: ({ row }) => formatShift(row.original) },
      {
        id: 'licence',
        header: 'Licence',
        cell: ({ row }) => {
          const licence = licenceStatus(row.original)
          return <Badge tone={licence.tone}>{licence.label}</Badge>
        },
      },
      { id: 'role', header: 'Role', cell: ({ row }) => <span className="font-bold">{row.original.role}</span> },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <div className="flex gap-1.5">
            <Badge tone={row.original.status === 'active' ? 'success' : 'neutral'}>{row.original.status === 'active' ? 'Active' : 'Inactive'}</Badge>
            {row.original.onLeave && <Badge tone="warning">Leave</Badge>}
          </div>
        ),
      },
    ],
    [departmentName],
  )

  const showStaffForm = staffForm !== undefined || (createParam.isOpen && canWrite)
  const closeStaffForm = () => {
    setStaffForm(undefined)
    createParam.close()
  }

  const selectedStaff = staff.find((s) => s.id === selectedStaffId) ?? null
  const selectedDepartment = departments.find((d) => d.id === selectedDepartmentId) ?? null

  return (
    <>
      <PageHeader
        title="Staff and departments"
        actions={
          canWrite && (
            <Button variant="outline" onClick={() => setDepartmentForm(null)}>
              Add department
            </Button>
          )
        }
      />
      <QueryBoundary isLoading={staffQuery.isLoading || departmentsQuery.isLoading} isError={staffQuery.isError || departmentsQuery.isError}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
          <StatTile label="Total staff" value={shift.total} bar={{ pct: 100, tone: 'accent' }} note={`${departments.length} departments`} />
          <StatTile label="On shift now" value={shift.present} bar={{ pct: (shift.present / Math.max(1, shift.total)) * 100, tone: 'info' }} note="Based on the demo clock" />
          <StatTile label="On leave today" value={shift.onLeave} bar={{ pct: (shift.onLeave / Math.max(1, shift.total)) * 100, tone: 'warning' }} note="Marked on leave" />
          <StatTile label="Licences expiring" value={expiring.length} bar={{ pct: (expiring.length / Math.max(1, shift.total)) * 100, tone: 'danger' }} note="Within the next 60 days" />
        </div>

        <section aria-labelledby="departments-heading" className="flex flex-col gap-3">
          <h2 id="departments-heading" className="text-2xl font-semibold tracking-tight">
            Departments
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {departments.map((department) => {
              const roster = departmentRoster(department, staff)
              const head = staff.find((s) => s.id === department.headId)
              return (
                <button
                  key={department.id}
                  type="button"
                  onClick={() => setSelectedDepartmentId(department.id)}
                  className="flex flex-col gap-3 rounded-[24px] bg-surface p-5 text-left transition-shadow hover:shadow-md"
                  aria-label={`${department.name} department details`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xl font-semibold tracking-tight">{department.name}</div>
                      <div className="text-[13px] text-muted">Head: {head?.name ?? 'Not assigned'}</div>
                    </div>
                    <Badge tone={roster.state.tone}>{roster.state.label}</Badge>
                  </div>
                  <BarcodeMeter value={(roster.onShift / Math.max(1, roster.total)) * 100} tone={roster.onLeave ? 'warning' : 'success'} label={`${roster.onShift} of ${roster.total} on shift`} />
                  <div className="flex justify-between text-[13px] font-semibold">
                    <span>{roster.onShift} on shift now</span>
                    <span>{roster.total} total staff</span>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        <Card className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">Staff directory</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <SearchField value={q} onChange={setQ} placeholder="Search staff, role or department" label="Search staff" />
            <Select aria-label="Filter by role" placeholder="All roles" value={role} onChange={(e) => setRole(e.target.value)} options={STAFF_ROLES.map((r) => ({ value: r, label: r }))} />
            <Select aria-label="Filter by department" placeholder="All departments" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} options={departments.map((d) => ({ value: d.id, label: d.name }))} />
            <Select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }, { value: 'all', label: 'All statuses' }]} />
          </div>
          <div>
            <Button variant={licenceOnly ? 'dark' : 'secondary'} size="sm" aria-pressed={licenceOnly} onClick={() => setLicenceOnly((v) => !v)}>
              Licence expiring
            </Button>
          </div>
          <DataTable columns={columns} data={paging.pageItems} onRowClick={(s) => setSelectedStaffId(s.id)} caption="Staff directory" emptyTitle="No staff found" emptyDescription="Try a different search or filter." />
          <Pagination {...paging} onPageChange={paging.setPage} />
        </Card>
      </QueryBoundary>

      <Modal open={showStaffForm} onClose={closeStaffForm} title={staffForm ? 'Edit staff member' : 'Add staff member'} size="lg">
        {showStaffForm && <StaffForm key={staffForm?.id ?? 'new'} member={staffForm ?? null} departments={departments} onDone={closeStaffForm} />}
      </Modal>
      <Modal open={departmentForm !== undefined} onClose={() => setDepartmentForm(undefined)} title={departmentForm ? 'Edit department' : 'Add department'}>
        {departmentForm !== undefined && <DepartmentForm department={departmentForm} staff={staff} departments={departments} onDone={() => setDepartmentForm(undefined)} />}
      </Modal>
      <StaffDetailsModal
        key={selectedStaff?.id ?? 'none'}
        member={selectedStaff}
        departmentName={departmentName.get(selectedStaff?.departmentId)}
        canEdit={canWrite}
        onClose={() => setSelectedStaffId(null)}
        onEdit={(member) => {
          setSelectedStaffId(null)
          setStaffForm(member)
        }}
      />
      <DepartmentDetailsModal
        key={selectedDepartment?.id ?? 'none'}
        department={selectedDepartment}
        staff={staff}
        canEdit={canWrite}
        onClose={() => setSelectedDepartmentId(null)}
        onEdit={(department) => {
          setSelectedDepartmentId(null)
          setDepartmentForm(department)
        }}
      />
    </>
  )
}
