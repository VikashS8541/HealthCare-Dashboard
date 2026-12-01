import Field, { controlClass } from './Field'

/** options: [{ value, label }]. Pass `placeholder` to add an empty first option. */
export default function Select({ label, error, hint, required, options, placeholder, className = '', ref, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(aria) => (
        <select ref={ref} className={`${controlClass} h-12`} {...aria} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}
