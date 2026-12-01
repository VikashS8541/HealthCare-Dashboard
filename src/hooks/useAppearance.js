import { useSyncExternalStore } from 'react'
import { getAppearance, resolveTheme, setAppearance, subscribeAppearance } from '@/utils/appearance'

/** Day / night mode and background preset (saved on this device). */
export function useAppearance() {
  const appearance = useSyncExternalStore(subscribeAppearance, getAppearance)
  return {
    ...appearance,
    isDark: resolveTheme(appearance.theme) === 'dark',
    setTheme: (theme) => setAppearance({ theme }),
    setBackground: (background) => setAppearance({ background }),
    /** Header button: flips between day and night. */
    toggleTheme: () => setAppearance({ theme: resolveTheme(appearance.theme) === 'dark' ? 'light' : 'dark' }),
  }
}
