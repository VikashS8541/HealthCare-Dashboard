import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { STAFF_ROLES } from '@/constants/status'
import { useAudit } from '@/hooks/useAudit'
import * as entities from '@/hooks/useEntities'
import { useToast } from '@/hooks/useToast'
import { staffSchema } from '../utils/staffSchema'

const DAYS = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
]

/** Add or edit an employee. Pass `fixedRole` (e.g. "Physician") to lock the role. */
export default function StaffForm({ member = null, fixedRole, departments, onDone }) {
  const toast = useToast()
  const audit = useAudit()
  const create = entities.staff.useCreate()
  const update = entities.staff.useUpdate()

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      name: member?.name ?? '',
      title: member?.title ?? '',
      role: member?.role ?? fixedRole ?? '',
      departmentId: member?.departmentId ?? '',
      email: member?.email ?? '',
      phone: member?.phone ?? '',
      shiftDays: member?.shiftDays ?? [1, 2, 3, 4, 5],
      shiftStart: member?.shiftStart ?? '09:00',
      shiftEnd: member?.shiftEnd ?? '17:00',
      licenceExpiry: member?.licenceExpiry ?? '',
    },
  })

  const role = useWatch({ control, name: 'role' })

  const onSubmit = async (values) => {
    const data = { ...values, licenceExpiry: values.licenceExpiry || null }
    try {
      if (member) {
        await update.mutateAsync({ id: member.id, changes: data })
        await audit('edited', `Updated staff record for ${values.name}`)
        toast.success('Staff member updated')
      } else {
        await create.mutateAsync({ ...data, status: 'active', onLeave: false })
        await audit('edited', `Added ${values.name} to staff`)
        toast.success(`${values.name} added`)
      }
      onDone()
    } catch (error) {
      toast.error(error.message ?? 'Could not save the staff member')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
      <Input label="Full name" required error={errors.name?.message} {...register('name')} />
      <Input label="Job title" required error={errors.title?.message} {...register('title')} />
      {fixedRole ? (
        // Locked role: the value still comes from defaultValues on submit.
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-subtle">Role</span>
          <span className="flex h-12 items-center rounded-2xl bg-shell px-4 text-[15px]">{fixedRole}</span>
        </div>
      ) : (
        <Select label="Role" required placeholder="Select a role" options={STAFF_ROLES.map((r) => ({ value: r, label: r }))} error={errors.role?.message} {...register('role')} />
      )}
      <Select label="Department" required placeholder="Select a department" options={departments.map((d) => ({ value: d.id, label: d.name }))} error={errors.departmentId?.message} {...register('departmentId')} />
      <Input label="Email" type="email" required error={errors.email?.message} {...register('email')} />
      <Input label="Phone" type="tel" required error={errors.phone?.message} {...register('phone')} />

      <Controller
        control={control}
        name="shiftDays"
        render={({ field }) => (
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm font-semibold text-subtle">Working days</legend>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => {
                const on = field.value.includes(day.value)
                return (
                  <button
                    key={day.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => field.onChange(on ? field.value.filter((d) => d !== day.value) : [...field.value, day.value])}
                    className={`rounded-full px-4 py-2 text-sm font-bold ${on ? 'bg-ink text-surface' : 'bg-shell text-ink hover:bg-line'}`}
                  >
                    {day.label}
                  </button>
                )
              })}
            </div>
            {(errors.shiftDays?.root?.message ?? errors.shiftDays?.message) && (
              <p role="alert" className="mt-1.5 text-sm font-medium text-danger">{errors.shiftDays?.root?.message ?? errors.shiftDays?.message}</p>
            )}
          </fieldset>
        )}
      />
      <Input label="Shift starts" type="time" required error={errors.shiftStart?.message} {...register('shiftStart')} />
      <Input label="Shift ends" type="time" required error={errors.shiftEnd?.message} hint="An end time earlier than the start means an overnight shift." {...register('shiftEnd')} />
      <Input
        label="Licence expiry"
        type="date"
        className="sm:col-span-2"
        required={role === 'Physician'}
        error={errors.licenceExpiry?.message}
        hint={role === 'Physician' ? 'Required for physicians.' : 'Leave empty if no licence is required.'}
        {...register('licenceExpiry')}
      />

      <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {member ? 'Save changes' : 'Add staff member'}
        </Button>
      </div>
    </form>
  )
}
