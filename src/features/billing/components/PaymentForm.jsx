import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { PAYMENT_METHODS } from '@/constants/status'
import { useAudit } from '@/hooks/useAudit'
import * as entities from '@/hooks/useEntities'
import { useToast } from '@/hooks/useToast'
import { today } from '@/utils/date'
import { uniqueId } from '@/utils/id'
import { formatCurrency, round2 } from '@/utils/format'
import { balanceDue } from '../utils/invoiceMath'
import { buildPaymentSchema } from '../utils/invoiceSchema'

/** Record a payment against an invoice. No real payment processing happens. */
export default function PaymentForm({ invoice, onDone }) {
  const toast = useToast()
  const audit = useAudit()
  const update = entities.invoices.useUpdate()
  const balance = balanceDue(invoice)
  const schema = useMemo(() => buildPaymentSchema(balance), [balance])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { amount: balance, method: invoice.payerType === 'insurance' ? 'insurance' : 'card', date: today() },
  })

  const onSubmit = async (values) => {
    const payment = { id: uniqueId('pay'), date: values.date, amount: round2(values.amount), method: values.method }
    await update.mutateAsync({ id: invoice.id, changes: { payments: [...invoice.payments, payment] } })
    await audit('edited', `Recorded a ${formatCurrency(payment.amount)} payment on ${invoice.id}`, invoice.patientId)
    toast.success('Payment recorded')
    onDone()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Balance due: <strong className="text-ink">{formatCurrency(balance)}</strong>. This records a payment in the demo only; no money moves.
      </p>
      <Input label="Amount" type="number" step="0.01" required error={errors.amount?.message} {...register('amount')} />
      <Select label="Method" required options={PAYMENT_METHODS} error={errors.method?.message} {...register('method')} />
      <Input label="Payment date" type="date" required error={errors.date?.message} {...register('date')} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          Record payment
        </Button>
      </div>
    </form>
  )
}
