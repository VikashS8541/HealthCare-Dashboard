import { useQueryClient } from '@tanstack/react-query'
import { DEMO_NOW_TIME, DEMO_TODAY } from '@/constants/demo'
import { repositories } from '@/services/repositories'
import { useAuth } from './useAuth'

/**
 * Returns record(type, text, patientId) which appends an event to the audit log
 * as the signed-in demo user. A real system writes audit logs on the server.
 */
export function useAudit() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return async (type, text, patientId = null) => {
    if (!user) return
    await repositories.auditEvents.create({
      actorId: user.staffId,
      type,
      text,
      patientId,
      at: `${DEMO_TODAY}T${DEMO_NOW_TIME}`,
    })
    queryClient.invalidateQueries({ queryKey: ['auditEvents'] })
  }
}
