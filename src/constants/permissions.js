// FRONTEND DEMO ONLY. Real authorization must be enforced by the backend on
// every protected API request; hiding UI here is a convenience, not security.

export const ROLES = {
  super_admin: 'Super Admin',
  administrator: 'Hospital Administrator',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  billing: 'Billing Staff',
}

export const PERMISSIONS = {
  DASHBOARD_VIEW: 'dashboard:view',
  PATIENTS_VIEW: 'patients:view',
  PATIENTS_WRITE: 'patients:write',
  PATIENTS_ARCHIVE: 'patients:archive',
  RECORDS_VIEW: 'records:view',
  RECORDS_WRITE: 'records:write',
  PRESCRIPTIONS_VIEW: 'prescriptions:view',
  PRESCRIPTIONS_WRITE: 'prescriptions:write',
  APPOINTMENTS_VIEW: 'appointments:view',
  APPOINTMENTS_WRITE: 'appointments:write',
  DOCTORS_VIEW: 'doctors:view',
  STAFF_VIEW: 'staff:view',
  STAFF_WRITE: 'staff:write',
  BILLING_VIEW: 'billing:view',
  BILLING_WRITE: 'billing:write',
  REPORTS_VIEW: 'reports:view',
  ACCESS_VIEW: 'access:view',
  ACCESS_MANAGE: 'access:manage',
  SETTINGS_VIEW: 'settings:view',
}

const P = PERMISSIONS
const ALL = Object.values(P)

export const ROLE_PERMISSIONS = {
  super_admin: ALL,
  // Operational management: everything except access/security administration.
  administrator: ALL.filter((p) => p !== P.ACCESS_VIEW && p !== P.ACCESS_MANAGE),
  // Doctors see their own appointments and patients (filtered in the UI).
  doctor: [
    P.DASHBOARD_VIEW,
    P.PATIENTS_VIEW,
    P.RECORDS_VIEW,
    P.RECORDS_WRITE,
    P.PRESCRIPTIONS_VIEW,
    P.PRESCRIPTIONS_WRITE,
    P.APPOINTMENTS_VIEW,
    P.APPOINTMENTS_WRITE,
    P.DOCTORS_VIEW,
  ],
  receptionist: [
    P.DASHBOARD_VIEW,
    P.PATIENTS_VIEW,
    P.PATIENTS_WRITE,
    P.APPOINTMENTS_VIEW,
    P.APPOINTMENTS_WRITE,
    P.DOCTORS_VIEW,
  ],
  billing: [P.DASHBOARD_VIEW, P.BILLING_VIEW, P.BILLING_WRITE, P.REPORTS_VIEW],
}

/**
 * Turns a custom role's access levels (from the Access page) into permissions,
 * so a custom role can really be previewed. Everyone can see the dashboard.
 */
export function permissionsForLevels({ clinical, appointments, billing, staffData }) {
  const set = new Set([P.DASHBOARD_VIEW])
  if (clinical !== 'No access') set.add(P.PATIENTS_VIEW)
  if (['Results only', 'Assigned ward', 'Own patients'].includes(clinical)) set.add(P.RECORDS_VIEW)
  if (['Assigned ward', 'Own patients'].includes(clinical)) {
    ;[P.RECORDS_WRITE, P.PRESCRIPTIONS_VIEW, P.PRESCRIPTIONS_WRITE].forEach((p) => set.add(p))
  }
  if (appointments !== 'No access') {
    set.add(P.APPOINTMENTS_VIEW)
    set.add(P.DOCTORS_VIEW)
  }
  if (appointments === 'Full') set.add(P.APPOINTMENTS_WRITE)
  if (billing !== 'No access') {
    set.add(P.BILLING_VIEW)
    set.add(P.REPORTS_VIEW)
  }
  if (billing === 'Payments' || billing === 'Full') set.add(P.BILLING_WRITE)
  if (staffData !== 'No access') set.add(P.STAFF_VIEW)
  if (staffData === 'Full') set.add(P.STAFF_WRITE)
  return [...set]
}

export function can(role, permission) {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false
}
