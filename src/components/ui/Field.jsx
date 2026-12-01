import { useId } from 'react'

export const controlClass =
  'w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink placeholder:text-muted focus:border-accent disabled:bg-shell disabled:text-muted aria-[invalid=true]:border-danger'

/** Label + control + hint/error wiring shared by Input, Select and Textarea. */
export default function Field({ label, error, hint, required, className = '', children }) {
  const id = useId()
  const messageId = `${id}-message`
  const describedBy = error || hint ? messageId : undefined

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-semibold text-subtle">
          {label}
          {required && <span className="text-danger"> *</span>}
        </label>
      )}
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {error ? (
        <p id={messageId} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
