import Field, { controlClass } from './Field'

export default function Textarea({ label, error, hint, required, className = '', ref, rows = 3, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(aria) => <textarea ref={ref} rows={rows} className={`${controlClass} py-3`} {...aria} {...props} />}
    </Field>
  )
}
