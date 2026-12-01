import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '@/components/layout/PageHeader'
import { StatusBadge } from '@/components/ui/Badge'
import BarcodeMeter from '@/components/ui/BarcodeMeter'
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
import { DEMO_TODAY } from '@/constants/demo'
import { PERMISSIONS as P } from '@/constants/permissions'
import { CLAIM_STATUS, INVOICE_STATUS, PAYMENT_METHODS } from '@/constants/status'
import { billingSummary } from '@/features/dashboard/utils/stats'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useModalParam } from '@/hooks/useModalParam'
import { usePagination } from '@/hooks/usePagination'
import { useToast } from '@/hooks/useToast'
import { daysBetween, formatDate } from '@/utils/date'
import { downloadCsv, toCsv } from '@/utils/csv'
import { formatCompactCurrency, formatCurrency, pluralize } from '@/utils/format'
import InvoiceForm from '../components/InvoiceForm'
import { balanceDue, invoiceStatus, invoiceTotal } from '../utils/invoiceMath'
import { PAYERS } from '../utils/invoiceSchema'

const VIEWS = [
  { value: 'all', label: 'All' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'claims', label: 'Claims' },
]

export default function BillingPage() {
  const { can } = useAuth()
  const canWrite = can(P.BILLING_WRITE)
  const navigate = useNavigate()
  const toast = useToast()
  const audit = useAudit()
  const createParam = useModalParam('new')
  const lookups = useLookups()
  const invoicesQuery = entities.invoices.useList()
  const appointmentsQuery = entities.appointments.useList()
  const invoices = useMemo(() => invoicesQuery.data ?? [], [invoicesQuery.data])

  const [view, setView] = useState('all')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [method, setMethod] = useState('')
  const [payer, setPayer] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const summary = useMemo(() => billingSummary(invoices), [invoices])
  const claimCounts = useMemo(() => {
    const counts = { draft: 0, submitted: 0, approved: 0, rejected: 0 }
    invoices.filter((i) => !i.voided && i.claimStatus).forEach((i) => (counts[i.claimStatus] += 1))
    return counts
  }, [invoices])
  const maxClaims = Math.max(1, ...Object.values(claimCounts))
  const oldestSubmitted = invoices.filter((i) => i.claimStatus === 'submitted' && !i.voided).sort((a, b) => a.issueDate.localeCompare(b.issueDate))[0]

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return invoices.filter((i) => {
      const patient = lookups.patientById.get(i.patientId)
      if (view === 'overdue' && invoiceStatus(i) !== 'overdue') return false
      if (view === 'claims' && !i.claimStatus) return false
      if (status && invoiceStatus(i) !== status) return false
      if (method && !i.payments.some((p) => p.method === method)) return false
      if (payer && i.payerName !== payer) return false
      if (from && i.dueDate < from) return false
      if (to && i.dueDate > to) return false
      return !query || `${i.id} ${patient?.name} ${i.payerName} ${i.items[0]?.description}`.toLowerCase().includes(query)
    })
  }, [invoices, view, status, method, payer, from, to, q, lookups.patientById])

  const paging = usePagination(filtered, 8, [view, q, status, method, payer, from, to].join('|'))

  // Visits that were completed but never invoiced.
  const uncharged = useMemo(() => {
    const invoiced = new Set(invoices.map((i) => i.appointmentId).filter(Boolean))
    return (appointmentsQuery.data ?? []).filter((a) => a.status === 'completed' && !invoiced.has(a.id))
  }, [invoices, appointmentsQuery.data])

  const attention = []
  invoices.filter((i) => i.claimStatus === 'rejected' && !i.voided).slice(0, 2).forEach((i) =>
    attention.push({ key: i.id, title: `${i.id} rejected by ${i.payerName}`, text: i.claimNote || 'Review the claim and resubmit.', to: `/billing/${i.id}` }),
  )
  const mostOverdue = invoices.filter((i) => invoiceStatus(i) === 'overdue').sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
  if (mostOverdue) {
    const days = daysBetween(DEMO_TODAY, mostOverdue.dueDate)
    attention.push({ key: 'overdue', title: `${mostOverdue.id} is ${days} days overdue`, text: 'Send a reminder or follow up with the payer.', to: `/billing/${mostOverdue.id}` })
  }
  if (uncharged.length > 0) {
    attention.push({ key: 'uncharged', title: `${pluralize(uncharged.length, 'visit')} completed without a charge`, text: 'Create invoices for these completed visits.', to: canWrite ? '/billing?new=1' : null })
  }

  const columns = useMemo(
    () => [
      { id: 'id', header: 'Invoice', cell: ({ row }) => <span className="font-bold">{row.original.id}</span> },
      {
        id: 'patient',
        header: 'Patient',
        cell: ({ row }) => (
          <div>
            <div className="font-bold">{lookups.patientById.get(row.original.patientId)?.name}</div>
            <div className="text-xs text-muted">{row.original.items[0]?.description}</div>
          </div>
        ),
      },
      { id: 'payer', header: 'Payer', cell: ({ row }) => row.original.payerName },
      { id: 'due', header: 'Due', cell: ({ row }) => formatDate(row.original.dueDate) },
      { id: 'amount', header: 'Amount', cell: ({ row }) => <span className="font-bold">{formatCurrency(invoiceTotal(row.original))}</span> },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge map={INVOICE_STATUS} value={invoiceStatus(row.original)} />
            {row.original.claimStatus && !row.original.voided && <StatusBadge map={CLAIM_STATUS} value={row.original.claimStatus} />}
          </div>
        ),
      },
    ],
    [lookups.patientById],
  )

  const exportCsv = async () => {
    const csv = toCsv(filtered, [
      { header: 'Invoice', value: (i) => i.id },
      { header: 'Patient', value: (i) => lookups.patientById.get(i.patientId)?.name },
      { header: 'Payer', value: (i) => i.payerName },
      { header: 'Issued', value: (i) => i.issueDate },
      { header: 'Due', value: (i) => i.dueDate },
      { header: 'Total', value: (i) => invoiceTotal(i).toFixed(2) },
      { header: 'Balance', value: (i) => balanceDue(i).toFixed(2) },
      { header: 'Status', value: (i) => INVOICE_STATUS[invoiceStatus(i)].label },
    ])
    downloadCsv('carevia-invoices-demo.csv', csv)
    await audit('exported', `Exported ${pluralize(filtered.length, 'invoice')} as CSV`)
    toast.success('Invoices exported')
  }

  const patients = [...lookups.patientById.values()].filter((p) => p.status === 'active')
  const anyFilter = q || status || method || payer || from || to

  return (
    <>
      <PageHeader title="Billing" description="Demo billing with fictional invoices. No real payments are processed." actions={<Button variant="outline" icon={Download} onClick={exportCsv}>Export</Button>} />
      <QueryBoundary isLoading={invoicesQuery.isLoading || lookups.isLoading} isError={invoicesQuery.isError || lookups.isError}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
          <StatTile label="Collected this month" value={formatCurrency(summary.collected).replace('.00', '')} bar={{ pct: summary.pct, tone: 'accent' }} note="Payments received this month" />
          <StatTile label="Outstanding" value={formatCurrency(summary.outstanding).replace('.00', '')} bar={{ pct: 100 - summary.pct, tone: 'warning' }} note={`${summary.openCount} open invoices`} />
          <StatTile label="Claims in review" value={claimCounts.submitted} bar={{ pct: (claimCounts.submitted / Math.max(1, claimCounts.submitted + claimCounts.approved)) * 100, tone: 'info' }} note={oldestSubmitted ? `Oldest submitted ${daysBetween(DEMO_TODAY, oldestSubmitted.issueDate)} days ago` : 'Nothing waiting'} />
          <StatTile label="Overdue 30+ days" value={summary.overdue30Count} bar={{ pct: (summary.overdue30Count / Math.max(1, summary.openCount)) * 100, tone: 'danger' }} note={`${formatCompactCurrency(summary.overdue30Total)} total`} />
        </div>

        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1fr_320px]">
          <Card className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold tracking-tight">Invoices</h2>
              <FilterPills label="Invoice view" options={VIEWS} value={view} onChange={setView} />
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              <SearchField value={q} onChange={setQ} placeholder="Search invoice number, patient or payer" label="Search invoices" className="md:col-span-2 xl:col-span-3" />
              <Select aria-label="Filter by status" placeholder="All statuses" value={status} onChange={(e) => setStatus(e.target.value)} options={Object.entries(INVOICE_STATUS).map(([value, { label }]) => ({ value, label }))} />
              <Select aria-label="Filter by payment method" placeholder="All payment methods" value={method} onChange={(e) => setMethod(e.target.value)} options={PAYMENT_METHODS} />
              <Select aria-label="Filter by payer" placeholder="All payers" value={payer} onChange={(e) => setPayer(e.target.value)} options={PAYERS.map((p) => ({ value: p, label: p }))} />
              <Input aria-label="Due from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} hint="Due from" />
              <Input aria-label="Due to" type="date" value={to} onChange={(e) => setTo(e.target.value)} hint="Due to" />
              {anyFilter && (
                <div className="flex items-start">
                  <Button variant="ghost" size="sm" onClick={() => { setQ(''); setStatus(''); setMethod(''); setPayer(''); setFrom(''); setTo('') }}>
                    Clear filters
                  </Button>
                </div>
              )}
            </div>
            <DataTable columns={columns} data={paging.pageItems} onRowClick={(i) => navigate(`/billing/${i.id}`)} caption="Invoices" emptyTitle="No invoices found" emptyDescription="Try a different search or filter." />
            <Pagination {...paging} onPageChange={paging.setPage} />
          </Card>

          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-4">
              <h2 className="text-2xl font-semibold tracking-tight">Insurance claims</h2>
              {Object.entries(claimCounts).map(([key, count]) => (
                <div key={key}>
                  <div className="mb-1 flex justify-between text-sm font-semibold">
                    <span>{CLAIM_STATUS[key].label}</span>
                    <span>{count}</span>
                  </div>
                  <BarcodeMeter value={(count / maxClaims) * 100} tone={{ draft: 'muted', submitted: 'info', approved: 'success', rejected: 'danger' }[key]} height={22} label={`${CLAIM_STATUS[key].label} ${count}`} />
                </div>
              ))}
            </Card>
            <section className="flex flex-col gap-3 rounded-card bg-accent-soft p-5 sm:p-6">
              <h2 className="text-2xl font-semibold tracking-tight">Needs attention</h2>
              {attention.length === 0 && <p className="text-sm text-subtle">Nothing needs attention.</p>}
              {attention.map((item) => {
                const body = (
                  <>
                    <span className="block font-bold">{item.title}</span>
                    <span className="block text-[13px] text-muted">{item.text}</span>
                  </>
                )
                return item.to ? (
                  <Link key={item.key} to={item.to} className="rounded-2xl bg-surface px-4 py-3 hover:shadow-md">
                    {body}
                  </Link>
                ) : (
                  <div key={item.key} className="rounded-2xl bg-surface px-4 py-3">
                    {body}
                  </div>
                )
              })}
            </section>
          </div>
        </div>
      </QueryBoundary>

      <Modal open={createParam.isOpen && canWrite} onClose={createParam.close} title="Create invoice" description="Demo invoice for a fictional patient." size="lg">
        <InvoiceForm patients={patients} onDone={createParam.close} />
      </Modal>
    </>
  )
}
