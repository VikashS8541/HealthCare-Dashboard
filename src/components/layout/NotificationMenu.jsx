import { Bell } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PERMISSIONS as P } from '@/constants/permissions'
import { invoiceStatus } from '@/features/billing/utils/invoiceMath'
import { useAuth } from '@/hooks/useAuth'
import { useDismissable } from '@/hooks/useDismissable'
import * as entities from '@/hooks/useEntities'
import { today } from '@/utils/date'
import { pluralize } from '@/utils/format'

/** Bell menu: a short list of things that need attention for the current role. */
export default function NotificationMenu() {
  const { can } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useDismissable(ref, open, () => setOpen(false))

  const requests = entities.accessRequests.useList().data ?? []
  const appointments = entities.appointments.useList().data ?? []
  const invoices = entities.invoices.useList().data ?? []

  const items = []
  const pending = requests.filter((r) => r.status === 'pending').length
  if (can(P.ACCESS_MANAGE) && pending > 0) items.push({ to: '/access', text: `${pluralize(pending, 'access request')} waiting for review` })

  const waiting = appointments.filter((a) => a.date === today() && a.status === 'checked_in').length
  if (can(P.APPOINTMENTS_VIEW) && waiting > 0) items.push({ to: '/appointments', text: `${pluralize(waiting, 'patient')} in the waiting room` })

  if (can(P.BILLING_VIEW)) {
    const rejected = invoices.filter((i) => i.claimStatus === 'rejected').length
    const overdue = invoices.filter((i) => invoiceStatus(i) === 'overdue').length
    if (rejected > 0) items.push({ to: '/billing', text: `${pluralize(rejected, 'insurance claim')} rejected` })
    if (overdue > 0) items.push({ to: '/billing', text: `${pluralize(overdue, 'invoice')} overdue` })
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Notifications${items.length ? `, ${items.length} new` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-surface hover:bg-line"
      >
        <Bell size={22} strokeWidth={1.8} />
        {items.length > 0 && <span className="absolute right-3.5 top-3.5 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-surface" />}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-16 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-3xl bg-surface p-3 shadow-xl">
          <p className="px-3 py-2 text-sm font-bold">Notifications</p>
          {items.length === 0 && <p className="px-3 pb-3 text-sm text-muted">You are all caught up.</p>}
          {items.map((item) => (
            <Link key={item.text} to={item.to} role="menuitem" onClick={() => setOpen(false)} className="block rounded-2xl px-3 py-2.5 text-sm font-medium hover:bg-shell">
              {item.text}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
