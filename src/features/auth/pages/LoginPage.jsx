import { ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { ROLES } from '@/constants/permissions'
import { useAuth } from '@/hooks/useAuth'
import { useSettings } from '@/hooks/useSettings'
import Logo from '@/components/layout/Logo'
import { allowedPath } from '@/routes/routeConfig'
import { isAppwrite } from '@/services/dataSource'
import PasswordLoginForm from '../components/PasswordLoginForm'
import PendingApproval from '../components/PendingApproval'
import SignUpForm from '../components/SignUpForm'
import { DEMO_USERS } from '../demoUsers'

export default function LoginPage() {
  const { isAuthenticated, login, can, pendingAccount } = useAuth()
  const { settings } = useSettings()
  const location = useLocation()
  const [mode, setMode] = useState('signin') // Appwrite mode: 'signin' | 'signup'
  const [pending, setPending] = useState(null) // user waiting for the demo two-step code
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  if (isAuthenticated) return <Navigate to={allowedPath(location.state?.from, can)} replace />

  const choose = (user) => {
    if (settings.twoStep) {
      setPending(user)
      setCode('')
      setError('')
    } else {
      login(user.id)
    }
  }

  const verify = (event) => {
    event.preventDefault()
    if (!/^\d{6}$/.test(code)) {
      setError('Enter any 6 digits (demo only).')
      return
    }
    login(pending.id)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-xl rounded-shell bg-shell p-6 shadow-shell sm:p-10">
        <Logo />
        {isAppwrite && pendingAccount ? (
          <PendingApproval />
        ) : (
          <>
            <h1 className="mt-4 mb-6 text-3xl text-center font-semibold tracking-tight sm:text-4xl">
              {isAppwrite && mode === 'signup' ? 'Create your account' : 'Sign in to Carevia'}
            </h1>
            {isAppwrite && (
              <div role="tablist" aria-label="Sign in or sign up" className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-surface p-1">
                {[
                  ['signin', 'Sign in'],
                  ['signup', 'Sign up'],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={mode === value}
                    onClick={() => setMode(value)}
                    className={`min-h-11 rounded-full text-[15px] font-bold transition-colors ${mode === value ? 'bg-accent text-white' : 'text-subtle hover:bg-shell'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <p role="note" className="mt-3 flex gap-2 rounded-2xl justify-center text-center bg-warning-soft p-3 text-sm text-warning-strong">
              <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                {isAppwrite
                  ? 'Portfolio demo with fictional data only. Never enter real patient information.'
                  : 'Frontend demo with fictional data. Choosing a user only switches the demo role; it provides no real security, and there are no passwords.'}
              </span>
            </p>
          </>
        )}

        {isAppwrite ? (
          pendingAccount ? null : mode === 'signup' ? <SignUpForm /> : <PasswordLoginForm />
        ) : pending ? (
          <form onSubmit={verify} className="mt-6 flex flex-col gap-4" noValidate>
            <p className="font-semibold">
              Two-step sign-in for {pending.name}
            </p>
            <Input
              label="6-digit code"
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              error={error}
              hint="Demo: any 6 digits are accepted. Turn this off in Settings."
            />
            <div className="flex gap-2">
              <Button type="submit">Verify and sign in</Button>
              <Button variant="secondary" onClick={() => setPending(null)}>
                Back
              </Button>
            </div>
          </form>
        ) : (
          <ul className="mt-6 flex flex-col gap-2">
            {DEMO_USERS.map((user) => (
              <li key={user.id}>
                <button
                  type="button"
                  onClick={() => choose(user)}
                  className="flex w-full items-center gap-4 rounded-2xl bg-surface p-4 text-left transition-shadow hover:shadow-md"
                >
                  <Avatar name={user.name} size="lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{user.name}</span>
                    <span className="block text-sm text-muted">{user.title}</span>
                  </span>
                  <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent-strong">{ROLES[user.role]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
