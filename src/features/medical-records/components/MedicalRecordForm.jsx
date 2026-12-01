import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import { isDoctor } from '@/features/staff/utils/staffUtils'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useToast } from '@/hooks/useToast'
import { today } from '@/utils/date'
import { medicalRecordSchema } from '../utils/recordSchemas'

/** Add or edit a fictional visit note for one patient. */
export default function MedicalRecordForm({ patient, record = null, onDone }) {
  const { user } = useAuth()
  const toast = useToast()
  const audit = useAudit()
  const { staffById } = useLookups()
  const create = entities.medicalRecords.useCreate()
  const update = entities.medicalRecords.useUpdate()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(medicalRecordSchema),
    defaultValues: {
      date: record?.date ?? today(),
      doctorId: record?.doctorId ?? (staffById.get(user.staffId) && isDoctor(staffById.get(user.staffId)) ? user.staffId : patient.doctorId),
      diagnosis: record?.diagnosis ?? '',
      notes: record?.notes ?? '',
    },
  })

  const doctors = [...staffById.values()].filter((s) => isDoctor(s) && s.status === 'active')

  const onSubmit = async (values) => {
    try {
      if (record) await update.mutateAsync({ id: record.id, changes: values })
      else await create.mutateAsync({ ...values, patientId: patient.id })
      await audit('edited', `${record ? 'Edited' : 'Added'} a visit note for ${patient.name}`, patient.id)
      toast.success(record ? 'Visit note updated' : 'Visit note added')
      onDone()
    } catch (error) {
      toast.error(error.message ?? 'Could not save the note')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Visit date" type="date" required error={errors.date?.message} {...register('date')} />
        <Select label="Doctor" required options={doctors.map((d) => ({ value: d.id, label: d.name }))} error={errors.doctorId?.message} {...register('doctorId')} />
      </div>
      <Input label="Diagnosis" required error={errors.diagnosis?.message} hint="Free text entered by the clinician. Carevia does not suggest diagnoses." {...register('diagnosis')} />
      <Textarea label="Clinical notes" required rows={5} error={errors.notes?.message} {...register('notes')} />
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {record ? 'Save note' : 'Add note'}
        </Button>
      </div>
    </form>
  )
}
