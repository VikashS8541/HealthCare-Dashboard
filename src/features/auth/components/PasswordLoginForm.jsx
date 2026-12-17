import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { friendlyAuthError } from '@/services/appwrite/appwriteAuth'
import { signInSchema } from '../authSchemas'

// Public demo login so visitors can look around. Give this account the "administrator" label in Appwrite.
const DEMO_ACCOUNT = { email: 'demo@gmail.com', password: 'Demo123@' }

/** Real sign-in (Appwrite mode). The password is sent to Appwrite and never stored by the app. */
export default function PasswordLoginForm() {
  const { loginWithPassword } = useAuth()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(signInSchema), defaultValues: { email: '', password: '' } })

  const fillDemo = () => {
    setValue('email', DEMO_ACCOUNT.email)
    setValue('password', DEMO_ACCOUNT.password)
  }

  const onSubmit =async ({ email, password }) => {
    setServerError('')
    try {
      await loginWithPassword(email, password)
    } catch (error) {
      setServerError(friendlyAuthError(error, 'Could not sign in.'))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 flex flex-col gap-4">
      <Input label="Email" type="email" autoComplete="username" required error={errors.email?.message} {...register('email')} />
      <Input label="Password" type="password" autoComplete="current-password" required error={errors.password?.message} {...register('password')} />
      {serverError && (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger-strong">
          {serverError}
        </p>
      )}
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? 'Signing in…' : 'Sign in'}
      </Button>
      <div className="mt-2 rounded-2xl border border-dashed border-accent/40 bg-accent-soft/40 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-ink">Try the demo</p>
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent-strong">Administrator</span>
        </div>
        <dl className="mt-3 divide-y divide-line rounded-xl bg-surface text-sm">
          <div className="flex items-center justify-between gap-4 px-4 py-2.5">
            <dt className="text-muted">Email</dt>
            <dd className="font-semibold text-ink">{DEMO_ACCOUNT.email}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-2.5">
            <dt className="text-muted">Password</dt>
            <dd className="font-mono font-semibold text-ink">{DEMO_ACCOUNT.password}</dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={fillDemo}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-accent bg-surface text-[15px] font-bold text-accent-strong transition-colors hover:bg-accent hover:text-white"
        >
          <KeyRound size={18} aria-hidden="true" />
          Use demo credentials
        </button>
      </div>
    </form>
  )
}
