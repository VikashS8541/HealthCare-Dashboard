import { repositories } from '@/services/repositories'
import { createEntityHooks } from './createEntityHooks'

// One set of data hooks per entity, e.g. `patients.useList()`, `patients.useCreate()`.
export const patients = createEntityHooks('patients', repositories.patients)
export const appointments = createEntityHooks('appointments', repositories.appointments)
export const staff = createEntityHooks('staff', repositories.staff)
export const departments = createEntityHooks('departments', repositories.departments)
export const invoices = createEntityHooks('invoices', repositories.invoices)
export const medicalRecords = createEntityHooks('medicalRecords', repositories.medicalRecords)
export const prescriptions = createEntityHooks('prescriptions', repositories.prescriptions)
export const accessRequests = createEntityHooks('accessRequests', repositories.accessRequests)
export const accessGrants = createEntityHooks('accessGrants', repositories.accessGrants)
export const auditEvents = createEntityHooks('auditEvents', repositories.auditEvents)
export const roles = createEntityHooks('roles', repositories.roles)
export const settings = createEntityHooks('settings', repositories.settings)
