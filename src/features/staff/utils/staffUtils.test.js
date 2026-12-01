import { describe, expect, it } from 'vitest'
import { formatShiftDays, isOnShift, licenceStatus } from './staffUtils'

const day = { status: 'active', onLeave: false, shiftDays: [1, 2, 3, 4, 5], shiftStart: '08:00', shiftEnd: '16:00' }
const night = { status: 'active', onLeave: false, shiftDays: [0, 1, 2, 3, 4, 5, 6], shiftStart: '20:00', shiftEnd: '08:00' }

describe('isOnShift', () => {
  it('is true inside a day shift on a working day (Monday 2026-11-30)', () => {
    expect(isOnShift(day, '2026-11-30', '10:26')).toBe(true)
  })
  it('is false outside hours, on weekends, on leave or inactive', () => {
    expect(isOnShift(day, '2026-11-30', '17:00')).toBe(false)
    expect(isOnShift(day, '2026-11-29', '10:00')).toBe(false)
    expect(isOnShift({ ...day, onLeave: true }, '2026-11-30', '10:00')).toBe(false)
    expect(isOnShift({ ...day, status: 'inactive' }, '2026-11-30', '10:00')).toBe(false)
  })
  it('handles overnight shifts', () => {
    expect(isOnShift(night, '2026-11-30', '22:00')).toBe(true)
    expect(isOnShift(night, '2026-11-30', '03:00')).toBe(true)
    expect(isOnShift(night, '2026-11-30', '12:00')).toBe(false)
  })
})

describe('formatShiftDays', () => {
  it('summarises ranges, lists and daily', () => {
    expect(formatShiftDays([1, 2, 3, 4])).toBe('Mon to Thu')
    expect(formatShiftDays([1, 3, 5])).toBe('Mon, Wed, Fri')
    expect(formatShiftDays([0, 1, 2, 3, 4, 5, 6])).toBe('Daily')
  })
})

describe('licenceStatus', () => {
  const on = '2026-11-30'
  it('flags licences expiring within 60 days', () => {
    expect(licenceStatus({ licenceExpiry: '2026-12-21' }, on)).toMatchObject({ tone: 'danger', expiring: true })
  })
  it('warns for renewals within 120 days and is calm otherwise', () => {
    expect(licenceStatus({ licenceExpiry: '2027-02-28' }, on)).toMatchObject({ tone: 'warning', expiring: false })
    expect(licenceStatus({ licenceExpiry: '2028-08-31' }, on)).toMatchObject({ tone: 'success' })
  })
  it('handles staff with no licence', () => {
    expect(licenceStatus({ licenceExpiry: null }, on).label).toBe('Not required')
  })
})
