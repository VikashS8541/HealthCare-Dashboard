import { describe, expect, it } from 'vitest'
import { PERMISSIONS as P, can, permissionsForLevels } from './permissions'

describe('role permissions', () => {
  it('lets the super admin do everything', () => {
    Object.values(P).forEach((permission) => expect(can('super_admin', permission)).toBe(true))
  })

  it('keeps administrators out of access management', () => {
    expect(can('administrator', P.STAFF_WRITE)).toBe(true)
    expect(can('administrator', P.ACCESS_MANAGE)).toBe(false)
  })

  it('limits the receptionist to patients and appointments', () => {
    expect(can('receptionist', P.PATIENTS_WRITE)).toBe(true)
    expect(can('receptionist', P.RECORDS_VIEW)).toBe(false)
    expect(can('receptionist', P.BILLING_VIEW)).toBe(false)
  })

  it('limits billing staff to billing', () => {
    expect(can('billing', P.BILLING_WRITE)).toBe(true)
    expect(can('billing', P.PATIENTS_VIEW)).toBe(false)
  })

  it('lets doctors read and write clinical records but not billing', () => {
    expect(can('doctor', P.RECORDS_WRITE)).toBe(true)
    expect(can('doctor', P.PRESCRIPTIONS_WRITE)).toBe(true)
    expect(can('doctor', P.BILLING_VIEW)).toBe(false)
  })

  it('derives permissions for a custom role from its levels', () => {
    const none = permissionsForLevels({ clinical: 'No access', appointments: 'No access', billing: 'No access', staffData: 'No access' })
    expect(none).toEqual([P.DASHBOARD_VIEW])

    const clerk = permissionsForLevels({ clinical: 'Demographics', appointments: 'Full', billing: 'View only', staffData: 'No access' })
    expect(clerk).toEqual(expect.arrayContaining([P.PATIENTS_VIEW, P.APPOINTMENTS_WRITE, P.BILLING_VIEW]))
    expect(clerk).not.toContain(P.RECORDS_VIEW)
    expect(clerk).not.toContain(P.BILLING_WRITE)

    const clinician = permissionsForLevels({ clinical: 'Own patients', appointments: 'View only', billing: 'No access', staffData: 'Full' })
    expect(clinician).toEqual(expect.arrayContaining([P.RECORDS_WRITE, P.PRESCRIPTIONS_WRITE, P.STAFF_WRITE]))
    expect(clinician).not.toContain(P.APPOINTMENTS_WRITE)
  })

  it('denies unknown roles', () => {
    expect(can('nobody', P.DASHBOARD_VIEW)).toBe(false)
  })
})
