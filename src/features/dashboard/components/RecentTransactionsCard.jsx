import { useMemo } from 'react'
import Card, { ArrowLink, CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { PAYMENT_METHODS } from '@/constants/status'
import { formatDate } from '@/utils/date'
import { formatCurrency } from '@/utils/format'

const methodLabel = (value) => PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value

export default function RecentTransactionsCard({ invoices, patientById }) {
  const payments = useMemo(
    () =>
      invoices
        .filter((i) => !i.voided)
        .flatMap((invoice) => invoice.payments.map((payment) => ({ ...payment, invoice })))
        .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
        .slice(0, 6),
    [invoices],
  )

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader title="Recent transactions" subtitle="Latest payments received" action={<ArrowLink to="/billing" label="Open billing" />} />
      {payments.length === 0 ? (
        <EmptyState title="No payments yet" />
      ) : (
        <ul className="flex flex-col gap-2">
          {payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl bg-shell px-3 py-2.5">
              <div className="min-w-0">
                <div className="truncate font-bold">{patientById.get(p.invoice.patientId)?.name}</div>
                <div className="text-[13px] text-muted">
                  {p.invoice.id}, {methodLabel(p.method)}, {formatDate(p.date)}
                </div>
              </div>
              <div className="font-bold text-accent">{formatCurrency(p.amount)}</div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
