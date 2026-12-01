// Resource paths relative to VITE_API_BASE_URL.
// These are a PROPOSED contract, not an existing backend: they are only used
// by the `api` repositories, and must be aligned with the real backend.
export const ENDPOINTS = {
  patients: '/patients',
  appointments: '/appointments',
  staff: '/staff',
  departments: '/departments',
  invoices: '/invoices',
  roles: '/roles',
  accessRequests: '/access-requests',
  auditEvents: '/audit-events',
}
