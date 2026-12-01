import { z } from 'zod'
import { today } from '@/utils/date'

export const medicalRecordSchema = z.object({
  date: z
    .string()
    .min(1, 'Enter the visit date')
    .refine((value) => value <= today(), 'Visit date cannot be in the future'),
  doctorId: z.string().min(1, 'Assign a doctor'),
  diagnosis: z.string().trim().min(3, 'Enter the diagnosis').max(160, 'Keep it under 160 characters'),
  notes: z.string().trim().min(5, 'Add a short clinical note').max(1000, 'Keep notes under 1000 characters'),
})

export const prescriptionSchema = z.object({
  date: z.string().min(1, 'Enter the prescription date'),
  doctorId: z.string().min(1, 'Assign a doctor'),
  status: z.enum(['active', 'completed']),
  items: z
    .array(
      z.object({
        medication: z.string().trim().min(2, 'Enter the medication').max(80),
        dosage: z.string().trim().min(1, 'Enter the dosage').max(40),
        instructions: z.string().trim().min(3, 'Add instructions').max(200),
      }),
    )
    .min(1, 'Add at least one medication'),
  notes: z.string().max(300).optional(),
})
