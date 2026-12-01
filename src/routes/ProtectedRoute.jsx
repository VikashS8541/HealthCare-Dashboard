import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Loader from '@/components/ui/Loader'
import { useAuth } from '@/hooks/useAuth'

/** Redirects to /login when no user is signed in. Hides UI only: the backend must enforce access. */
export default function ProtectedRoute() {
  const { isAuthenticated, isLoading, sessionEnded } = useAuth()
  const location = useLocation()
  if (isLoading) return <Loader label="Checking your session" />
  if (!isAuthenticated) {
    // Remember where a visitor was going, but never after a sign-out: the next person to sign in on this
    // browser should not be sent to the previous user's page.
    return <Navigate to="/login" replace state={sessionEnded ? undefined : { from: location.pathname }} />
  }
  return <Outlet />
}
