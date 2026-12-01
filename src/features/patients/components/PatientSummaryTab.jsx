import { Droplet, Mail, MapPin, Phone } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import Badge, { StatusBadge } from '@/components/ui/Badge'
import EmptyState from '@/components/ui/EmptyState'
import { PERMISSIONS as P } from '@/constants/permissions'
import { APPOINTMENT_STATUS, INVOICE_STATUS } from '@/constants/status'
import { amountPaid, balanceDue, invoiceStatus, invoiceTotal } from '@/features/billing/utils/invoiceMath'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { formatDate } from '@/utils/date'
import { formatCurrency } from '@/utils/format'

function Detail({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface">
        <Icon size={16} aria-hidden="true" />
      </span>
      <div>
        <div className="text-xs text-muted">{label}</div>
        <div className="text-sm font-semibold">{children || '-'}</div>
      </div>
    </div>
  )
}

export default function PatientSummaryTab({ patient }) {
  const { can } = useAuth()
  const { staffById } = useLookups()
  const appointmentsQuery = entities.appointments.useList()
  const invoicesQuery = entities.invoices.useList()

  const visits = useMemo(
    () => (appointmentsQuery.data ?? []).filter((a) => a.patientId === patient.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 8),
    [appointmentsQuery.data, patient.id],
  )
  const bills = useMemo(
    () => (invoicesQuery.data ?? []).filter((i) => i.patientId === patient.id).sort((a, b) => b.issueDate.localeCompare(a.issueDate)).slice(0, 6),
    [invoicesQuery.data, patient.id],
  )
  const outstanding = bills.reduce((sum, i) => sum + balanceDue(i), 0)

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="flex flex-col gap-4 rounded-2xl bg-shell p-5">
        <h2 className="text-xl font-semibold tracking-tight">Contact and details</h2>
        <Detail icon={Phone} label="Phone">{patient.phone}</Detail>
        <Detail icon={Mail} label="Email">{patient.email}</Detail>
        <Detail icon={MapPin} label="Address">{patient.address}</Detail>
        <Detail icon={Droplet} label="Blood group">{patient.bloodGroup}</Detail>
        <div className="flex flex-wrap gap-2 text-sm">
          <Badge tone="info">Payer: {patient.insurer}</Badge>
          <Badge>Registered {formatDate(patient.registeredAt)}</Badge>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl bg-shell p-5">
        <h2 className="text-xl font-semibold tracking-tight">Appointment history</h2>
        {visits.length === 0 ? (
          <EmptyState title="No appointments yet" />
        ) : (
          <ul className="flex flex-col gap-2">
            {visits.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-bold">{a.reason}</div>
                  <div className="text-xs text-muted">
                    {formatDate(a.date)}, {a.time} with {staffById.get(a.doctorId)?.name}
                  </div>
                </div>
                <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {can(P.BILLING_VIEW) && (
        <section className="flex flex-col gap-3 rounded-2xl bg-shell p-5 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold tracking-tight">Billing history</h2>
            <span className="text-sm text-muted">Outstanding: <strong className="text-ink">{formatCurrency(outstanding)}</strong></span>
          </div>
          {bills.length === 0 ? (
            <EmptyState title="No invoices" />
          ) : (
            <ul className="flex flex-col gap-2">
              {bills.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2 text-sm">
                  <Link to={`/billing/${i.id}`} className="font-bold text-accent hover:underline">
                    {i.id}
                  </Link>
                  <span className="min-w-0 flex-1 truncate text-muted">{i.items[0]?.description}</span>
                  <span>
                    {formatCurrency(amountPaid(i))} of {formatCurrency(invoiceTotal(i))}
                  </span>
                  <StatusBadge map={INVOICE_STATUS} value={invoiceStatus(i)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
