import { z } from 'zod'
import { today } from '@/utils/date'

const PHONE = /^[+()\d][\d\s().-]{6,19}$/

export const patientSchema = z.object({
  name: z.string().trim().min(2, 'Enter the full name').max(80, 'Keep the name under 80 characters'),
  gender: z.enum(['F', 'M', 'X'], { error: 'Select a gender' }),
  dob: z
    .string()
    .min(1, 'Enter the date of birth')
    .refine((value) => value <= today(), 'Date of birth cannot be in the future'),
  phone: z.string().trim().regex(PHONE, 'Enter a valid phone number'),
  email: z.union([z.literal(''), z.string().trim().email('Enter a valid email address')]),
  address: z.string().trim().min(5, 'Enter the address').max(160),
  bloodGroup: z.string().min(1, 'Select a blood group'),
  doctorId: z.string().min(1, 'Assign a primary clinician'),
  insurer: z.string().min(1, 'Select a payer'),
  alert: z.string().max(80, 'Keep the alert under 80 characters').optional(),
})

/** Next free MRN, zero-padded to six digits. */
export function nextMrn(patients) {
  const highest = patients.reduce((max, p) => Math.max(max, Number(p.mrn) || 0), 0)
  return String(highest + 1).padStart(6, '0')
}
