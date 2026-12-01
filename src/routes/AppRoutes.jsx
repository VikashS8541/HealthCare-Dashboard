import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import DashboardLayout from '@/components/layout/DashboardLayout'
import Loader from '@/components/ui/Loader'
import { PERMISSIONS as P } from '@/constants/permissions'
import LoginPage from '@/features/auth/pages/LoginPage'
import NotFoundPage from './NotFoundPage'
import PermissionRoute from './PermissionRoute'
import ProtectedRoute from './ProtectedRoute'

// Pages load on demand so the first screen stays small (charts are heavy).
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage'))
const AppointmentsPage = lazy(() => import('@/features/appointments/pages/AppointmentsPage'))
const PatientsPage = lazy(() => import('@/features/patients/pages/PatientsPage'))
const PatientProfilePage = lazy(() => import('@/features/patients/pages/PatientProfilePage'))
const DoctorsPage = lazy(() => import('@/features/doctors/pages/DoctorsPage'))
const DoctorProfilePage = lazy(() => import('@/features/doctors/pages/DoctorProfilePage'))
const StaffPage = lazy(() => import('@/features/staff/pages/StaffPage'))
const BillingPage = lazy(() => import('@/features/billing/pages/BillingPage'))
const InvoiceDetailPage = lazy(() => import('@/features/billing/pages/InvoiceDetailPage'))
const ReportsPage = lazy(() => import('@/features/reports/pages/ReportsPage'))
const AccessPage = lazy(() => import('@/features/access/pages/AccessPage'))
const SettingsPage = lazy(() => import('@/features/settings/pages/SettingsPage'))

// Each guarded group renders its children only when the demo role has the permission.
const guarded = (permission, ...children) => (
  <Route element={<PermissionRoute permission={permission} />}>{children}</Route>
)

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            {guarded(P.DASHBOARD_VIEW, <Route key="home" index element={<DashboardPage />} />)}
            {guarded(P.APPOINTMENTS_VIEW, <Route key="appointments" path="appointments" element={<AppointmentsPage />} />)}
            {guarded(
              P.PATIENTS_VIEW,
              <Route key="patients" path="patients" element={<PatientsPage />} />,
              <Route key="patient" path="patients/:patientId" element={<PatientProfilePage />} />,
            )}
            {guarded(
              P.DOCTORS_VIEW,
              <Route key="doctors" path="doctors" element={<DoctorsPage />} />,
              <Route key="doctor" path="doctors/:doctorId" element={<DoctorProfilePage />} />,
            )}
            {guarded(P.STAFF_VIEW, <Route key="staff" path="staff" element={<StaffPage />} />)}
            {guarded(
              P.BILLING_VIEW,
              <Route key="billing" path="billing" element={<BillingPage />} />,
              <Route key="invoice" path="billing/:invoiceId" element={<InvoiceDetailPage />} />,
            )}
            {guarded(P.REPORTS_VIEW, <Route key="reports" path="reports" element={<ReportsPage />} />)}
            {guarded(P.ACCESS_VIEW, <Route key="access" path="access" element={<AccessPage />} />)}
            {guarded(P.SETTINGS_VIEW, <Route key="settings" path="settings" element={<SettingsPage />} />)}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
