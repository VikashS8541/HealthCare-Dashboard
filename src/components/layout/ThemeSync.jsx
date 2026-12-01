import { useEffect } from 'react'
import { useAppearance } from '@/hooks/useAppearance'
import { useSettings } from '@/hooks/useSettings'
import { applyAppearance } from '@/utils/appearance'

/**
 * Applies the saved accent colour (shared, from settings) and the day/night mode + background
 * (per device) to the design tokens. Renders nothing.
 */
export default function ThemeSync() {
  const { settings } = useSettings()
  const { theme, background } = useAppearance()

  useEffect(() => {
    document.documentElement.style.setProperty('--color-accent', settings.accent)
  }, [settings.accent])

  useEffect(() => {
    applyAppearance({ theme, background })
    if (theme !== 'system' || !window.matchMedia) return undefined
    // "System" follows the device when it switches between day and night.
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyAppearance({ theme, background })
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [theme, background])

  return null
}
