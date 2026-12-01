import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { friendlyAuthError } from '@/services/appwrite/appwriteAuth'
import { signUpSchema } from '../authSchemas'

/**
 * Self sign-up (Appwrite mode). There is NO role field on purpose: a new account has no access
 * until a Super Admin approves it and assigns a role.
 */
export default function SignUpForm() {
  const { register: registerAccount } = useAuth()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  })

  const onSubmit = async ({ name, email, password }) => {
    setServerError('')
    try {
      await registerAccount({ name, email, password })
    } catch (error) {
      setServerError(friendlyAuthError(error, 'Could not create the account.'))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 flex flex-col gap-4">
      <Input label="Full name" autoComplete="name" required error={errors.name?.message} {...register('name')} />
      <Input label="Email" type="email" autoComplete="email" required error={errors.email?.message} {...register('email')} />
      <Input
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 8 characters, with a letter and a number."
        error={errors.password?.message}
        {...register('password')}
      />
      <Input label="Confirm password" type="password" autoComplete="new-password" required error={errors.confirmPassword?.message} {...register('confirmPassword')} />
      {serverError && (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger-strong">
          {serverError}
        </p>
      )}
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? 'Creating account…' : 'Create account'}
      </Button>
      <p className="text-center text-xs text-muted">A Super Admin must approve your account and assign a role before you can use Carevia.</p>
    </form>
  )
}
