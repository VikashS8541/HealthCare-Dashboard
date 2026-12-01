import { Area, AreaChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import Card, { ArrowLink, CardHeader } from '@/components/ui/Card'
import { chartTooltipStyle, cssColor } from '@/utils/chart'

export default function TrendCard({ trend, canOpen }) {
  const { series, total, delta, completed, upcoming, peak } = trend
  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        title="Appointment trends"
        subtitle="Booked visits this week"
        action={canOpen && <ArrowLink to="/appointments" label="Open appointments" />}
      />
      <div className="flex flex-wrap items-end gap-5">
        <div className="flex flex-col gap-2 sm:w-[150px]">
          <div className="text-4xl font-semibold tracking-tight">{total}</div>
          <div className={`text-[13px] font-semibold ${delta >= 0 ? 'text-accent' : 'text-danger'}`}>
            {delta >= 0 ? '+' : ''}
            {delta} on last week
          </div>
          <div className="rounded-xl bg-shell px-3.5 py-2.5 text-xl font-semibold">
            {completed} <span className="text-xs font-medium text-muted">Completed</span>
          </div>
          <div className="rounded-xl bg-shell px-3.5 py-2.5 text-xl font-semibold">
            {upcoming} <span className="text-xs font-medium text-muted">Upcoming</span>
          </div>
        </div>
        <div className="h-[190px] min-w-0 flex-1 basis-60" role="img" aria-label={`Line chart of booked visits by day, peaking on ${peak.label}`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 28, right: 8, left: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={cssColor('accent')} stopOpacity={0.28} />
                  <stop offset="1" stopColor={cssColor('accent')} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: cssColor('muted') }} />
              <Tooltip contentStyle={chartTooltipStyle} itemStyle={{ color: cssColor('surface') }} labelStyle={{ color: cssColor('surface') }} formatter={(value) => [`${value} visits`, '']} separator="" cursor={{ stroke: cssColor('track') }} />
              <Area type="monotone" dataKey="visits" stroke={cssColor('accent')} strokeWidth={3} fill="url(#trendFill)" />
              <ReferenceDot x={peak.label} y={peak.visits} r={5} fill={cssColor('surface')} stroke={cssColor('accent')} strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  )
}
