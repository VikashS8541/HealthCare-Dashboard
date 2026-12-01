import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { useAudit } from '@/hooks/useAudit'
import * as entities from '@/hooks/useEntities'
import { useToast } from '@/hooks/useToast'

const CLINICAL_LEVELS = ['No access', 'Demographics', 'Results only', 'Assigned ward', 'Own patients']
const APPOINTMENT_LEVELS = ['No access', 'View only', 'Full']
const BILLING_LEVELS = ['No access', 'View only', 'Payments', 'Full']
const STAFF_DATA_LEVELS = ['No access', 'View only', 'Full']

const toOptions = (levels) => levels.map((l) => ({ value: l, label: l }))

/** Creates a custom role row for the permissions matrix. Demo only: it does not change what the app enforces. */
export default function RoleForm({ roles, onDone }) {
  const toast = useToast()
  const audit = useAudit()
  const create = entities.roles.useCreate()

  const schema = z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Enter a role name')
      .max(40)
      .refine((v) => !roles.some((r) => r.name.toLowerCase() === v.toLowerCase()), 'A role with this name already exists'),
    clinical: z.string(),
    appointments: z.string(),
    billing: z.string(),
    staffData: z.string(),
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', clinical: 'No access', appointments: 'View only', billing: 'No access', staffData: 'No access' },
  })

  const onSubmit = async (values) => {
    await create.mutateAsync({ ...values, staffRole: null, custom: true })
    await audit('edited', `Created the custom role ${values.name}`)
    toast.success(`Role ${values.name} created`)
    onDone()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <Input label="Role name" required error={errors.name?.message} {...register('name')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Clinical notes" options={toOptions(CLINICAL_LEVELS)} {...register('clinical')} />
        <Select label="Appointments" options={toOptions(APPOINTMENT_LEVELS)} {...register('appointments')} />
        <Select label="Billing" options={toOptions(BILLING_LEVELS)} {...register('billing')} />
        <Select label="Staff data" options={toOptions(STAFF_DATA_LEVELS)} {...register('staffData')} />
      </div>
      <p className="text-sm text-muted">Use "Preview" on the role to see the app with these permissions.</p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          Create role
        </Button>
      </div>
    </form>
  )
}
