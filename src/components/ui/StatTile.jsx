import BarcodeMeter from './BarcodeMeter'

/**
 * Statistic card. `meter` is optional: { aLabel, bLabel, a, b, pct, tone }
 * where a/b are the two values printed under the barcode bar.
 * Or pass `bar` ({ pct, tone }) with a `note` for a bar with a single caption.
 */
export default function StatTile({ label, value, icon: Icon, meter, bar, note }) {
  return (
    <div className="flex flex-col gap-4 rounded-[24px] bg-surface px-5 py-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-medium text-muted">{label}</div>
          <div className="mt-0.5 text-3xl font-semibold tracking-tight sm:text-[34px]">{value}</div>
        </div>
        {Icon && (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-shell">
            <Icon size={20} aria-hidden="true" />
          </span>
        )}
      </div>
      {meter ? (
        <div>
          <div className="mb-1.5 flex justify-between text-[13px] text-muted">
            <span>{meter.aLabel}</span>
            <span>{meter.bLabel}</span>
          </div>
          <BarcodeMeter value={meter.pct} tone={meter.tone} label={`${meter.aLabel} ${meter.a}, ${meter.bLabel} ${meter.b}`} />
          <div className="mt-1.5 flex justify-between text-[13px] font-semibold">
            <span>{meter.a}</span>
            <span>{meter.b}</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {bar && <BarcodeMeter value={bar.pct} tone={bar.tone} label={bar.label ?? note} />}
          {note && <div className="text-[13px] text-muted">{note}</div>}
        </div>
      )}
    </div>
  )
}
