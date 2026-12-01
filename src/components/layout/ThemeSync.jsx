import { useEffect } from 'react'
import { useSettings } from '@/hooks/useSettings'

/** Applies the saved accent colour to the --color-accent token. Renders nothing. */
export default function ThemeSync() {
  const { settings } = useSettings()
  useEffect(() => {
    document.documentElement.style.setProperty('--color-accent', settings.accent)
  }, [settings.accent])
  return null
}
