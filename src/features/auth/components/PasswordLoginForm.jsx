import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { friendlyAuthError } from '@/services/appwrite/appwriteAuth'
import { signInSchema } from '../authSchemas'

/** Real sign-in (Appwrite mode). The password is sent to Appwrite and never stored by the app. */
export default function PasswordLoginForm() {
  const { loginWithPassword } = useAuth()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(signInSchema), defaultValues: { email: '', password: '' } })

  const onSubmit = async ({ email, password }) => {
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
    </form>
  )
}
