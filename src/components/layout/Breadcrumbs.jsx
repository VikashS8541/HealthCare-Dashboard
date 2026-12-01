import { ChevronRight } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useLookups } from '@/hooks/useLookups'
import { findNavItem } from '@/routes/routeConfig'

/** Home / Section / Detail. Detail names are looked up from the demo data. */
export default function Breadcrumbs() {
  const { pathname } = useLocation()
  const { patientById, staffById } = useLookups()
  const section = findNavItem(pathname)
  const detailId = pathname.split('/')[2]

  if (!section || section.path === '/') return null

  const detailLabel = detailId ? (patientById.get(detailId)?.name ?? staffById.get(detailId)?.name ?? detailId) : null

  return (
    <nav aria-label="Breadcrumb" className="no-print -mb-2 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link to="/" className="hover:text-ink">
            Home
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight size={14} />
        </li>
        <li>
          {detailLabel ? (
            <Link to={section.path} className="hover:text-ink">
              {section.label}
            </Link>
          ) : (
            <span aria-current="page" className="font-semibold text-ink">
              {section.label}
            </span>
          )}
        </li>
        {detailLabel && (
          <>
            <li aria-hidden="true">
              <ChevronRight size={14} />
            </li>
            <li aria-current="page" className="font-semibold text-ink">
              {detailLabel}
            </li>
          </>
        )}
      </ol>
    </nav>
  )
}
