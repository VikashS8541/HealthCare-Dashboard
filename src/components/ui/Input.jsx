import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import Field, { controlClass } from './Field'

export default function Input({ label, error, hint, required, className = '', ref, type, ...props }) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'

  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(aria) =>
        isPassword ? (
          <div className="relative">
            <input ref={ref} type={visible ? 'text' : 'password'} className={`${controlClass} h-12 pr-12`} {...aria} {...props} />
            <button
              type="button"
              onClick={() => setVisible((value) => !value)}
              aria-label={visible ? 'Hide password' : 'Show password'}
              aria-pressed={visible}
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-2xl text-muted hover:text-ink"
            >
              {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        ) : (
          <input ref={ref} type={type} className={`${controlClass} h-12`} {...aria} {...props} />
        )
      }
    </Field>
  )
}
