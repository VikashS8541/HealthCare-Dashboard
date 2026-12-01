export default function Loader({ label = 'Loading' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 p-10 text-muted">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-track border-t-accent" aria-hidden="true" />
      <span className="text-sm font-medium">{label}...</span>
    </div>
  )
}
