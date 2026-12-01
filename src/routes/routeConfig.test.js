import { describe, expect, it } from 'vitest'
import { can } from '@/constants/permissions'
import { allowedPath } from './routeConfig'

const canAs = (role) => (permission) => can(role, permission)

describe('allowedPath (where to land after sign-in)', () => {
  it('keeps a remembered page the user may open', () => {
    expect(allowedPath('/patients/p-001', canAs('receptionist'))).toBe('/patients/p-001')
    expect(allowedPath('/billing', canAs('billing'))).toBe('/billing')
  })

  it("falls back to the dashboard for a page the user may not open (the previous user's page)", () => {
    expect(allowedPath('/doctors/s-ellis', canAs('billing'))).toBe('/')
    expect(allowedPath('/patients', canAs('billing'))).toBe('/')
    expect(allowedPath('/access', canAs('administrator'))).toBe('/')
  })

  it('falls back to the dashboard when there is nothing remembered or the path is unknown', () => {
    expect(allowedPath(undefined, canAs('doctor'))).toBe('/')
    expect(allowedPath('/does-not-exist', canAs('super_admin'))).toBe('/')
  })
})
