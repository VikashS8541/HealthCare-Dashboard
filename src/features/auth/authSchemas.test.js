import { describe, expect, it } from 'vitest'
import { signUpSchema } from './authSchemas'

const valid = { name: 'Asha Rao', email: 'asha@example.com', password: 'Carevia2026', confirmPassword: 'Carevia2026' }
const issues = (input) => signUpSchema.safeParse(input).error?.issues.map((i) => `${i.path.join('.')}: ${i.message}`) ?? []

describe('signUpSchema', () => {
  it('accepts a complete, matching form', () => {
    expect(signUpSchema.safeParse(valid).success).toBe(true)
  })

  it('requires a name, a valid email and a real password', () => {
    expect(issues({ ...valid, name: ' ' })).toContain('name: Enter your full name')
    expect(issues({ ...valid, email: 'nope' })).toContain('email: Enter a valid email address')
    expect(issues({ ...valid, password: 'short1', confirmPassword: 'short1' })).toContain('password: Use at least 8 characters')
    expect(issues({ ...valid, password: 'onlyletters', confirmPassword: 'onlyletters' })).toContain('password: Include at least one number')
    expect(issues({ ...valid, password: '12345678', confirmPassword: '12345678' })).toContain('password: Include at least one letter')
  })

  it('reports a mismatch on the confirm field', () => {
    expect(issues({ ...valid, confirmPassword: 'Different1' })).toEqual(['confirmPassword: The passwords do not match'])
  })
})
