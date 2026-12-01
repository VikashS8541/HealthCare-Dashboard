/** Chart colours read the same CSS tokens as the rest of the UI, so re-theming updates charts too. */
export const cssColor = (name, alpha) => (alpha === undefined ? `rgb(var(--color-${name}))` : `rgb(var(--color-${name}) / ${alpha})`)

export const chartTooltipStyle = {
  background: 'rgb(var(--color-ink))',
  color: 'rgb(var(--color-surface))',
  border: 0,
  borderRadius: 10,
  fontSize: 13,
  fontWeight: 700,
  padding: '6px 12px',
}
