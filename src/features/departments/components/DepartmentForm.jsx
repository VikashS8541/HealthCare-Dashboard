import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import { departmentSchema } from '@/features/staff/utils/staffSchema'
import { useAudit } from '@/hooks/useAudit'
import * as entities from '@/hooks/useEntities'
import { useToast } from '@/hooks/useToast'

const SITES = ['Main Street', 'Northfield Annex']

export default function DepartmentForm({ department = null, staff, departments, onDone }) {
  const toast = useToast()
  const audit = useAudit()
  const create = entities.departments.useCreate()
  const update = entities.departments.useUpdate()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      name: department?.name ?? '',
      headId: department?.headId ?? '',
      site: department?.site ?? SITES[0],
      description: department?.description ?? '',
    },
  })

  const onSubmit = async (values) => {
    const duplicate = departments.some((d) => d.id !== department?.id && d.name.toLowerCase() === values.name.trim().toLowerCase())
    if (duplicate) {
      setError('name', { message: 'A department with this name already exists' })
      return
    }
    try {
      if (department) await update.mutateAsync({ id: department.id, changes: values })
      else await create.mutateAsync({ ...values, id: `d-${values.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}` })
      await audit('edited', `${department ? 'Updated' : 'Added'} the ${values.name} department`)
      toast.success(department ? 'Department updated' : 'Department added')
      onDone()
    } catch (error) {
      toast.error(error.message ?? 'Could not save the department')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <Input label="Department name" required error={errors.name?.message} {...register('name')} />
      <Select label="Head of department" required placeholder="Select a person" options={staff.filter((s) => s.status === 'active').map((s) => ({ value: s.id, label: s.name }))} error={errors.headId?.message} {...register('headId')} />
      <Select label="Site" required options={SITES.map((s) => ({ value: s, label: s }))} error={errors.site?.message} {...register('site')} />
      <Textarea label="Description" required error={errors.description?.message} {...register('description')} />
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {department ? 'Save changes' : 'Add department'}
        </Button>
      </div>
    </form>
  )
}
