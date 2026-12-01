import { Mail, Phone } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '@/components/layout/PageHeader'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'
import QueryBoundary from '@/components/ui/QueryBoundary'
import SearchField from '@/components/ui/SearchField'
import Select from '@/components/ui/Select'
import { PERMISSIONS as P } from '@/constants/permissions'
import StaffForm from '@/features/staff/components/StaffForm'
import { formatShift, isDoctor, isOnShift } from '@/features/staff/utils/staffUtils'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useModalParam } from '@/hooks/useModalParam'
import { doctorAppointmentStats, doctorAvailability } from '../utils/doctorStats'

export default function DoctorsPage() {
  const { can } = useAuth()
  const canWrite = can(P.STAFF_WRITE)
  const createParam = useModalParam('new')
  const staffQuery = entities.staff.useList()
  const departmentsQuery = entities.departments.useList()
  const appointmentsQuery = entities.appointments.useList()
  const [q, setQ] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [status, setStatus] = useState('active')

  const departments = useMemo(() => departmentsQuery.data ?? [], [departmentsQuery.data])
  const departmentName = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments])
  const doctors = useMemo(() => (staffQuery.data ?? []).filter(isDoctor), [staffQuery.data])

  const visible = useMemo(() => {
    const query = q.trim().toLowerCase()
    return doctors.filter((d) => {
      if (status !== 'all' && d.status !== status) return false
      if (departmentId && d.departmentId !== departmentId) return false
      return !query || `${d.name} ${d.title}`.toLowerCase().includes(query)
    })
  }, [doctors, q, departmentId, status])

  return (
    <>
      <PageHeader title="Doctors" description="Fictional physicians. Availability follows the demo clock." />
      <Card className="flex flex-col gap-4">
        <QueryBoundary isLoading={staffQuery.isLoading || departmentsQuery.isLoading} isError={staffQuery.isError}>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <SearchField value={q} onChange={setQ} placeholder="Search by name or specialization" label="Search doctors" />
            <Select aria-label="Filter by department" placeholder="All departments" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} options={departments.map((d) => ({ value: d.id, label: d.name }))} />
            <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }, { value: 'all', label: 'All statuses' }]} />
          </div>
          {visible.length === 0 ? (
            <EmptyState title="No doctors found" description="Try a different search or filter." />
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((doctor) => {
                const availability = doctorAvailability(doctor, isOnShift)
                const stats = doctorAppointmentStats(appointmentsQuery.data ?? [], doctor.id)
                return (
                  <li key={doctor.id} className="flex flex-col gap-3 rounded-[24px] bg-shell p-5">
                    <div className="flex items-start gap-3">
                      <Avatar name={doctor.name} size="lg" />
                      <div className="min-w-0 flex-1">
                        <Link to={`/doctors/${doctor.id}`} className="block truncate text-lg font-bold hover:text-accent">
                          {doctor.name}
                        </Link>
                        <div className="truncate text-sm text-muted">{doctor.title}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone={availability.tone}>{availability.label}</Badge>
                      <Badge>{departmentName.get(doctor.departmentId)}</Badge>
                    </div>
                    <p className="text-sm">{formatShift(doctor)}</p>
                    <div className="grid grid-cols-3 gap-2 text-center text-xs text-muted">
                      <div className="rounded-xl bg-surface py-2"><div className="text-lg font-semibold text-ink">{stats.today}</div>Today</div>
                      <div className="rounded-xl bg-surface py-2"><div className="text-lg font-semibold text-ink">{stats.upcoming}</div>Upcoming</div>
                      <div className="rounded-xl bg-surface py-2"><div className="text-lg font-semibold text-ink">{stats.completed}</div>Completed</div>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                      <span className="flex items-center gap-1.5"><Mail size={13} aria-hidden="true" />{doctor.email}</span>
                      <span className="flex items-center gap-1.5"><Phone size={13} aria-hidden="true" />{doctor.phone}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </QueryBoundary>
        {canWrite && (
          <div>
            <Button onClick={createParam.open}>Add doctor</Button>
          </div>
        )}
      </Card>

      <Modal open={createParam.isOpen && canWrite} onClose={createParam.close} title="Add doctor" description="Creates a staff record with the Physician role." size="lg">
        <StaffForm fixedRole="Physician" departments={departments} onDone={createParam.close} />
      </Modal>
    </>
  )
}
