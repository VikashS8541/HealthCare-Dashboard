import { AlertTriangle } from 'lucide-react'
import Button from '@/components/ui/Button'

export default function ErrorMessage({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 rounded-2xl bg-danger-soft px-6 py-8 text-center text-danger-strong">
      <AlertTriangle size={28} aria-hidden="true" />
      <p className="font-bold">{title}</p>
      {message && <p className="max-w-md text-sm">{message}</p>}
      {onRetry && (
        <Button variant="dark" size="sm" onClick={onRetry} className="mt-2">
          Try again
        </Button>
      )}
    </div>
  )
}
