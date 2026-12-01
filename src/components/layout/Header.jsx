import { format } from 'date-fns'
import { Calendar, Menu, Moon, Plus, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '@/components/ui/Button'
import { useAppearance } from '@/hooks/useAppearance'
import { useAuth } from '@/hooks/useAuth'
import { findNavItem } from '@/routes/routeConfig'
import GlobalSearch from './GlobalSearch'
import NotificationMenu from './NotificationMenu'

// Real date and time from the user's device, refreshed every 30 seconds.
function LiveClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="hidden h-14 items-center gap-2.5 whitespace-nowrap rounded-full bg-surface px-5 text-[15px] font-semibold md:flex">
      <Calendar size={20} strokeWidth={1.8} aria-hidden="true" />
      <time dateTime={now.toISOString()}>
        {format(now, 'MMMM d, yyyy')}
        <span className="hidden text-muted xl:inline"> · {format(now, 'h:mm a')}</span>
      </time>
    </div>
  )
}

// Quick day / night switch. The full options (System, background) are in Settings > Appearance.
function ThemeToggle() {
  const { isDark, toggleTheme } = useAppearance()
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to day mode' : 'Switch to night mode'}
      title={isDark ? 'Day mode' : 'Night mode'}
      className="flex h-14 w-14 items-center justify-center rounded-full bg-surface text-ink hover:bg-line"
    >
      {isDark ? <Sun size={22} strokeWidth={1.8} /> : <Moon size={22} strokeWidth={1.8} />}
    </button>
  )
}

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
      <ThemeToggle />
      <LiveClock />
      {showAction && (
        <Button size="lg" icon={Plus} onClick={() => navigate(action.to)}>
          <span className="whitespace-nowrap">{action.label}</span>
        </Button>
      )}
    </header>
  )
}
