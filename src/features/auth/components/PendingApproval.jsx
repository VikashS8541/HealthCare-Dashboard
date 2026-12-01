import { Clock } from 'lucide-react'
import { useState } from 'react'
import Button from '@/components/ui/Button'
import { useAuth } from '@/hooks/useAuth'

/** Shown to a signed-in account that has no role yet. */
export default function PendingApproval() {
  const { pendingAccount, checkApproval, logout } = useAuth()
  const [checking, setChecking] = useState(false)
  const [stillWaiting, setStillWaiting] = useState(false)

  const check = async () => {
    setChecking(true)
    setStillWaiting(false)
    const approved = await checkApproval()
    setChecking(false)
    if (!approved) setStillWaiting(true)
  }

  return (
    <div className="mt-6 flex flex-col items-center gap-4 text-center" role="status">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-warning-soft text-warning-strong">
        <Clock size={26} aria-hidden="true" />
      </span>
      <h2 className="text-2xl font-semibold tracking-tight">Your account is waiting for approval</h2>
      <p className="text-subtle">
        Thanks, {pendingAccount?.name}. A Super Admin needs to review <strong>{pendingAccount?.email}</strong> and give you a role. You can
        come back and check at any time.
      </p>
      {stillWaiting && <p className="text-sm font-medium text-warning-strong">Not approved yet. Please check again later.</p>}
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={check} disabled={checking}>
          {checking ? 'Checking…' : 'Check again'}
        </Button>
        <Button variant="secondary" onClick={logout}>
          Sign out
        </Button>
      </div>
    </div>
  )
}
