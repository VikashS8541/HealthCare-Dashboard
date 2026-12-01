import { X } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useIdleSignOut } from '@/hooks/useIdleSignOut'
import { useSettings } from '@/hooks/useSettings'
import { useToast } from '@/hooks/useToast'
import Breadcrumbs from './Breadcrumbs'
import Header from './Header'
import Sidebar from './Sidebar'

const IDLE_MINUTES = 15

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { logout, preview, exitPreview } = useAuth()
  const { settings } = useSettings()
  const toast = useToast()

  const handleIdle = useCallback(() => {
    logout()
    toast.info('You were signed out after 15 minutes of inactivity.')
  }, [logout, toast])
  useIdleSignOut(settings.autoSignOut, IDLE_MINUTES, handleIdle)

  return (
    <div className="min-h-screen bg-canvas sm:p-4 lg:p-10 print:bg-white print:p-0">
      <div className="mx-auto flex max-w-[1360px] items-stretch gap-6 bg-shell p-3 sm:rounded-shell sm:p-6 sm:shadow-shell lg:min-h-[calc(100vh-5rem)] print:p-0 print:shadow-none">
        <div className={`hidden shrink-0 lg:block no-print ${collapsed ? 'w-[88px]' : 'w-[290px] xl:w-[300px]'}`}>
          <div className="sticky top-6 h-[calc(100vh-3rem)] min-h-[560px]">
            <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((v) => !v)} />
          </div>
        </div>

        {menuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden no-print">
            <div className="absolute inset-0 bg-ink/50" onClick={() => setMenuOpen(false)} aria-hidden="true" />
            <div className="relative h-full w-[290px] max-w-[85vw] p-3">
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMenuOpen(false)}
                className="absolute right-5 top-5 z-10 rounded-full bg-shell p-2"
              >
                <X size={18} />
              </button>
              <Sidebar onNavigate={() => setMenuOpen(false)} />
            </div>
          </div>
        )}

        <main className="flex min-w-0 flex-1 flex-col gap-6">
          {preview && (
            <div role="status" className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warning-soft px-4 py-3 text-sm font-semibold text-warning-strong">
              <span>Previewing the custom role "{preview.name}". Navigation follows that role's permissions.</span>
              <button type="button" onClick={exitPreview} className="rounded-full bg-ink px-4 py-1.5 text-surface">
                Exit preview
              </button>
            </div>
          )}
          <Header onOpenMenu={() => setMenuOpen(true)} />
          <Breadcrumbs />
          <Outlet />
        </main>
      </div>
    </div>
  )
}
