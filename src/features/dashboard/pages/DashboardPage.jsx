import { Briefcase, CreditCard, ShieldCheck, Users } from 'lucide-react'
import { useMemo } from 'react'
import PageHeader from '@/components/layout/PageHeader'
import QueryBoundary from '@/components/ui/QueryBoundary'
import StatTile from '@/components/ui/StatTile'
import { PERMISSIONS as P } from '@/constants/permissions'
import { scopeAppointments } from '@/features/appointments/utils/scheduling'
import { usePatientAccess } from '@/features/patients/hooks/usePatientAccess'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useSettings } from '@/hooks/useSettings'
import { formatCompactCurrency } from '@/utils/format'
import ClinicScheduleCard from '../components/ClinicScheduleCard'
import CollectionsCard from '../components/CollectionsCard'
import DepartmentVisitsCard from '../components/DepartmentVisitsCard'
import DoctorAvailabilityCard from '../components/DoctorAvailabilityCard'
import RecentActivityCard from '../components/RecentActivityCard'
import RecentRegistrationsCard from '../components/RecentRegistrationsCard'
import RecentTransactionsCard from '../components/RecentTransactionsCard'
import TrendCard from '../components/TrendCard'
import UpcomingAppointmentsCard from '../components/UpcomingAppointmentsCard'
import {
  accessSummary,
  billingSummary,
  collectionsByWeek,
  inProgress,
  staffOnShift,
  todayVisits,
  visitsByDepartment,
  weeklyTrend,
} from '../utils/stats'

export default function DashboardPage() {
  const { user, can } = useAuth()
  const { settings } = useSettings()
  const lookups = useLookups()
  const { visiblePatients } = usePatientAccess()
  const appointmentsQuery = entities.appointments.useList()
  const invoicesQuery = entities.invoices.useList()
  const requestsQuery = entities.accessRequests.useList()
  const eventsQuery = entities.auditEvents.useList()

  const staff = useMemo(() => [...lookups.staffById.values()], [lookups.staffById])
  const appointments = useMemo(() => scopeAppointments(appointmentsQuery.data ?? [], user), [appointmentsQuery.data, user])
  const invoices = useMemo(() => invoicesQuery.data ?? [], [invoicesQuery.data])

  const stats = useMemo(
    () => ({
      today: todayVisits(appointments),
      trend: weeklyTrend(appointments),
      departments: visitsByDepartment(appointments, lookups.staffById, lookups.departmentById),
      billing: billingSummary(invoices),
      weekly: collectionsByWeek(invoices),
      access: accessSummary(requestsQuery.data ?? []),
      roomsInUse: inProgress(appointments).length,
      shift: staffOnShift(staff),
    }),
    [appointments, invoices, requestsQuery.data, lookups.staffById, lookups.departmentById, staff],
  )

  const isLoading = lookups.isLoading || appointmentsQuery.isLoading || invoicesQuery.isLoading
  const canAppointments = can(P.APPOINTMENTS_VIEW)

  return (
    <>
      <PageHeader title="Overview" />
      <QueryBoundary isLoading={isLoading} isError={lookups.isError || appointmentsQuery.isError || invoicesQuery.isError}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(230px,100%),1fr))] gap-4">
          {canAppointments && (
            <StatTile
              label="Patients today"
              value={stats.today.total}
              icon={Users}
              meter={{ aLabel: 'Seen', bLabel: 'Upcoming', a: stats.today.seen, b: stats.today.upcoming, pct: stats.today.pct, tone: 'accent' }}
            />
          )}
          {can(P.STAFF_VIEW) && (
            <StatTile
              label="Staff on shift"
              value={stats.shift.present}
              icon={Briefcase}
              meter={{ aLabel: 'Present', bLabel: 'On leave', a: stats.shift.present, b: stats.shift.onLeave, pct: stats.shift.pct, tone: 'warning' }}
            />
          )}
          {can(P.BILLING_VIEW) && (
            <StatTile
              label="Open invoices"
              value={formatCompactCurrency(stats.billing.outstanding)}
              icon={CreditCard}
              meter={{
                aLabel: 'Collected',
                bLabel: 'Outstanding',
                a: formatCompactCurrency(stats.billing.collected),
                b: formatCompactCurrency(stats.billing.outstanding),
                pct: stats.billing.pct,
                tone: 'accent',
              }}
            />
          )}
          {can(P.ACCESS_VIEW) && (
            <StatTile
              label="Chart access requests"
              value={stats.access.pending}
              icon={ShieldCheck}
              meter={{ aLabel: 'Approved', bLabel: 'Pending', a: stats.access.approved, b: stats.access.pending, pct: stats.access.pct, tone: 'info' }}
            />
          )}
        </div>

        {(canAppointments || can(P.BILLING_VIEW)) && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.45fr_1fr]">
            {canAppointments && <TrendCard trend={stats.trend} canOpen />}
            {can(P.BILLING_VIEW) && <CollectionsCard weekly={stats.weekly} collected={stats.billing.collected} />}
          </div>
        )}

        {canAppointments && <DepartmentVisitsCard departments={stats.departments} />}

        {canAppointments && (
          <ClinicScheduleCard
            appointments={appointments}
            patientById={lookups.patientById}
            roomsInUse={stats.roomsInUse}
            site={{ street: 'Main Street', name: settings.clinicName }}
          />
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {canAppointments && <UpcomingAppointmentsCard appointments={appointments} patientById={lookups.patientById} staffById={lookups.staffById} />}
          {can(P.PATIENTS_VIEW) && <RecentRegistrationsCard patients={visiblePatients} />}
          {can(P.BILLING_VIEW) && <RecentTransactionsCard invoices={invoices} patientById={lookups.patientById} />}
          {can(P.DOCTORS_VIEW) && <DoctorAvailabilityCard staff={staff} departmentById={lookups.departmentById} />}
          {can(P.ACCESS_VIEW) && <RecentActivityCard events={eventsQuery.data ?? []} staffById={lookups.staffById} />}
        </div>
      </QueryBoundary>
    </>
  )
}
