import { StatusBadge } from '@/components/ui/Badge'
import { INVOICE_STATUS, PAYMENT_METHODS } from '@/constants/status'
import { formatDate } from '@/utils/date'
import { formatCurrency } from '@/utils/format'
import { amountPaid, balanceDue, invoiceStatus, invoiceTotal, lineTotal } from '../utils/invoiceMath'

const methodLabel = (value) => PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value

/** The invoice as a printable document (also what the Print button prints). */
export default function InvoiceDocument({ invoice, patient, clinicName }) {
  const status = invoiceStatus(invoice)
  return (
    <article aria-label={`Invoice ${invoice.id}`} className="rounded-card bg-surface p-6 sm:p-10 print:rounded-none print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-2xl font-extrabold tracking-tight">Carevia</p>
          <p className="text-sm text-muted">{clinicName}</p>
          <p className="mt-1 text-xs text-muted">Demo invoice with fictional data</p>
        </div>
        <div className="text-right">
          <h2 className="text-3xl font-semibold tracking-tight">{invoice.id}</h2>
          <div className="mt-1"><StatusBadge map={INVOICE_STATUS} value={status} /></div>
        </div>
      </header>

      <section className="grid gap-4 py-6 text-sm sm:grid-cols-3">
        <div>
          <p className="text-muted">Billed to</p>
          <p className="font-bold">{patient?.name}</p>
          <p>MRN {patient?.mrn}</p>
          <p className="text-muted">{patient?.address}</p>
        </div>
        <div>
          <p className="text-muted">Payer</p>
          <p className="font-bold">{invoice.payerName}</p>
        </div>
        <div>
          <p className="text-muted">Dates</p>
          <p>Issued {formatDate(invoice.issueDate)}</p>
          <p>Due {formatDate(invoice.dueDate)}</p>
        </div>
      </section>

      <table className="w-full text-left text-sm">
        <caption className="sr-only">Invoice line items</caption>
        <thead>
          <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <th scope="col" className="py-2">Description</th>
            <th scope="col" className="py-2 text-right">Qty</th>
            <th scope="col" className="py-2 text-right">Unit price</th>
            <th scope="col" className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item) => (
            <tr key={item.id} className="border-b border-line">
              <td className="py-3">{item.description}</td>
              <td className="py-3 text-right">{item.quantity}</td>
              <td className="py-3 text-right">{formatCurrency(item.unitPrice)}</td>
              <td className="py-3 text-right font-semibold">{formatCurrency(lineTotal(item))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ml-auto mt-4 w-full max-w-xs text-sm">
        <div className="flex justify-between py-1"><dt className="text-muted">Total</dt><dd className="font-semibold">{formatCurrency(invoiceTotal(invoice))}</dd></div>
        <div className="flex justify-between py-1"><dt className="text-muted">Paid</dt><dd className="font-semibold">{formatCurrency(amountPaid(invoice))}</dd></div>
        <div className="flex justify-between border-t border-line py-2 text-lg"><dt className="font-bold">Balance due</dt><dd className="font-bold">{formatCurrency(balanceDue(invoice))}</dd></div>
      </dl>

      {invoice.payments.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 font-bold">Payments</h3>
          <ul className="flex flex-col gap-1 text-sm">
            {invoice.payments.map((p) => (
              <li key={p.id} className="flex justify-between rounded-xl bg-shell px-3 py-2">
                <span>{formatDate(p.date)}, {methodLabel(p.method)}</span>
                <span className="font-semibold">{formatCurrency(p.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
