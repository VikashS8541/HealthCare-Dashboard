import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import Card, { ArrowLink, CardHeader } from '@/components/ui/Card'
import { chartTooltipStyle, cssColor } from '@/utils/chart'
import { formatCurrencyWhole } from '@/utils/format'

export default function CollectionsCard({ weekly, collected }) {
  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        title="Collections"
        subtitle={<span className="font-semibold text-accent">{formatCurrencyWhole(collected)} this month</span>}
        action={<ArrowLink to="/billing" label="Open billing" />}
      />
      <div className="mt-auto h-[190px]" role="img" aria-label="Weekly collections from insurance and self-pay over the last eight weeks">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={weekly} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={cssColor('line')} />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: cssColor('muted') }} interval="preserveStartEnd" />
            <Tooltip contentStyle={chartTooltipStyle} itemStyle={{ color: cssColor('surface') }} labelStyle={{ color: cssColor('surface') }} formatter={(value, name) => [formatCurrencyWhole(value), name]} />
            <Line type="monotone" name="Insurance" dataKey="insurance" stroke={cssColor('accent')} strokeWidth={3} dot={false} />
            <Line type="monotone" name="Self-pay" dataKey="selfPay" stroke={cssColor('ink')} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-4 text-[13px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-accent" /> Insurance
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-ink" /> Self-pay
        </span>
      </div>
    </Card>
  )
}
