import {
  BarChart3,
  CalendarDays,
  Briefcase,
  LayoutGrid,
  Settings,
  ShieldCheck,
  Stethoscope,
  Users,
  CreditCard,
} from 'lucide-react'
import { PERMISSIONS as P } from '@/constants/permissions'

/**
 * Single source of truth for navigation: the sidebar, header action button and
 * breadcrumbs all read this list. `action` is the primary button in the header;
 * `?new=1` makes the target page open its "create" dialog.
 */
export const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutGrid, permission: P.DASHBOARD_VIEW, action: { label: 'New appointment', to: '/appointments?new=1', permission: P.APPOINTMENTS_WRITE } },
  { path: '/appointments', label: 'Appointments', icon: CalendarDays, permission: P.APPOINTMENTS_VIEW, action: { label: 'New appointment', to: '/appointments?new=1', permission: P.APPOINTMENTS_WRITE } },
  { path: '/patients', label: 'Patients', icon: Users, permission: P.PATIENTS_VIEW, action: { label: 'Add patient', to: '/patients?new=1', permission: P.PATIENTS_WRITE } },
  { path: '/doctors', label: 'Doctors', icon: Stethoscope, permission: P.DOCTORS_VIEW, action: { label: 'Add doctor', to: '/doctors?new=1', permission: P.STAFF_WRITE } },
  { path: '/staff', label: 'Staff and departments', icon: Briefcase, permission: P.STAFF_VIEW, action: { label: 'Add staff member', to: '/staff?new=1', permission: P.STAFF_WRITE } },
  { path: '/billing', label: 'Billing', icon: CreditCard, permission: P.BILLING_VIEW, action: { label: 'Create invoice', to: '/billing?new=1', permission: P.BILLING_WRITE } },
  { path: '/reports', label: 'Reports', icon: BarChart3, permission: P.REPORTS_VIEW },
  { path: '/access', label: 'Access and audit', icon: ShieldCheck, permission: P.ACCESS_VIEW, action: { label: 'New role', to: '/access?new=1', permission: P.ACCESS_MANAGE } },
  { path: '/settings', label: 'Settings', icon: Settings, permission: P.SETTINGS_VIEW },
]

/** The page to open after sign-in: the remembered one if this user may open it, else the dashboard. */
export function allowedPath(path, can) {
  const item = path ? findNavItem(path) : undefined
  return item && can(item.permission) ? path : '/'
}

/** Nav entry for a pathname, e.g. /patients/p-001 -> Patients. */
export function findNavItem(pathname) {
  if (pathname === '/') return NAV_ITEMS[0]
  return NAV_ITEMS.find((item) => item.path !== '/' && pathname.startsWith(item.path))
}
