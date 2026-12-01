import { Link } from 'react-router-dom'

export default function Logo({ showText = true }) {
  return (
    <Link to="/" aria-label="Carevia home" className="flex items-center justify-center gap-2.5 px-1.5 text-2xl font-extrabold tracking-tight">
      <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
        <rect width="32" height="32" rx="10" className="fill-accent" />
        <path d="M5 17h5l3-7 5 13 3-6h6" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {showText && <span>Carevia</span>}
    </Link>
  )
}
