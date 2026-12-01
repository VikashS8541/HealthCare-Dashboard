// Who may read / create / update / delete rows in each Appwrite table.
// This is REAL server-side enforcement: Appwrite checks these on every request,
// whatever the browser does. Roles are Appwrite user LABELS.
import { PERMISSIONS as P, ROLE_PERMISSIONS } from '@/constants/permissions'

// Labels must be alphanumeric, so "super_admin" becomes "superAdmin".
export const ROLE_LABELS = {
  super_admin: 'superAdmin',
  administrator: 'administrator',
  doctor: 'doctor',
  receptionist: 'receptionist',
  billing: 'billing',
}

export const labelToRole = (labels = []) => Object.keys(ROLE_LABELS).find((role) => labels.includes(ROLE_LABELS[role])) ?? null

// 'any' = anyone (only the public settings row), 'none' = nobody (only server API keys),
// or a list of app permissions: every role holding one of them is allowed.
// Every real role can sign in and see the dashboard, so this list means "any staff member".
// It is used instead of Appwrite's "any signed-in user", which would include strangers who sign up.
const STAFF = [P.DASHBOARD_VIEW]

export const ACCESS = {
  departments: { read: STAFF, create: [P.STAFF_WRITE], update: [P.STAFF_WRITE], delete: [P.STAFF_WRITE] },
  staff: { read: STAFF, create: [P.STAFF_WRITE], update: [P.STAFF_WRITE], delete: [P.STAFF_WRITE] },
  patients: {
    read: [P.PATIENTS_VIEW, P.APPOINTMENTS_VIEW, P.BILLING_VIEW],
    create: [P.PATIENTS_WRITE],
    update: [P.PATIENTS_WRITE],
    delete: [P.PATIENTS_ARCHIVE],
  },
  appointments: {
    read: [P.APPOINTMENTS_VIEW, P.PATIENTS_VIEW, P.BILLING_VIEW],
    create: [P.APPOINTMENTS_WRITE],
    update: [P.APPOINTMENTS_WRITE],
    delete: 'none',
  },
  invoices: { read: [P.BILLING_VIEW], create: [P.BILLING_WRITE], update: [P.BILLING_WRITE], delete: [P.BILLING_WRITE] },
  medicalRecords: { read: [P.RECORDS_VIEW], create: [P.RECORDS_WRITE], update: [P.RECORDS_WRITE], delete: [P.PATIENTS_ARCHIVE] },
  prescriptions: { read: [P.PRESCRIPTIONS_VIEW], create: [P.PRESCRIPTIONS_WRITE], update: [P.PRESCRIPTIONS_WRITE], delete: [P.PATIENTS_ARCHIVE] },
  accessRequests: { read: [P.ACCESS_VIEW], create: STAFF, update: [P.ACCESS_MANAGE], delete: 'none' },
  accessGrants: { read: STAFF, create: [P.ACCESS_MANAGE], update: [P.ACCESS_MANAGE], delete: [P.ACCESS_MANAGE] },
  auditEvents: { read: [P.ACCESS_VIEW], create: STAFF, update: 'none', delete: 'none' },
  roles: { read: [P.ACCESS_VIEW], create: [P.ACCESS_MANAGE], update: [P.ACCESS_MANAGE], delete: [P.ACCESS_MANAGE] },
  settings: { read: 'any', create: 'none', update: [P.SETTINGS_VIEW, P.ACCESS_MANAGE], delete: 'none' },
}

/** Appwrite permission strings for one table, e.g. ['read("label:doctor")', 'create("label:billing")']. */
export function permissionStrings(table) {
  const rules = ACCESS[table]
  const strings = []
  for (const action of ['read', 'create', 'update', 'delete']) {
    const rule = rules[action]
    if (rule === 'none') continue
    if (rule === 'any' || rule === 'users') {
      strings.push(`${action}("${rule}")`)
      continue
    }
    for (const [role, label] of Object.entries(ROLE_LABELS)) {
      if (rule.some((permission) => ROLE_PERMISSIONS[role].includes(permission))) strings.push(`${action}("label:${label}")`)
    }
  }
  return strings
}
