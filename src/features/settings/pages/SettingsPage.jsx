import { useState } from 'react'
import PageHeader from '@/components/layout/PageHeader'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Input from '@/components/ui/Input'
import { useAppearance } from '@/hooks/useAppearance'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import { useSettings } from '@/hooks/useSettings'
import { useToast } from '@/hooks/useToast'
import { isAppwrite } from '@/services/dataSource'
import { queryClient } from '@/services/queryClient'
import { resetDemoData } from '@/services/repositories/mockRepository'
import { BACKGROUNDS, THEMES } from '@/utils/appearance'
import { channelsToHex, hexToChannels } from '@/utils/color'

const PRESETS = [
  { name: 'Green', channels: '11 127 69' },
  { name: 'Teal', channels: '11 110 110' },
  { name: 'Blue', channels: '31 95 168' },
  { name: 'Indigo', channels: '75 95 181' },
]

export default function SettingsPage() {
  const { settings, save } = useSettings()
  const toast = useToast()
  const audit = useAudit()
  const { logout } = useAuth()
  const appearance = useAppearance()
  const [clinicName, setClinicName] = useState(settings.clinicName)
  const [hex, setHex] = useState(channelsToHex(settings.accent))
  const [hexError, setHexError] = useState('')
  const [resetting, setResetting] = useState(false)

  const setAccent = async (channels) => {
    await save({ accent: channels })
    setHex(channelsToHex(channels))
    setHexError('')
    toast.success('Accent colour updated')
  }

  const applyHex = () => {
    const channels = hexToChannels(hex)
    if (!channels) {
      setHexError('Enter a 6-digit hex colour such as #0B7F45')
      return
    }
    setAccent(channels)
  }

  const saveClinic = async () => {
    if (clinicName.trim().length < 2) return
    await save({ clinicName: clinicName.trim() })
    await audit('edited', 'Updated the clinic name')
    toast.success('Clinic name saved')
  }

  const reset = () => {
    resetDemoData()
    queryClient.clear()
    logout() // the dialog promises a sign-out; this also drops any role preview
    window.location.assign('/')
  }

  return (
    <>
      <PageHeader title="Settings" description="Appearance and demo data." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">Appearance</h2>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-bold">Mode</h3>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Day or night mode">
              {THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={appearance.theme === theme.id}
                  onClick={() => appearance.setTheme(theme.id)}
                  className={`rounded-full px-4 py-2 text-sm font-bold ${appearance.theme === theme.id ? 'bg-ink text-surface' : 'bg-shell hover:bg-line'}`}
                >
                  {theme.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-bold">Background</h3>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Background colour">
              {BACKGROUNDS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  aria-pressed={appearance.background === bg.id}
                  onClick={() => appearance.setBackground(bg.id)}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${appearance.background === bg.id ? 'bg-ink text-surface' : 'bg-shell hover:bg-line'}`}
                >
                  <span className="h-4 w-4 rounded-full border border-line" style={{ background: `rgb(${appearance.isDark ? bg.swatch.dark : bg.swatch.light})` }} />
                  {bg.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted">Mode and background are saved on this device only.</p>
          </div>
          <h3 className="text-sm font-bold">Accent colour</h3>
          <p className="-mt-2 text-sm text-muted">The accent colour is a single design token, so the whole app follows it. It is shared by everyone.</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Accent colour presets">
            {PRESETS.map((preset) => {
              const active = settings.accent === preset.channels
              return (
                <button
                  key={preset.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAccent(preset.channels)}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${active ? 'bg-ink text-surface' : 'bg-shell hover:bg-line'}`}
                >
                  <span className="h-4 w-4 rounded-full" style={{ background: `rgb(${preset.channels})` }} />
                  {preset.name}
                </button>
              )
            })}
          </div>
          <div className="flex items-start gap-2">
            <Input label="Custom colour (hex)" value={hex} onChange={(e) => setHex(e.target.value)} error={hexError} className="flex-1" />
            <Button variant="secondary" className="mt-[26px]" onClick={applyHex}>
              Apply
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">Clinic</h2>
          <Input label="Clinic name" value={clinicName} onChange={(e) => setClinicName(e.target.value)} />
          <div>
            <Button onClick={saveClinic}>Save clinic name</Button>
          </div>
        </Card>

        <Card className="flex flex-col gap-3 lg:col-span-2">
          <h2 className="text-2xl font-semibold tracking-tight">Demo data</h2>
          {isAppwrite ? (
            <p className="text-sm text-muted">
              Data is stored in your Appwrite project. All patients, staff and invoices are fictional portfolio data. To restore the original
              dataset, delete the table rows in the Appwrite console and run <code>npm run appwrite:setup</code> again. Never enter real
              patient information, and do not treat this demo as compliant with any healthcare regulation.
            </p>
          ) : (
            <>
              <p className="text-sm text-muted">
                Carevia is a frontend demo. All patients, staff and invoices are fictional and stored only in this browser. Sign-in and roles are
                simulated and provide no real security; a real deployment needs a secured backend that checks permissions on every request,
                plus legal and compliance review.
              </p>
              <div>
                <Button variant="danger" onClick={() => setResetting(true)}>
                  Reset demo data
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>
      <ConfirmDialog open={resetting} title="Reset demo data?" message="All changes you made in this browser will be discarded and the original fictional data restored. You will be signed out." confirmLabel="Reset" onConfirm={reset} onCancel={() => setResetting(false)} />
    </>
  )
}
