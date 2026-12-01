import { createAppwriteRepository } from '@/services/appwrite/appwriteRepository'
import { DATA_SOURCE } from '@/services/dataSource'
import { ENDPOINTS } from '@/services/endpoints'
import { createApiRepository } from './apiRepository'
import { createMockRepository } from './mockRepository'

// One repository per entity. Which backend answers is decided once, by VITE_DATA_SOURCE.
// `key` doubles as the Appwrite table id and the mock storage key.
const make = (key, endpoint) => {
  if (DATA_SOURCE === 'appwrite') return createAppwriteRepository(key)
  if (DATA_SOURCE === 'api') return createApiRepository(endpoint)
  return createMockRepository(key)
}

export const repositories = {
  patients: make('patients', ENDPOINTS.patients),
  appointments: make('appointments', ENDPOINTS.appointments),
  staff: make('staff', ENDPOINTS.staff),
  departments: make('departments', ENDPOINTS.departments),
  invoices: make('invoices', ENDPOINTS.invoices),
  medicalRecords: make('medicalRecords', '/medical-records'),
  prescriptions: make('prescriptions', '/prescriptions'),
  accessRequests: make('accessRequests', ENDPOINTS.accessRequests),
  accessGrants: make('accessGrants', '/access-grants'),
  auditEvents: make('auditEvents', ENDPOINTS.auditEvents),
  roles: make('roles', ENDPOINTS.roles),
  settings: make('settings', '/settings'),
}
