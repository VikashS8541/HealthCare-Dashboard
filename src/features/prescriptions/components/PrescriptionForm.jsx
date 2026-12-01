import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { useFieldArray, useForm } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import { prescriptionSchema } from '@/features/medical-records/utils/recordSchemas'
import { isDoctor } from '@/features/staff/utils/staffUtils'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useToast } from '@/hooks/useToast'
import { today } from '@/utils/date'
import { uniqueId } from '@/utils/id'

const emptyItem = { medication: '', dosage: '', instructions: '' }

/** Create or edit a fictional prescription with one or more medication lines. */
export default function PrescriptionForm({ patient, prescription = null, onDone }) {
  const { user } = useAuth()
  const toast = useToast()
  const audit = useAudit()
  const { staffById } = useLookups()
  const create = entities.prescriptions.useCreate()
  const update = entities.prescriptions.useUpdate()

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: {
      date: prescription?.date ?? today(),
      doctorId: prescription?.doctorId ?? (isDoctor(staffById.get(user.staffId) ?? {}) ? user.staffId : patient.doctorId),
      status: prescription?.status ?? 'active',
      items: prescription?.items.map(({ medication, dosage, instructions }) => ({ medication, dosage, instructions })) ?? [{ ...emptyItem }],
      notes: prescription?.notes ?? '',
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })

  const doctors = [...staffById.values()].filter((s) => isDoctor(s) && s.status === 'active')

  const onSubmit = async (values) => {
    const items = values.items.map((item, i) => ({ id: prescription?.items[i]?.id ?? uniqueId('item'), ...item }))
    try {
      if (prescription) await update.mutateAsync({ id: prescription.id, changes: { ...values, items } })
      else await create.mutateAsync({ ...values, items, patientId: patient.id })
      await audit('edited', `${prescription ? 'Edited' : 'Created'} a prescription for ${patient.name}`, patient.id)
      toast.success(prescription ? 'Prescription updated' : 'Prescription created')
      onDone()
    } catch (error) {
      toast.error(error.message ?? 'Could not save the prescription')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Date" type="date" required error={errors.date?.message} {...register('date')} />
        <Select label="Doctor" required options={doctors.map((d) => ({ value: d.id, label: d.name }))} error={errors.doctorId?.message} {...register('doctorId')} />
        <Select label="Status" options={[{ value: 'active', label: 'Active' }, { value: 'completed', label: 'Completed' }]} {...register('status')} />
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold text-subtle">Medications (fictional)</legend>
        {fields.map((field, index) => (
          <div key={field.id} className="grid gap-3 rounded-2xl bg-shell p-3 sm:grid-cols-[1.2fr_0.8fr_auto]">
            <Input label="Medication" required error={errors.items?.[index]?.medication?.message} {...register(`items.${index}.medication`)} />
            <Input label="Dosage" required error={errors.items?.[index]?.dosage?.message} {...register(`items.${index}.dosage`)} />
            <div className="flex items-end">
              <Button variant="ghost" size="sm" aria-label={`Remove medication ${index + 1}`} disabled={fields.length === 1} onClick={() => remove(index)}>
                <Trash2 size={16} />
              </Button>
            </div>
            <Input label="Instructions" required className="sm:col-span-3" error={errors.items?.[index]?.instructions?.message} {...register(`items.${index}.instructions`)} />
          </div>
        ))}
        {(errors.items?.root?.message ?? errors.items?.message) && (
          <p role="alert" className="text-sm font-medium text-danger">{errors.items?.root?.message ?? errors.items?.message}</p>
        )}
        <div>
          <Button variant="outline" size="sm" icon={Plus} onClick={() => append({ ...emptyItem })}>
            Add medication
          </Button>
        </div>
      </fieldset>

      <Textarea label="Notes" error={errors.notes?.message} {...register('notes')} />
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {prescription ? 'Save prescription' : 'Create prescription'}
        </Button>
      </div>
    </form>
  )
}
