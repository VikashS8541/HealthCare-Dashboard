// The striped "barcode" progress bar from the design.
const stripes = (color) => `repeating-linear-gradient(90deg, ${color} 0 2px, transparent 2px 6px)`

export default function BarcodeMeter({ value, tone = 'accent', height = 28, label }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div role="img" aria-label={label ?? `${pct}%`} className="relative" style={{ height }}>
      <div className="absolute inset-0" style={{ background: stripes('rgb(var(--color-track))') }} />
      <div className="absolute inset-y-0 left-0" style={{ width: `${pct}%`, background: stripes(`rgb(var(--color-${tone}))`) }} />
    </div>
  )
}
