import { Search } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PERMISSIONS as P } from '@/constants/permissions'
import { usePatientAccess } from '@/features/patients/hooks/usePatientAccess'
import { useAuth } from '@/hooks/useAuth'
import { useDismissable } from '@/hooks/useDismissable'
import * as entities from '@/hooks/useEntities'

const MAX_RESULTS = 6

/** Header search across patients, staff and invoices the current role may see. */
export default function GlobalSearch() {
  const { can } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useDismissable(ref, open, () => setOpen(false))

  const { visiblePatients } = usePatientAccess()
  const staffQuery = entities.staff.useList()
  const invoicesQuery = entities.invoices.useList()

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return []
    const found = []
    if (can(P.PATIENTS_VIEW)) {
      visiblePatients
        .filter((p) => p.name.toLowerCase().includes(q) || p.mrn.includes(q))
        .slice(0, MAX_RESULTS)
        .forEach((p) => found.push({ key: p.id, kind: 'Patient', label: p.name, detail: `MRN ${p.mrn}`, to: `/patients/${p.id}` }))
    }
    if (can(P.STAFF_VIEW)) {
      ;(staffQuery.data ?? [])
        .filter((s) => s.name.toLowerCase().includes(q) || s.role.toLowerCase().includes(q))
        .slice(0, MAX_RESULTS)
        .forEach((s) => found.push({ key: s.id, kind: 'Staff', label: s.name, detail: s.title, to: `/staff?q=${encodeURIComponent(s.name)}` }))
    }
    if (can(P.BILLING_VIEW)) {
      ;(invoicesQuery.data ?? [])
        .filter((i) => i.id.toLowerCase().includes(q))
        .slice(0, MAX_RESULTS)
        .forEach((i) => found.push({ key: i.id, kind: 'Invoice', label: i.id, detail: i.items[0]?.description, to: `/billing/${i.id}` }))
    }
    return found.slice(0, 10)
  }, [query, can, visiblePatients, staffQuery.data, invoicesQuery.data])

  const choose = (result) => {
    setOpen(false)
    setQuery('')
    navigate(result.to)
  }

  return (
    <div ref={ref} className="relative min-w-0 flex-1">
      <label className="block">
        <span className="sr-only">Search patients, staff or invoices</span>
        <Search size={20} aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          placeholder="Search patients, staff or invoices"
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) choose(results[0])
          }}
          className="h-14 w-full text-ellipsis rounded-full bg-surface pl-14 pr-4 text-base placeholder:text-muted"
        />
      </label>
      {open && query.trim().length >= 2 && (
        <ul role="listbox" aria-label="Search results" className="absolute left-0 right-0 top-16 z-30 max-h-80 overflow-y-auto rounded-3xl bg-surface p-2 shadow-xl">
          {results.length === 0 && <li className="px-4 py-3 text-sm text-muted">No matches</li>}
          {results.map((result) => (
            <li key={`${result.kind}-${result.key}`} role="option" aria-selected="false">
              <button type="button" onClick={() => choose(result)} className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left hover:bg-shell">
                <span className="min-w-0">
                  <span className="block truncate font-bold">{result.label}</span>
                  <span className="block truncate text-[13px] text-muted">{result.detail}</span>
                </span>
                <span className="shrink-0 rounded-full bg-shell px-2.5 py-0.5 text-xs font-bold text-subtle">{result.kind}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
