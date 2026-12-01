/** Pill tabs. tabs: [{ value, label }] */
export default function Tabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`tab-${tab.value}`}
            aria-selected={active}
            aria-controls={`panel-${tab.value}`}
            onClick={() => onChange(tab.value)}
            className={`rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${
              active ? 'bg-ink text-surface' : 'bg-surface text-ink hover:bg-line'
            }`}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
