import { useMemo } from 'react'
import * as entities from './useEntities'

const byId = (rows) => new Map((rows ?? []).map((row) => [row.id, row]))

/** Id -> record maps for the entities most screens need to display names. */
export function useLookups() {
  const patientsQuery = entities.patients.useList()
  const staffQuery = entities.staff.useList()
  const departmentsQuery = entities.departments.useList()

  const lookups = useMemo(
    () => ({
      patientById: byId(patientsQuery.data),
      staffById: byId(staffQuery.data),
      departmentById: byId(departmentsQuery.data),
    }),
    [patientsQuery.data, staffQuery.data, departmentsQuery.data],
  )

  return {
    ...lookups,
    isLoading: patientsQuery.isLoading || staffQuery.isLoading || departmentsQuery.isLoading,
    isError: patientsQuery.isError || staffQuery.isError || departmentsQuery.isError,
  }
}
