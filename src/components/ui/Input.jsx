import Field, { controlClass } from './Field'

export default function Input({ label, error, hint, required, className = '', ref, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(aria) => <input ref={ref} className={`${controlClass} h-12`} {...aria} {...props} />}
    </Field>
  )
}
