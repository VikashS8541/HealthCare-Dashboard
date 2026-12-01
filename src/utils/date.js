import { addDays, differenceInCalendarDays, differenceInYears, format, parseISO, startOfWeek } from 'date-fns'
import { DEMO_TODAY } from '@/constants/demo'

// All dates in the app are ISO strings (yyyy-MM-dd), which also sort correctly as text.

export const today = () => DEMO_TODAY

const toIso = (date) => format(date, 'yyyy-MM-dd')

export const formatDate = (iso, pattern = 'd MMM yyyy') => (iso ? format(parseISO(iso), pattern) : '-')

export const addDaysIso = (iso, days) => toIso(addDays(parseISO(iso), days))

/** Whole days from `b` to `a` (positive when `a` is later). */
export const daysBetween = (a, b) => differenceInCalendarDays(parseISO(a), parseISO(b))

export const ageFromDob = (dob, on = DEMO_TODAY) => differenceInYears(parseISO(on), parseISO(dob))

/** Monday to Sunday dates of the week containing `iso`. */
export const weekDates = (iso) => {
  const start = startOfWeek(parseISO(iso), { weekStartsOn: 1 })
  return Array.from({ length: 7 }, (_, i) => toIso(addDays(start, i)))
}

/** `count` consecutive dates ending on `endIso`. */
export const lastDates = (endIso, count) => Array.from({ length: count }, (_, i) => addDaysIso(endIso, i - count + 1))

export const weekdayNumber = (iso) => parseISO(iso).getDay() // 0 = Sunday

export const monthKey = (iso) => iso.slice(0, 7)

export const isInRange = (iso, from, to) => (!from || iso >= from) && (!to || iso <= to)
