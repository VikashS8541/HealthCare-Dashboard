import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { useAudit } from '@/hooks/useAudit'
import * as entities from '@/hooks/useEntities'
import { useToast } from '@/hooks/useToast'
import { addDaysIso, today } from '@/utils/date'
import { formatCurrency } from '@/utils/format'
import { PAYERS, buildInvoiceSchema, payerTypeOf } from '../utils/invoiceSchema'
import { amountPaid, nextInvoiceId } from '../utils/invoiceMath'

/** Create an invoice, or edit one when `invoice` is given. */
export default function InvoiceForm({ invoice = null, patients, onDone }) {
  const toast = useToast()
  const audit = useAudit()
  const invoicesQuery = entities.invoices.useList()
  const create = entities.invoices.useCreate()
  const update = entities.invoices.useUpdate()

  const schema = useMemo(() => buildInvoiceSchema(invoice ? amountPaid(invoice) : 0), [invoice])
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      patientId: invoice?.patientId ?? '',
      issueDate: invoice?.issueDate ?? today(),
      dueDate: invoice?.dueDate ?? addDaysIso(today(), 14),
      payerName: invoice?.payerName ?? 'Self-pay',
      items: invoice?.items.map(({ description, quantity, unitPrice }) => ({ description, quantity, unitPrice })) ?? [{ description: '', quantity: 1, unitPrice: 0 }],
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const items = useWatch({ control, name: 'items' })
  const total = (items ?? []).reduce((sum, item) => sum + (Number(item?.quantity) || 0) * (Number(item?.unitPrice) || 0), 0)

  const onPatientChange = (event) => {
    // Pre-select the payer on file for the chosen patient.
    const patient = patients.find((p) => p.id === event.target.value)
    if (patient && !invoice) setValue('payerName', patient.insurer)
  }

  const onSubmit = async (values) => {
    const items = values.items.map((item, i) => ({ id: invoice?.items[i]?.id ?? `li-${i + 1}`, description: item.description, quantity: Number(item.quantity), unitPrice: Number(item.unitPrice) }))
    const payerType = payerTypeOf(values.payerName)
    try {
      if (invoice) {
        await update.mutateAsync({ id: invoice.id, changes: { ...values, items, payerType, claimStatus: payerType === 'insurance' ? invoice.claimStatus ?? 'draft' : null } })
        await audit('edited', `Edited invoice ${invoice.id}`, values.patientId)
        toast.success('Invoice updated')
      } else {
        const id = nextInvoiceId(invoicesQuery.data ?? [])
        await create.mutateAsync({ ...values, id, items, payerType, appointmentId: null, claimStatus: payerType === 'insurance' ? 'draft' : null, claimNote: '', payments: [], voided: false })
        await audit('edited', `Created invoice ${id}`, values.patientId)
        toast.success(`Invoice ${id} created`)
      }
      onDone()
    } catch (error) {
      toast.error(error.message ?? 'Could not save the invoice')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Patient" required className="sm:col-span-2" placeholder="Select a patient" options={patients.map((p) => ({ value: p.id, label: `${p.name} (MRN ${p.mrn})` }))} error={errors.patientId?.message} {...register('patientId', { onChange: onPatientChange })} />
        <Input label="Issue date" type="date" required error={errors.issueDate?.message} {...register('issueDate')} />
        <Input label="Due date" type="date" required error={errors.dueDate?.message} {...register('dueDate')} />
        <Select label="Payer" required className="sm:col-span-2" options={PAYERS.map((p) => ({ value: p, label: p }))} error={errors.payerName?.message} {...register('payerName')} />
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold text-subtle">Line items</legend>
        {fields.map((field, index) => (
          <div key={field.id} className="grid gap-3 rounded-2xl bg-shell p-3 sm:grid-cols-[2fr_0.7fr_1fr_auto]">
            <Input label="Description" required error={errors.items?.[index]?.description?.message} {...register(`items.${index}.description`)} />
            <Input label="Qty" type="number" min={1} required error={errors.items?.[index]?.quantity?.message} {...register(`items.${index}.quantity`)} />
            <Input label="Unit price" type="number" step="0.01" min={0} required error={errors.items?.[index]?.unitPrice?.message} {...register(`items.${index}.unitPrice`)} />
            <div className="flex items-end">
              <Button variant="ghost" size="sm" aria-label={`Remove line ${index + 1}`} disabled={fields.length === 1} onClick={() => remove(index)}>
                <Trash2 size={16} />
              </Button>
            </div>
          </div>
        ))}
        {(errors.items?.root?.message ?? errors.items?.message) && (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger-strong">
            {errors.items?.root?.message ?? errors.items?.message}
          </p>
        )}
        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" icon={Plus} onClick={() => append({ description: '', quantity: 1, unitPrice: 0 })}>
            Add line
          </Button>
          <p className="text-lg font-bold">Total {formatCurrency(total)}</p>
        </div>
      </fieldset>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {invoice ? 'Save invoice' : 'Create invoice'}
        </Button>
      </div>
    </form>
  )
}
