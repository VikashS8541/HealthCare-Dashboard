const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const moneyWhole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

export const formatCurrency = (amount) => money.format(amount)
export const formatCurrencyWhole = (amount) => moneyWhole.format(amount)

/** 48320 -> "$48.3k" */
export const formatCompactCurrency = (amount) =>
  amount >= 1000 ? `$${(amount / 1000).toFixed(1)}k` : formatCurrencyWhole(amount)

/** "Dr. Helen Ellis" -> "HE" */
export const initials = (name) =>
  name
    .replace(/^Dr\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

export const pluralize = (count, singular, plural = `${singular}s`) => `${count} ${count === 1 ? singular : plural}`

export const percent = (part, whole) => (whole === 0 ? 0 : Math.round((part / whole) * 100))

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
