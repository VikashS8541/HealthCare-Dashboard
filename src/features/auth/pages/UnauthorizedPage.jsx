import { Lock } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '@/components/ui/Button'
import { ROLES } from '@/constants/permissions'
import { useAuth } from '@/hooks/useAuth'

export default function UnauthorizedPage() {
  const { user } = useAuth()
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-surface px-6 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger-strong">
        <Lock size={26} aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-semibold">You do not have access to this page</h1>
      <p className="max-w-md text-muted">
        Your demo role ({ROLES[user?.role]}) is not allowed to open this area. In a real system the server would also
        reject the request.
      </p>
      <Link to="/">
        <Button className="mt-2">Back to dashboard</Button>
      </Link>
    </div>
  )
}
