import { useMemo } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import Avatar from '@/components/ui/Avatar'
import Card, { ArrowLink, CardHeader } from '@/components/ui/Card'
import { DEMO_TODAY } from '@/constants/demo'
import { addDaysIso, formatDate, monthKey } from '@/utils/date'
import { chartTooltipStyle, cssColor } from '@/utils/chart'

/** Last six calendar months with the number of patients registered in each. */
function registrationsByMonth(patients) {
  const months = []
  let cursor = `${monthKey(DEMO_TODAY)}-01`
  for (let i = 0; i < 6; i += 1) {
    months.unshift({ key: monthKey(cursor), label: formatDate(cursor, 'MMM'), patients: 0 })
    cursor = addDaysIso(cursor, -1).slice(0, 8) + '01'
  }
  patients.forEach((p) => {
    const bucket = months.find((m) => m.key === monthKey(p.registeredAt))
    if (bucket) bucket.patients += 1
  })
  return months
}

export default function RecentRegistrationsCard({ patients }) {
  const monthly = useMemo(() => registrationsByMonth(patients), [patients])
  const recent = [...patients].sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)).slice(0, 4)

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader title="Patient registrations" subtitle={`${patients.length} patients in total`} action={<ArrowLink to="/patients" label="Open patients" />} />
      <div className="h-[130px]" role="img" aria-label="Bar chart of patients registered per month">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthly} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: cssColor('muted') }} />
            <Tooltip cursor={false} contentStyle={chartTooltipStyle} itemStyle={{ color: cssColor('surface') }} labelStyle={{ color: cssColor('surface') }} />
            <Bar dataKey="patients" name="Registered" fill={cssColor('accent')} radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex flex-col gap-2">
        {recent.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-shell px-3 py-2">
            <Avatar name={p.name} size="sm" />
            <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
            <span className="text-[13px] text-muted">{formatDate(p.registeredAt, 'd MMM yyyy')}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
