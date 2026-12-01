import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '@/components/layout/PageHeader'
import Avatar from '@/components/ui/Avatar'
import { StatusBadge } from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import DataTable from '@/components/ui/DataTable'
import FilterPills from '@/components/ui/FilterPills'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Pagination from '@/components/ui/Pagination'
import QueryBoundary from '@/components/ui/QueryBoundary'
import SearchField from '@/components/ui/SearchField'
import Select from '@/components/ui/Select'
import StatTile from '@/components/ui/StatTile'
import { PERMISSIONS as P } from '@/constants/permissions'
import { ACTIVE_APPOINTMENT_STATUSES, APPOINTMENT_STATUS } from '@/constants/status'
import { isClinician } from '@/features/staff/utils/staffUtils'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useModalParam } from '@/hooks/useModalParam'
import { usePagination } from '@/hooks/usePagination'
import { ageFromDob, addDaysIso, formatDate, today, weekDates } from '@/utils/date'
import AppointmentDetailsModal from '../components/AppointmentDetailsModal'
import AppointmentForm from '../components/AppointmentForm'
import OpenSlotsCard from '../components/OpenSlotsCard'
import WaitingRoomCard from '../components/WaitingRoomCard'
import WeekCalendar from '../components/WeekCalendar'
import { openSlots, scopeAppointments, waitMinutes } from '../utils/scheduling'

const VIEWS = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'upcoming', label: 'Upcoming' },
]
const EMPTY_FILTERS = { q: '', doctorId: '', departmentId: '', status: '' }
const FORM_TITLES = { create: 'Book appointment', edit: 'Edit appointment', reschedule: 'Reschedule appointment' }

export default function AppointmentsPage() {
  const { user, can } = useAuth()
  const canWrite = can(P.APPOINTMENTS_WRITE)
  const [params, setParams] = useSearchParams()
  const date = params.get('date') ?? today()
  const [view, setView] = useState('day')
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [form, setForm] = useState(null) // { mode, appointment?, defaults? }
  const [selectedId, setSelectedId] = useState(null)
  const createParam = useModalParam('new')

  const lookups = useLookups()
  const appointmentsQuery = entities.appointments.useList()
  const staffList = useMemo(() => [...lookups.staffById.values()], [lookups.staffById])
  const departmentList = useMemo(() => [...lookups.departmentById.values()], [lookups.departmentById])
  const all = useMemo(() => scopeAppointments(appointmentsQuery.data ?? [], user), [appointmentsQuery.data, user])

  const setDate = (next) =>
    setParams((current) => {
      const copy = new URLSearchParams(current)
      copy.set('date', next)
      return copy
    })
  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }))

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    return all.filter((a) => {
      const patient = lookups.patientById.get(a.patientId)
      if (filters.doctorId && a.doctorId !== filters.doctorId) return false
      if (filters.status && a.status !== filters.status) return false
      if (filters.departmentId && lookups.staffById.get(a.doctorId)?.departmentId !== filters.departmentId) return false
      if (q && !`${patient?.name} ${patient?.mrn} ${a.reason}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [all, filters, lookups.patientById, lookups.staffById])

  const week = useMemo(() => weekDates(date), [date])
  const rows = useMemo(() => {
    let list
    if (view === 'day') list = filtered.filter((a) => a.date === date)
    else if (view === 'week') list = filtered.filter((a) => week.includes(a.date))
    else list = filtered.filter((a) => a.date >= today() && ACTIVE_APPOINTMENT_STATUSES.includes(a.status))
    return [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  }, [filtered, view, date, week])

  const paging = usePagination(rows, 10, `${view}|${date}|${Object.values(filters).join('|')}`)

  // Tiles always describe the selected day.
  const dayStats = useMemo(() => {
    const day = all.filter((a) => a.date === date && a.status !== 'cancelled' && a.status !== 'no_show')
    const clinicians = staffList.filter(isClinician)
    const open = clinicians.reduce((sum, c) => sum + openSlots(appointmentsQuery.data ?? [], c, date).length, 0)
    const waiting = day.filter((a) => a.status === 'checked_in')
    return {
      booked: day.length,
      open,
      checkedIn: day.filter((a) => a.status === 'checked_in' || a.status === 'in_consultation').length,
      inConsult: day.filter((a) => a.status === 'in_consultation').length,
      waiting: waiting.length,
      longest: Math.max(0, ...waiting.map(waitMinutes)),
      needsConfirm: day.filter((a) => a.status === 'scheduled').length,
    }
  }, [all, appointmentsQuery.data, staffList, date])

  const columns = useMemo(
    () => [
      {
        id: 'time',
        header: 'When',
        cell: ({ row }) => (
          <div className="font-bold">
            {row.original.time}
            {view !== 'day' && <div className="text-xs font-medium text-muted">{formatDate(row.original.date, 'EEE d MMM')}</div>}
          </div>
        ),
      },
      {
        id: 'patient',
        header: 'Patient',
        cell: ({ row }) => {
          const patient = lookups.patientById.get(row.original.patientId)
          if (!patient) return 'Unknown'
          return (
            <div className="flex items-center gap-3">
              <Avatar name={patient.name} />
              <div className="min-w-0">
                <div className="font-bold">{patient.name}</div>
                <div className="text-xs text-muted">
                  {patient.gender}, {ageFromDob(patient.dob)} / MRN {patient.mrn}
                </div>
              </div>
            </div>
          )
        },
      },
      { id: 'reason', header: 'Reason', cell: ({ row }) => row.original.reason },
      {
        id: 'clinician',
        header: 'Clinician',
        cell: ({ row }) => {
          const clinician = lookups.staffById.get(row.original.doctorId)
          return (
            <div>
              <div className="font-bold">{clinician?.name}</div>
              <div className="text-xs text-muted">{lookups.departmentById.get(clinician?.departmentId)?.name}</div>
            </div>
          )
        },
      },
      { id: 'status', header: 'Status', cell: ({ row }) => <StatusBadge map={APPOINTMENT_STATUS} value={row.original.status} /> },
    ],
    [lookups, view],
  )

  const selected = all.find((a) => a.id === selectedId) ?? null
  const formState = form ?? (createParam.isOpen && canWrite ? { mode: 'create' } : null)
  const closeForm = () => {
    setForm(null)
    createParam.close()
  }

  const shiftDate = (days) => setDate(addDaysIso(date, view === 'week' ? days * 7 : days))
  const hasFilters = Object.values(filters).some(Boolean)

  return (
    <>
      <PageHeader
        title="Appointments"
        actions={<FilterPills label="View" options={VIEWS} value={view} onChange={setView} />}
      />

      <QueryBoundary isLoading={lookups.isLoading || appointmentsQuery.isLoading} isError={appointmentsQuery.isError || lookups.isError} onRetry={appointmentsQuery.refetch}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
          <StatTile label={date === today() ? 'Booked today' : `Booked ${formatDate(date, 'd MMM')}`} value={dayStats.booked} bar={{ pct: (dayStats.booked / Math.max(1, dayStats.booked + dayStats.open)) * 100, tone: 'accent' }} note={`${dayStats.open} slots still open`} />
          <StatTile label="Checked in" value={dayStats.checkedIn} bar={{ pct: (dayStats.checkedIn / Math.max(1, dayStats.booked)) * 100, tone: 'info' }} note={`${dayStats.inConsult} in consultation`} />
          <StatTile label="Waiting now" value={dayStats.waiting} bar={{ pct: (dayStats.waiting / Math.max(1, dayStats.booked)) * 100, tone: 'warning' }} note={`Longest wait ${dayStats.longest} min`} />
          <StatTile label="Needs confirmation" value={dayStats.needsConfirm} bar={{ pct: (dayStats.needsConfirm / Math.max(1, dayStats.booked)) * 100, tone: 'danger' }} note="Scheduled, not yet confirmed" />
        </div>

        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1fr_320px]">
          <Card className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold tracking-tight">
                {view === 'upcoming' ? 'Upcoming appointments' : view === 'week' ? `Week of ${formatDate(week[0], 'd MMM')}` : date === today() ? "Today's schedule" : formatDate(date, 'EEEE d MMMM')}
              </h2>
              {view !== 'upcoming' && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" size="sm" aria-label={view === 'week' ? 'Previous week' : 'Previous day'} onClick={() => shiftDate(-1)}>
                    <ChevronLeft size={16} />
                  </Button>
                  <Input aria-label="Choose date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="w-44" />
                  <Button variant="secondary" size="sm" aria-label={view === 'week' ? 'Next week' : 'Next day'} onClick={() => shiftDate(1)}>
                    <ChevronRight size={16} />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setDate(today())}>
                    Today
                  </Button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              <SearchField value={filters.q} onChange={(v) => setFilter('q', v)} placeholder="Search patient, MRN or reason" label="Search appointments" className="md:col-span-2 xl:col-span-1" />
              <Select aria-label="Filter by clinician" placeholder="All clinicians" value={filters.doctorId} onChange={(e) => setFilter('doctorId', e.target.value)} options={staffList.filter(isClinician).map((s) => ({ value: s.id, label: s.name }))} />
              <Select aria-label="Filter by department" placeholder="All departments" value={filters.departmentId} onChange={(e) => setFilter('departmentId', e.target.value)} options={departmentList.map((d) => ({ value: d.id, label: d.name }))} />
              <Select aria-label="Filter by status" placeholder="All statuses" value={filters.status} onChange={(e) => setFilter('status', e.target.value)} options={Object.entries(APPOINTMENT_STATUS).map(([value, { label }]) => ({ value, label }))} />
            </div>
            {hasFilters && (
              <div>
                <Button variant="ghost" size="sm" onClick={() => setFilters(EMPTY_FILTERS)}>
                  Clear filters
                </Button>
              </div>
            )}

            {view === 'week' ? (
              <WeekCalendar
                date={date}
                appointments={filtered}
                patientById={lookups.patientById}
                onSelectAppointment={(a) => setSelectedId(a.id)}
                onSelectDay={(d) => {
                  setDate(d)
                  setView('day')
                }}
              />
            ) : (
              <>
                <DataTable
                  columns={columns}
                  data={paging.pageItems}
                  onRowClick={(a) => setSelectedId(a.id)}
                  caption="Appointments"
                  emptyTitle="No appointments found"
                  emptyDescription={hasFilters ? 'Try clearing a filter.' : 'Nothing is booked for this selection.'}
                />
                <Pagination {...paging} onPageChange={paging.setPage} />
              </>
            )}
          </Card>

          <div className="flex flex-col gap-4">
            <WaitingRoomCard appointments={all} patientById={lookups.patientById} staffById={lookups.staffById} departmentById={lookups.departmentById} onSelect={(a) => setSelectedId(a.id)} />
            <OpenSlotsCard
              appointments={appointmentsQuery.data ?? []}
              staff={staffList}
              departmentById={lookups.departmentById}
              date={date}
              canBook={canWrite}
              onBook={(defaults) => setForm({ mode: 'create', defaults })}
            />
          </div>
        </div>
      </QueryBoundary>

      <Modal open={Boolean(formState)} onClose={closeForm} title={formState ? FORM_TITLES[formState.mode] : ''} description="Overlapping visits for the same clinician or patient are blocked.">
        {formState && <AppointmentForm key={`${formState.mode}-${formState.appointment?.id ?? 'new'}-${formState.defaults?.time ?? ''}`} {...formState} onDone={closeForm} />}
      </Modal>

      <AppointmentDetailsModal
        key={selected?.id ?? 'none'}
        appointment={selected}
        onClose={() => setSelectedId(null)}
        onEdit={(appointment) => {
          setSelectedId(null)
          setForm({ mode: 'edit', appointment })
        }}
        onReschedule={(appointment) => {
          setSelectedId(null)
          setForm({ mode: 'reschedule', appointment })
        }}
      />
    </>
  )
}
