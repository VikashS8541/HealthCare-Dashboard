import { initials } from '@/utils/format'

const COLORS = [
  'bg-accent-tint text-accent-strong',
  'bg-info-soft text-info-strong',
  'bg-warning-soft text-warning-strong',
  'bg-danger-soft text-danger-strong',
  'bg-success-soft text-success-strong',
]

const SIZES = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-12 w-12 text-base', xl: 'h-20 w-20 text-2xl' }

// Same name always gets the same colour.
const colorFor = (name) => COLORS[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % COLORS.length]

export default function Avatar({ name, size = 'md', className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-extrabold ${SIZES[size]} ${colorFor(name)} ${className}`}
    >
      {initials(name)}
    </span>
  )
}
