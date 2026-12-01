import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import PageHeader from '@/components/layout/PageHeader'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import DataTable from '@/components/ui/DataTable'
import Input from '@/components/ui/Input'
import QueryBoundary from '@/components/ui/QueryBoundary'
import StatTile from '@/components/ui/StatTile'
import Tabs from '@/components/ui/Tabs'
import { DEMO_TODAY } from '@/constants/demo'
import { APPOINTMENT_STATUS } from '@/constants/status'
import { useAudit } from '@/hooks/useAudit'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useToast } from '@/hooks/useToast'
import { chartTooltipStyle, cssColor } from '@/utils/chart'
import { downloadCsv, toCsv } from '@/utils/csv'
import { addDaysIso } from '@/utils/date'
import { formatCurrencyWhole, pluralize } from '@/utils/format'
import { appointmentSummary, departmentStats, doctorPerformance, outstandingAging, registrationsByMonth, revenueByMonth } from '../utils/reportStats'

const SECTIONS = [
  { value: 'patients', label: 'Patient registrations' },
  { value: 'appointments', label: 'Appointments' },
  { value: 'doctors', label: 'Doctor performance' },
  { value: 'departments', label: 'Departments' },
  { value: 'revenue', label: 'Revenue' },
  { value: 'outstanding', label: 'Outstanding billing' },
]

const STATUS_COLORS = { scheduled: 'track', confirmed: 'accent', checked_in: 'success', in_consultation: 'info', completed: 'success', cancelled: 'danger', no_show: 'warning' }
const axisTick = { fontSize: 12, fill: cssColor('muted') }
const tooltipProps = { contentStyle: chartTooltipStyle, itemStyle: { color: cssColor('surface') }, labelStyle: { color: cssColor('surface') } }

const col = (id, header, render) => ({ id, header, cell: ({ row }) => render(row.original) })

export default function ReportsPage() {
  const toast = useToast()
  const audit = useAudit()
  const lookups = useLookups()
  const patientsQuery = entities.patients.useList()
  const appointmentsQuery = entities.appointments.useList()
  const invoicesQuery = entities.invoices.useList()
  const [section, setSection] = useState('patients')
  const [from, setFrom] = useState(addDaysIso(DEMO_TODAY, -89))
  const [to, setTo] = useState(DEMO_TODAY)

  const validRange = from && to && from <= to
  const patients = useMemo(() => patientsQuery.data ?? [], [patientsQuery.data])
  const appointments = useMemo(() => appointmentsQuery.data ?? [], [appointmentsQuery.data])
  const invoices = useMemo(() => invoicesQuery.data ?? [], [invoicesQuery.data])
  const staff = useMemo(() => [...lookups.staffById.values()], [lookups.staffById])

  const reports = useMemo(() => {
    if (!validRange) return null
    return {
      registrations: registrationsByMonth(patients, from, to),
      appointments: appointmentSummary(appointments, from, to),
      doctors: doctorPerformance(appointments, staff, from, to),
      departments: departmentStats(appointments, invoices, lookups.staffById, lookups.departmentById, lookups.patientById, from, to),
      revenue: revenueByMonth(invoices, from, to),
      aging: outstandingAging(invoices, to),
    }
  }, [validRange, patients, appointments, invoices, staff, lookups, from, to])

  // One table + CSV definition per section, so the export always matches the screen.
  const tables = useMemo(() => ({
    patients: { rows: reports?.registrations, columns: [col('label', 'Month', (r) => r.label), col('n', 'New patients', (r) => r.registrations)], csv: [['Month', (r) => r.label], ['New patients', (r) => r.registrations]] },
    appointments: { rows: Object.entries(reports?.appointments.byStatus ?? {}).map(([status, count]) => ({ id: status, status, count })), columns: [col('s', 'Status', (r) => APPOINTMENT_STATUS[r.status].label), col('c', 'Appointments', (r) => r.count)], csv: [['Status', (r) => APPOINTMENT_STATUS[r.status].label], ['Appointments', (r) => r.count]] },
    doctors: { rows: reports?.doctors, columns: [col('n', 'Clinician', (r) => <span className="font-bold">{r.name}</span>), col('t', 'Booked', (r) => r.total), col('c', 'Completed', (r) => r.completed), col('x', 'Cancelled', (r) => r.cancelled), col('ns', 'No-show', (r) => r.noShow), col('r', 'Completion', (r) => `${r.completionRate}%`)], csv: [['Clinician', (r) => r.name], ['Booked', (r) => r.total], ['Completed', (r) => r.completed], ['Cancelled', (r) => r.cancelled], ['No-show', (r) => r.noShow], ['Completion %', (r) => r.completionRate]] },
    departments: { rows: reports?.departments, columns: [col('n', 'Department', (r) => <span className="font-bold">{r.name}</span>), col('v', 'Visits', (r) => r.visits), col('c', 'Completed', (r) => r.completed), col('b', 'Billed', (r) => formatCurrencyWhole(r.billed))], csv: [['Department', (r) => r.name], ['Visits', (r) => r.visits], ['Completed', (r) => r.completed], ['Billed', (r) => r.billed]] },
    revenue: { rows: reports?.revenue, columns: [col('m', 'Month', (r) => r.label), col('b', 'Billed', (r) => formatCurrencyWhole(r.billed)), col('c', 'Collected', (r) => formatCurrencyWhole(r.collected))], csv: [['Month', (r) => r.label], ['Billed', (r) => r.billed], ['Collected', (r) => r.collected]] },
    outstanding: { rows: reports?.aging.map((r) => ({ ...r, id: r.key })), columns: [col('l', 'Age', (r) => r.label), col('n', 'Invoices', (r) => r.count), col('a', 'Balance', (r) => formatCurrencyWhole(r.amount))], csv: [['Age', (r) => r.label], ['Invoices', (r) => r.count], ['Balance', (r) => r.amount]] },
  }), [reports])
  const current = tables[section]
  const withIds = useMemo(() => (current.rows ?? []).map((r, i) => ({ id: r.id ?? r.key ?? String(i), ...r })), [current])

  const exportCsv = async () => {
    const csv = toCsv(withIds, current.csv.map(([header, value]) => ({ header, value })))
    downloadCsv(`carevia-report-${section}-demo.csv`, csv)
    await audit('exported', `Exported the ${SECTIONS.find((s) => s.value === section).label.toLowerCase()} report as CSV`)
    toast.success('Report exported')
  }

  const totals = reports && {
    registrations: reports.registrations.reduce((s, r) => s + r.registrations, 0),
    billed: reports.revenue.reduce((s, r) => s + r.billed, 0),
    collected: reports.revenue.reduce((s, r) => s + r.collected, 0),
    outstanding: reports.aging.reduce((s, r) => s + r.amount, 0),
  }

  return (
    <>
      <PageHeader title="Reports" description="Demo analytics calculated from the same fictional data as the rest of the app." actions={<Button variant="outline" icon={Download} onClick={exportCsv} disabled={!validRange}>Export CSV</Button>} />
      <QueryBoundary isLoading={lookups.isLoading || patientsQuery.isLoading || appointmentsQuery.isLoading || invoicesQuery.isLoading} isError={appointmentsQuery.isError || invoicesQuery.isError || lookups.isError}>
        <Card className="flex flex-wrap items-start gap-4">
          <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} error={!validRange ? 'Choose a start date on or before the end date' : undefined} />
        </Card>

        {reports && (
          <>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
              <StatTile label="New patients" value={totals.registrations} bar={{ pct: 100, tone: 'info' }} note={pluralize(reports.registrations.length, 'month')} />
              <StatTile label="Appointments" value={reports.appointments.total} bar={{ pct: reports.appointments.completionRate, tone: 'accent' }} note={`${reports.appointments.completionRate}% completed`} />
              <StatTile label="Collected" value={formatCurrencyWhole(totals.collected)} bar={{ pct: (totals.collected / Math.max(1, totals.billed)) * 100, tone: 'accent' }} note={`of ${formatCurrencyWhole(totals.billed)} billed`} />
              <StatTile label="Outstanding" value={formatCurrencyWhole(totals.outstanding)} bar={{ pct: 100, tone: 'warning' }} note={`as of ${to}`} />
            </div>

            <Card className="flex flex-col gap-4">
              <Tabs label="Report sections" tabs={SECTIONS} value={section} onChange={setSection} />
              <div className="h-[280px]" role="img" aria-label={`Chart for ${SECTIONS.find((s) => s.value === section).label}`}>
                <ResponsiveContainer width="100%" height="100%">
                  {section === 'patients' ? (
                    <BarChart data={reports.registrations}>
                      <CartesianGrid vertical={false} stroke={cssColor('line')} />
                      <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={30} />
                      <Tooltip {...tooltipProps} cursor={false} />
                      <Bar dataKey="registrations" name="New patients" fill={cssColor('accent')} radius={[8, 8, 0, 0]} />
                    </BarChart>
                  ) : section === 'appointments' ? (
                    <PieChart>
                      <Tooltip {...tooltipProps} />
                      <Legend />
                      <Pie data={tables.appointments.rows.map((r) => ({ name: APPOINTMENT_STATUS[r.status].label, value: r.count, status: r.status }))} dataKey="value" nameKey="name" innerRadius={60} outerRadius={105} paddingAngle={2}>
                        {tables.appointments.rows.map((r) => (
                          <Cell key={r.status} fill={cssColor(STATUS_COLORS[r.status])} />
                        ))}
                      </Pie>
                    </PieChart>
                  ) : section === 'doctors' ? (
                    <BarChart data={reports.doctors} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid horizontal={false} stroke={cssColor('line')} />
                      <XAxis type="number" tick={axisTick} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="name" tick={axisTick} axisLine={false} tickLine={false} width={120} />
                      <Tooltip {...tooltipProps} cursor={false} />
                      <Legend />
                      <Bar dataKey="completed" name="Completed" stackId="a" fill={cssColor('success')} />
                      <Bar dataKey="cancelled" name="Cancelled" stackId="a" fill={cssColor('danger')} />
                      <Bar dataKey="noShow" name="No-show" stackId="a" fill={cssColor('warning')} />
                    </BarChart>
                  ) : section === 'departments' ? (
                    <BarChart data={reports.departments}>
                      <CartesianGrid vertical={false} stroke={cssColor('line')} />
                      <XAxis dataKey="name" tick={axisTick} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={34} />
                      <Tooltip {...tooltipProps} cursor={false} />
                      <Bar dataKey="visits" name="Visits" fill={cssColor('accent')} radius={[8, 8, 0, 0]} />
                    </BarChart>
                  ) : section === 'revenue' ? (
                    <LineChart data={reports.revenue}>
                      <CartesianGrid vertical={false} stroke={cssColor('line')} />
                      <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                      <YAxis tick={axisTick} axisLine={false} tickLine={false} width={52} tickFormatter={(v) => `$${v / 1000}k`} />
                      <Tooltip {...tooltipProps} formatter={(v) => formatCurrencyWhole(v)} />
                      <Legend />
                      <Line type="monotone" dataKey="billed" name="Billed" stroke={cssColor('ink')} strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="collected" name="Collected" stroke={cssColor('accent')} strokeWidth={3} dot={false} />
                    </LineChart>
                  ) : (
                    <BarChart data={reports.aging}>
                      <CartesianGrid vertical={false} stroke={cssColor('line')} />
                      <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                      <YAxis tick={axisTick} axisLine={false} tickLine={false} width={52} tickFormatter={(v) => `$${v / 1000}k`} />
                      <Tooltip {...tooltipProps} cursor={false} formatter={(v) => formatCurrencyWhole(v)} />
                      <Bar dataKey="amount" name="Balance" fill={cssColor('warning')} radius={[8, 8, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
              <DataTable columns={current.columns} data={withIds} caption={SECTIONS.find((s) => s.value === section).label} emptyTitle="No data in this date range" />
            </Card>
          </>
        )}
      </QueryBoundary>
    </>
  )
}
