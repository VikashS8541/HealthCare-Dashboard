import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuth } from '@/hooks/useAuth'
import AuthProvider from './AuthProvider'

function Buttons() {
  const { login, logout, user } = useAuth()
  return (
    <>
      <button onClick={() => login('u-kapoor')}>sign in</button>
      <button onClick={logout}>sign out</button>
      <p>{user ? user.name : 'nobody'}</p>
    </>
  )
}

function setup() {
  const queryClient = new QueryClient()
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Buttons />
      </AuthProvider>
    </QueryClientProvider>,
  )
  return queryClient
}

beforeEach(() => window.sessionStorage.clear())

describe('cached data never leaks between users', () => {
  it('clears the cache when someone signs in', async () => {
    const queryClient = setup()
    queryClient.setQueryData(['invoices'], [{ id: 'left-over-from-earlier' }])
    await userEvent.click(screen.getByRole('button', { name: 'sign in' }))
    expect(queryClient.getQueryData(['invoices'])).toBeUndefined()
  })

  it('clears the cache when the user signs out', async () => {
    const queryClient = setup()
    await userEvent.click(screen.getByRole('button', { name: 'sign in' }))
    expect(screen.getByText('Rhea Kapoor')).toBeInTheDocument()

    queryClient.setQueryData(['patients'], [{ id: 'p-001' }])
    await userEvent.click(screen.getByRole('button', { name: 'sign out' }))
    await waitFor(() => expect(queryClient.getQueryData(['patients'])).toBeUndefined())
    expect(screen.getByText('nobody')).toBeInTheDocument()
    expect(window.sessionStorage.getItem('carevia.session')).toBeNull()
  })
})
