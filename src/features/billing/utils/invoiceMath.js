import { today } from '@/utils/date'
import { round2 } from '@/utils/format'

export const lineTotal = (item) => round2(item.quantity * item.unitPrice)

export const invoiceTotal = (invoice) => round2(invoice.items.reduce((sum, item) => sum + lineTotal(item), 0))

export const amountPaid = (invoice) => round2(invoice.payments.reduce((sum, payment) => sum + payment.amount, 0))

/** Amount still owed. Voided invoices owe nothing. */
export const balanceDue = (invoice) =>
  invoice.voided ? 0 : Math.max(0, round2(invoiceTotal(invoice) - amountPaid(invoice)))

/** paid | pending | partially_paid | overdue | void */
export function invoiceStatus(invoice, on = today()) {
  if (invoice.voided) return 'void'
  if (balanceDue(invoice) <= 0) return 'paid'
  if (invoice.dueDate < on) return 'overdue'
  if (amountPaid(invoice) > 0) return 'partially_paid'
  return 'pending'
}

/** Next invoice id, e.g. INV-20422 */
export function nextInvoiceId(invoices) {
  const highest = invoices.reduce((max, inv) => Math.max(max, Number(inv.id.replace('INV-', '')) || 0), 20000)
  return `INV-${highest + 1}`
}
