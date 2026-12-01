import { zodResolver } from '@hookform/resolvers/zod'
import { Lock } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import Button from '@/components/ui/Button'
import Textarea from '@/components/ui/Textarea'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useSettings } from '@/hooks/useSettings'
import { useToast } from '@/hooks/useToast'
import { today } from '@/utils/date'

const schema = z.object({ reason: z.string().trim().min(10, 'Explain why you need this chart (at least 10 characters)') })

/**
 * Shown to a doctor opening a chart outside their care team.
 * With "break-glass reason" on, they can continue after giving a reason (audited);
 * otherwise they can only request access from an administrator.
 */
export default function RestrictedChart({ patient, onUnlock }) {
  const { user } = useAuth()
  const { settings } = useSettings()
  const audit = useAudit()
  const toast = useToast()
  const createRequest = entities.accessRequests.useCreate()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '' } })

  const breakGlass = async ({ reason }) => {
    await audit('viewed', `Opened ${patient.name}'s chart outside their care team. Reason: ${reason}`, patient.id)
    toast.info('Access recorded in the audit trail')
    onUnlock()
  }

  const request = async ({ reason }) => {
    await createRequest.mutateAsync({
      requesterId: user.staffId,
      kind: 'chart',
      patientId: patient.id,
      summary: '',
      reason,
      status: 'pending',
      createdAt: `${today()}T10:26`,
    })
    await audit('denied', `Tried to open ${patient.name}'s chart outside their care team`, patient.id)
    toast.success('Access request sent to an administrator')
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-card bg-surface p-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-warning-soft text-warning-strong">
        <Lock size={26} aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-semibold">Restricted chart</h1>
      <p className="text-muted">{patient.name} is not on your care team. Access to this chart is limited.</p>
      <form className="mt-2 flex w-full flex-col gap-3 text-left" noValidate onSubmit={handleSubmit(settings.breakGlass ? breakGlass : request)}>
        <Textarea label={settings.breakGlass ? 'Reason for opening this chart' : 'Why do you need access?'} rows={3} error={errors.reason?.message} {...register('reason')} />
        <Button type="submit" disabled={isSubmitting} className="self-end">
          {settings.breakGlass ? 'Open chart and record reason' : 'Request access'}
        </Button>
      </form>
    </div>
  )
}
