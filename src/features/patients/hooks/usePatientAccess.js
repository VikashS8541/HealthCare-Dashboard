import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { today } from '@/utils/date'

/**
 * Which patients the signed-in user may open (frontend demo rule).
 * Doctors: their own patients, plus charts shared through an active access grant.
 * Everyone else with patients:view sees the full list (their tabs are limited elsewhere).
 */
export function usePatientAccess() {
  const { user } = useAuth()
  const patientsQuery = entities.patients.useList()
  const grantsQuery = entities.accessGrants.useList()

  const all = patientsQuery.data ?? []
  const grants = grantsQuery.data ?? []

  const canOpen = (patient) => {
    if (user?.role !== 'doctor') return true
    if (patient.doctorId === user.staffId) return true
    return grants.some((g) => g.staffId === user.staffId && g.patientId === patient.id && g.expiresAt >= today())
  }

  return {
    allPatients: all,
    visiblePatients: all.filter(canOpen),
    canOpen,
    isLoading: patientsQuery.isLoading || grantsQuery.isLoading,
    isError: patientsQuery.isError,
  }
}
