import { useState } from 'react'
import Card, { CardHeader } from '@/components/ui/Card'

const MAX_BAR_HEIGHT = 170
const hatch = 'repeating-linear-gradient(135deg, rgb(var(--color-accent)) 0 2px, var(--color-accent-soft) 2px 6px)'
const solid = 'linear-gradient(180deg, rgb(var(--color-accent)), rgb(var(--color-warning)))'

/** Hatched bars like the design; click a bar to highlight it. */
export default function DepartmentVisitsCard({ departments }) {
  const rows = departments.rows.slice(0, 5)
  const [activeId, setActiveId] = useState(null)
  const highlighted = activeId ?? rows[0]?.id
  const max = rows[0]?.visits ?? 1

  return (
    <Card className="flex flex-col gap-5 overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <CardHeader
          title="Visits by department"
          subtitle={
            <span className="mt-2 flex items-baseline gap-2">
              <span className="text-[34px] font-semibold tracking-tight text-ink">{departments.total}</span>
              <span>visits this month</span>
            </span>
          }
        />
        {departments.change !== null && (
          <span className="rounded-full bg-accent-soft px-3.5 py-2 text-[13px] font-semibold text-accent-strong">
            {departments.change >= 0 ? 'Up' : 'Down'} {Math.abs(departments.change)}% on last month
          </span>
        )}
      </div>
      <div className="grid h-[270px] grid-cols-5 items-end gap-3 sm:gap-4">
        {rows.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => setActiveId(row.id)}
            aria-pressed={row.id === highlighted}
            className="flex h-full flex-col justify-end gap-1.5 text-left"
          >
            <span className="truncate text-[13px] font-medium text-muted">{row.name}</span>
            <span className="text-2xl font-semibold tracking-tight sm:text-[28px]">{row.visits}</span>
            <span
              className="block rounded-t-2xl"
              style={{ height: `${Math.max(12, (row.visits / max) * MAX_BAR_HEIGHT)}px`, background: row.id === highlighted ? solid : hatch }}
            />
          </button>
        ))}
      </div>
    </Card>
  )
}
