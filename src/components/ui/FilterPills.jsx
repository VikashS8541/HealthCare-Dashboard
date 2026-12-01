/** Row of pill buttons where exactly one is active. options: [{ value, label }] */
export default function FilterPills({ options, value, onChange, label, className = '' }) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              active ? 'bg-ink text-surface' : 'bg-shell text-ink hover:bg-line'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
