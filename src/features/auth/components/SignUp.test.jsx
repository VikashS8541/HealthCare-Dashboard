import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PendingApproval from './PendingApproval'
import SignUpForm from './SignUpForm'

const auth = { register: vi.fn(), checkApproval: vi.fn(), logout: vi.fn(), pendingAccount: { name: 'Asha Rao', email: 'asha@example.com' } }
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth }))

beforeEach(() => {
  vi.clearAllMocks()
})

async function fillForm(user, overrides = {}) {
  const values = { name: 'Asha Rao', email: 'asha@example.com', password: 'Carevia2026', confirm: 'Carevia2026', ...overrides }
  await user.type(screen.getByLabelText(/full name/i), values.name)
  await user.type(screen.getByLabelText(/^email/i), values.email)
  await user.type(screen.getByLabelText(/^password/i), values.password)
  await user.type(screen.getByLabelText(/confirm password/i), values.confirm)
  await user.click(screen.getByRole('button', { name: /create account/i }))
}

describe('SignUpForm', () => {
  it('has no role field and sends only name, email and password', async () => {
    auth.register.mockResolvedValue()
    const user = userEvent.setup()
    render(<SignUpForm />)
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument()
    await fillForm(user)
    await waitFor(() => expect(auth.register).toHaveBeenCalledWith({ name: 'Asha Rao', email: 'asha@example.com', password: 'Carevia2026' }))
  })

  it('blocks mismatched passwords before calling the server', async () => {
    const user = userEvent.setup()
    render(<SignUpForm />)
    await fillForm(user, { confirm: 'Different1' })
    expect(await screen.findByText('The passwords do not match')).toBeInTheDocument()
    expect(auth.register).not.toHaveBeenCalled()
  })

  it('shows a friendly message when the email already exists', async () => {
    auth.register.mockRejectedValue(Object.assign(new Error('Document already exists'), { code: 409 }))
    const user = userEvent.setup()
    render(<SignUpForm />)
    await fillForm(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists')
  })
})

describe('PendingApproval', () => {
  it('tells the person who is waiting and keeps them waiting until approved', async () => {
    auth.checkApproval.mockResolvedValue(false)
    const user = userEvent.setup()
    render(<PendingApproval />)
    expect(screen.getByText(/waiting for approval/i)).toBeInTheDocument()
    expect(screen.getByText('asha@example.com')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /check again/i }))
    expect(await screen.findByText(/not approved yet/i)).toBeInTheDocument()
  })

  it('lets the person sign out', async () => {
    const user = userEvent.setup()
    render(<PendingApproval />)
    await user.click(screen.getByRole('button', { name: /sign out/i }))
    expect(auth.logout).toHaveBeenCalled()
  })
})
