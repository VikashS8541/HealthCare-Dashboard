import { Calendar, Menu, Plus } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '@/components/ui/Button'
import { DEMO_TODAY } from '@/constants/demo'
import { useAuth } from '@/hooks/useAuth'
import { findNavItem } from '@/routes/routeConfig'
import { formatDate } from '@/utils/date'
import GlobalSearch from './GlobalSearch'
import NotificationMenu from './NotificationMenu'

export default function Header({ onOpenMenu }) {
  const { can } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const action = findNavItem(pathname)?.action
  const showAction = action && can(action.permission)

  return (
    <header className="flex flex-wrap items-center gap-3 no-print">
      <button
        type="button"
        aria-label="Open navigation menu"
        onClick={onOpenMenu}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-surface lg:hidden"
      >
        <Menu size={22} />
      </button>
      <div className="flex min-w-[220px] flex-1 basis-60">
        <GlobalSearch />
      </div>
      <NotificationMenu />
      <div className="hidden h-14 items-center gap-2.5 rounded-full bg-surface px-5 text-[15px] font-semibold md:flex">
        <Calendar size={20} strokeWidth={1.8} aria-hidden="true" />
        {formatDate(DEMO_TODAY, 'MMMM d, yyyy')}
      </div>
      {showAction && (
        <Button size="lg" icon={Plus} onClick={() => navigate(action.to)}>
          <span className="whitespace-nowrap">{action.label}</span>
        </Button>
      )}
    </header>
  )
}
