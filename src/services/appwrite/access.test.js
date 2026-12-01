import { describe, expect, it } from 'vitest'
import { ACCESS, ROLE_LABELS, labelToRole, permissionStrings } from './access'
import { TABLES } from './schema'

const allows = (table, action, role) => permissionStrings(table).includes(`${action}("label:${ROLE_LABELS[role]}")`)

describe('Appwrite table permissions (server-side rules)', () => {
  it('defines rules for every table', () => {
    expect(Object.keys(ACCESS).sort()).toEqual(Object.keys(TABLES).sort())
  })

  it('keeps clinical records away from billing staff and receptionists', () => {
    expect(allows('medicalRecords', 'read', 'doctor')).toBe(true)
    expect(allows('medicalRecords', 'read', 'billing')).toBe(false)
    expect(allows('medicalRecords', 'read', 'receptionist')).toBe(false)
    expect(allows('prescriptions', 'create', 'receptionist')).toBe(false)
  })

  it('keeps invoices to billing roles', () => {
    expect(allows('invoices', 'create', 'billing')).toBe(true)
    expect(allows('invoices', 'read', 'doctor')).toBe(false)
    expect(allows('invoices', 'read', 'receptionist')).toBe(false)
  })

  it('lets receptionists register patients but not archive or delete them', () => {
    expect(allows('patients', 'create', 'receptionist')).toBe(true)
    expect(allows('patients', 'delete', 'receptionist')).toBe(false)
  })

  it('limits reading the audit log to super admins, while every STAFF role (not strangers) can add to it', () => {
    expect(permissionStrings('auditEvents').filter((p) => p.startsWith('read'))).toEqual(['read("label:superAdmin")'])
    for (const role of Object.keys(ROLE_LABELS)) expect(allows('auditEvents', 'create', role)).toBe(true)
    expect(allows('accessRequests', 'update', 'administrator')).toBe(false)
  })

  it('never uses the "any signed-in user" rule, so a stranger who signs up gets nothing', () => {
    for (const table of Object.keys(ACCESS)) expect(permissionStrings(table).join(' ')).not.toContain('("users")')
  })

  it('never lets anyone edit or delete audit events, and settings are readable before sign-in', () => {
    const audit = permissionStrings('auditEvents').join(' ')
    expect(audit).not.toMatch(/update|delete/)
    expect(permissionStrings('settings')).toContain('read("any")')
  })

  it('never grants a permission to a role that is not defined', () => {
    for (const table of Object.keys(ACCESS)) {
      for (const permission of permissionStrings(table)) {
        const label = /label:(\w+)/.exec(permission)?.[1]
        if (label) expect(Object.values(ROLE_LABELS)).toContain(label)
      }
    }
  })
})

describe('role labels', () => {
  it('maps Appwrite labels to app roles', () => {
    expect(labelToRole(['doctor'])).toBe('doctor')
    expect(labelToRole(['superAdmin'])).toBe('super_admin')
    expect(labelToRole(['somethingElse'])).toBeNull()
    expect(labelToRole()).toBeNull()
  })

  it('uses alphanumeric labels (an Appwrite requirement)', () => {
    Object.values(ROLE_LABELS).forEach((label) => expect(label).toMatch(/^[a-zA-Z0-9]+$/))
  })
})
