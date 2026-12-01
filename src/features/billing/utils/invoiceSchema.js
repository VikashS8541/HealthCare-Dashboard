import { z } from 'zod'
import { today } from '@/utils/date'

export const PAYERS = ['Self-pay', 'Bluefield Insurance', 'Harbor Mutual', 'Public scheme']

export const payerTypeOf = (payerName) => (payerName === 'Self-pay' ? 'self_pay' : payerName === 'Public scheme' ? 'public' : 'insurance')

const itemSchema = z.object({
  description: z.string().trim().min(2, 'Describe the service').max(120),
  quantity: z.coerce.number({ error: 'Enter a quantity' }).int('Whole numbers only').min(1, 'At least 1').max(99),
  unitPrice: z.coerce.number({ error: 'Enter a price' }).min(0, 'Cannot be negative').max(100000, 'Too large'),
})

/** `alreadyPaid` stops an edit from lowering the total below what was paid. */
export const buildInvoiceSchema = (alreadyPaid = 0) =>
  z
    .object({
      patientId: z.string().min(1, 'Select a patient'),
      issueDate: z.string().min(1, 'Enter the issue date'),
      dueDate: z.string().min(1, 'Enter the due date'),
      payerName: z.enum(PAYERS, { error: 'Select a payer' }),
      items: z.array(itemSchema).min(1, 'Add at least one line item'),
    })
    .superRefine((value, ctx) => {
      if (value.issueDate > today()) {
        ctx.addIssue({ code: 'custom', path: ['issueDate'], message: 'The issue date cannot be in the future' })
      }
      if (value.dueDate && value.issueDate && value.dueDate < value.issueDate) {
        ctx.addIssue({ code: 'custom', path: ['dueDate'], message: 'The due date cannot be before the issue date' })
      }
      const total = value.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unitPrice), 0)
      if (total + 0.001 < alreadyPaid) {
        ctx.addIssue({ code: 'custom', path: ['items'], message: `The total cannot be lower than the ${alreadyPaid.toFixed(2)} already paid` })
      }
    })

export const buildPaymentSchema = (balance) =>
  z.object({
    amount: z.coerce
      .number({ error: 'Enter an amount' })
      .positive('Enter an amount above zero')
      .refine((v) => v <= balance + 0.001, `The amount cannot exceed the balance of ${balance.toFixed(2)}`),
    method: z.enum(['card', 'cash', 'bank_transfer', 'insurance'], { error: 'Select a payment method' }),
    date: z
      .string()
      .min(1, 'Enter the payment date')
      .refine((v) => v <= today(), 'The payment date cannot be in the future'),
  })
