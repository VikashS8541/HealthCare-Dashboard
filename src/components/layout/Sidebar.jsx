import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import Avatar from '@/components/ui/Avatar'
import { PERMISSIONS, ROLES } from '@/constants/permissions'
import { NAV_ITEMS } from '@/routes/routeConfig'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import Logo from './Logo'

export default function Sidebar({ collapsed = false, onToggleCollapse, onNavigate }) {
  const { user, can, logout } = useAuth()
  const requests = entities.accessRequests.useList()
  const pending = (requests.data ?? []).filter((r) => r.status === 'pending').length
  const showAccessCard = can(PERMISSIONS.ACCESS_MANAGE) && pending > 0 && !collapsed

  return (
    <aside
      aria-label="Sidebar"
      className={`flex h-full flex-col gap-6 overflow-y-auto rounded-card bg-surface px-4 py-6 ${collapsed ? 'w-[88px] items-center' : 'w-full'}`}
    >
      <div className={`flex items-center ${collapsed ? 'flex-col gap-4' : 'justify-between'}`}>
        <Logo showText={!collapsed} />
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-9 w-9 items-center justify-center rounded-full text-subtle hover:bg-shell lg:flex"
          >
            {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </button>
        )}
      </div>

      <nav aria-label="Main" className="flex flex-col gap-1.5">
        {NAV_ITEMS.filter((item) => can(item.permission)).map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            title={collapsed ? label : undefined}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-12 items-center gap-3.5 rounded-2xl px-3.5 text-base font-semibold transition-colors ${
                isActive ? 'bg-shell text-ink' : 'text-subtle hover:bg-shell/70'
              } ${collapsed ? 'justify-center' : ''}`
            }
          >
            <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
            <span className={collapsed ? 'sr-only' : 'whitespace-nowrap'}>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-4">
        {showAccessCard && (
          <div className="flex flex-col gap-3 rounded-[22px] bg-accent-soft p-5">
            <p className="text-xl font-extrabold leading-tight">
              {pending} access {pending === 1 ? 'request needs' : 'requests need'} review
            </p>
            <p className="text-sm text-subtle">Staff asking to open charts outside their care team.</p>
            <Link
              to="/access"
              onClick={onNavigate}
              className="flex min-h-12 items-center justify-center rounded-2xl bg-ink text-[15px] font-bold text-surface hover:bg-ink/85"
            >
              Review requests
            </Link>
          </div>
        )}

        <div className={`flex items-center gap-3 px-1.5 ${collapsed ? 'flex-col' : ''}`}>
          <Avatar name={user.name} size="lg" />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-bold">{user.name}</div>
              <div className="truncate text-[13px] text-muted">{ROLES[user.role]}</div>
            </div>
          )}
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-subtle hover:bg-shell"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  )
}
