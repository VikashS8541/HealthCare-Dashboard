import { z } from 'zod'
import { STAFF_ROLES } from '@/constants/status'

const TIME = /^\d{2}:\d{2}$/
const PHONE = /^[+()\d][\d\s().-]{6,19}$/

export const staffSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter the full name').max(80),
    title: z.string().trim().min(2, 'Enter the job title').max(80),
    role: z.enum(STAFF_ROLES, { error: 'Select a role' }),
    departmentId: z.string().min(1, 'Assign a department'),
    email: z.string().trim().email('Enter a valid email address'),
    phone: z.string().trim().regex(PHONE, 'Enter a valid phone number'),
    shiftDays: z.array(z.number().int().min(0).max(6)).min(1, 'Choose at least one working day'),
    shiftStart: z.string().regex(TIME, 'Enter a start time'),
    shiftEnd: z.string().regex(TIME, 'Enter an end time'),
    licenceExpiry: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.shiftStart === value.shiftEnd) {
      ctx.addIssue({ code: 'custom', path: ['shiftEnd'], message: 'End time must differ from the start time' })
    }
    if (value.role === 'Physician' && !value.licenceExpiry) {
      ctx.addIssue({ code: 'custom', path: ['licenceExpiry'], message: 'A licence expiry date is required for physicians' })
    }
  })

export const departmentSchema = z.object({
  name: z.string().trim().min(2, 'Enter the department name').max(60),
  headId: z.string().min(1, 'Choose a head of department'),
  site: z.string().min(1, 'Choose a site'),
  description: z.string().trim().min(5, 'Add a short description').max(200),
})
