import { Outlet } from 'react-router-dom'
import UnauthorizedPage from '@/features/auth/pages/UnauthorizedPage'
import { useAuth } from '@/hooks/useAuth'

/** Shows the "no access" page unless the current role has `permission`. */
export default function PermissionRoute({ permission }) {
  const { can } = useAuth()
  return can(permission) ? <Outlet /> : <UnauthorizedPage />
}
