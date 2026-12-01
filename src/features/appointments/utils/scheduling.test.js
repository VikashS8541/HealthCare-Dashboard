import { describe, expect, it } from 'vitest'
import { findConflict, isWithinShift, openSlots, scopeAppointments } from './scheduling'

const base = { id: 'a1', date: '2026-12-01', doctorId: 'd1', patientId: 'p1', time: '09:00', duration: 30, status: 'confirmed' }
const doctor = { id: 'd1', status: 'active', onLeave: false, shiftDays: [1, 2, 3, 4, 5], shiftStart: '09:00', shiftEnd: '11:00' }

describe('findConflict', () => {
  it('blocks an overlapping visit for the same clinician', () => {
    const result = findConflict([base], { id: null, date: '2026-12-01', doctorId: 'd1', patientId: 'p2', time: '09:15', duration: 30 })
    expect(result).toMatchObject({ reason: 'clinician', appointment: { id: 'a1' } })
  })

  it('allows back-to-back visits', () => {
    expect(findConflict([base], { id: null, date: '2026-12-01', doctorId: 'd1', patientId: 'p2', time: '09:30', duration: 30 })).toBeNull()
  })

  it('allows the same time with a different clinician and patient', () => {
    expect(findConflict([base], { id: null, date: '2026-12-01', doctorId: 'd2', patientId: 'p2', time: '09:00', duration: 30 })).toBeNull()
  })

  it('blocks the same patient being double-booked with another clinician', () => {
    const result = findConflict([base], { id: null, date: '2026-12-01', doctorId: 'd2', patientId: 'p1', time: '09:00', duration: 30 })
    expect(result?.reason).toBe('patient')
  })

  it('ignores cancelled visits and other days', () => {
    expect(findConflict([{ ...base, status: 'cancelled' }], { id: null, date: '2026-12-01', doctorId: 'd1', patientId: 'p2', time: '09:00', duration: 30 })).toBeNull()
    expect(findConflict([base], { id: null, date: '2026-12-02', doctorId: 'd1', patientId: 'p2', time: '09:00', duration: 30 })).toBeNull()
  })

  it('does not conflict with itself when rescheduling', () => {
    expect(findConflict([base], { ...base, time: '09:15' })).toBeNull()
  })
})

describe('isWithinShift', () => {
  it('accepts visits inside working hours on working days', () => {
    expect(isWithinShift(doctor, '2026-12-01', '09:30', 30)).toBe(true) // Tuesday
  })
  it('rejects visits running past the end of the shift', () => {
    expect(isWithinShift(doctor, '2026-12-01', '10:45', 30)).toBe(false)
  })
  it('rejects non-working days', () => {
    expect(isWithinShift(doctor, '2026-12-05', '09:30', 30)).toBe(false) // Saturday
  })
})

describe('openSlots', () => {
  it('lists free half-hours, skipping booked ones', () => {
    expect(openSlots([base], doctor, '2026-12-01')).toEqual(['09:30', '10:00', '10:30'])
  })
  it('returns nothing for a clinician on leave', () => {
    expect(openSlots([], { ...doctor, onLeave: true }, '2026-12-01')).toEqual([])
  })
})

describe('scopeAppointments', () => {
  const list = [base, { ...base, id: 'a2', doctorId: 'd2' }]
  it('limits doctors to their own visits', () => {
    expect(scopeAppointments(list, { role: 'doctor', staffId: 'd1' })).toHaveLength(1)
  })
  it('leaves other roles unrestricted', () => {
    expect(scopeAppointments(list, { role: 'receptionist', staffId: 'r1' })).toHaveLength(2)
  })
})
