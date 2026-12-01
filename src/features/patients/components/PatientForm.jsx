import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { BLOOD_GROUPS } from '@/constants/status'
import { isDoctor } from '@/features/staff/utils/staffUtils'
import { useAudit } from '@/hooks/useAudit'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useToast } from '@/hooks/useToast'
import { today } from '@/utils/date'
import { nextMrn, patientSchema } from '../utils/patientSchema'

const INSURERS = ['Bluefield Insurance', 'Harbor Mutual', 'Public scheme', 'Self-pay']

/** Register a new patient, or edit one when `patient` is given. */
export default function PatientForm({ patient = null, onDone }) {
  const toast = useToast()
  const audit = useAudit()
  const { staffById } = useLookups()
  const patientsQuery = entities.patients.useList()
  const create = entities.patients.useCreate()
  const update = entities.patients.useUpdate()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      name: patient?.name ?? '',
      gender: patient?.gender ?? '',
      dob: patient?.dob ?? '',
      phone: patient?.phone ?? '',
      email: patient?.email ?? '',
      address: patient?.address ?? '',
      bloodGroup: patient?.bloodGroup ?? '',
      doctorId: patient?.doctorId ?? '',
      insurer: patient?.insurer ?? 'Self-pay',
      alert: patient?.alert ?? '',
    },
  })

  const doctors = [...staffById.values()].filter((s) => isDoctor(s) && s.status === 'active')

  const onSubmit = async (values) => {
    const data = { ...values, alert: values.alert ?? '', departmentId: staffById.get(values.doctorId)?.departmentId }
    try {
      if (patient) {
        await update.mutateAsync({ id: patient.id, changes: data })
        await audit('edited', `Updated the record for ${values.name}`, patient.id)
        toast.success('Patient updated')
      } else {
        const created = await create.mutateAsync({
          ...data,
          mrn: nextMrn(patientsQuery.data ?? []),
          status: 'active',
          registeredAt: today(),
        })
        await audit('edited', `Registered ${values.name}`, created.id)
        toast.success(`${values.name} registered`)
      }
      onDone()
    } catch (error) {
      toast.error(error.message ?? 'Could not save the patient')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
      <Input label="Full name" required className="sm:col-span-2" error={errors.name?.message} {...register('name')} />
      <Select label="Gender" required placeholder="Select" options={[{ value: 'F', label: 'Female' }, { value: 'M', label: 'Male' }, { value: 'X', label: 'Other' }]} error={errors.gender?.message} {...register('gender')} />
      <Input label="Date of birth" type="date" required error={errors.dob?.message} {...register('dob')} />
      <Input label="Phone" type="tel" required error={errors.phone?.message} {...register('phone')} />
      <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
      <Input label="Address" required className="sm:col-span-2" error={errors.address?.message} {...register('address')} />
      <Select label="Blood group" required placeholder="Select" options={BLOOD_GROUPS.map((g) => ({ value: g, label: g }))} error={errors.bloodGroup?.message} {...register('bloodGroup')} />
      <Select label="Payer" required options={INSURERS.map((i) => ({ value: i, label: i }))} error={errors.insurer?.message} {...register('insurer')} />
      <Select label="Primary clinician" required className="sm:col-span-2" placeholder="Select a doctor" options={doctors.map((d) => ({ value: d.id, label: `${d.name}, ${d.title}` }))} error={errors.doctorId?.message} {...register('doctorId')} />
      <Input label="Clinical alert" className="sm:col-span-2" hint="For example an allergy. Fictional demo data only." error={errors.alert?.message} {...register('alert')} />
      <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {patient ? 'Save changes' : 'Register patient'}
        </Button>
      </div>
    </form>
  )
}
