// Day / night mode and background preset. Saved PER DEVICE in localStorage (a personal preference, so
// it is not shared through the database like the accent colour). The colours themselves live in
// src/styles/tokens.css; this file only sets two attributes on <html>: data-theme and data-bg.
const KEY = 'carevia.appearance'

export const THEMES = [
  { id: 'light', label: 'Day' },
  { id: 'dark', label: 'Night' },
  { id: 'system', label: 'System' },
]

// `swatch` is only for the preview dots in Settings; the real colours are in tokens.css.
export const BACKGROUNDS = [
  { id: 'cloud', label: 'Cloud', swatch: { light: '217 225 231', dark: '11 15 20' } },
  { id: 'sand', label: 'Sand', swatch: { light: '232 226 217', dark: '20 16 12' } },
  { id: 'mint', label: 'Mint', swatch: { light: '214 232 224', dark: '10 20 16' } },
  { id: 'lavender', label: 'Lavender', swatch: { light: '225 223 238', dark: '15 14 24' } },
]

export const DEFAULT_APPEARANCE = { theme: 'light', background: 'cloud' }

const valid = (value, list) => list.some((item) => item.id === value)

export function readAppearance() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? '{}')
    return {
      theme: valid(saved.theme, THEMES) ? saved.theme : DEFAULT_APPEARANCE.theme,
      background: valid(saved.background, BACKGROUNDS) ? saved.background : DEFAULT_APPEARANCE.background,
    }
  } catch {
    return { ...DEFAULT_APPEARANCE }
  }
}

const prefersDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false

/** 'system' follows the device; everything else is returned as is. Result: 'light' | 'dark'. */
export const resolveTheme = (theme) => (theme === 'system' ? (prefersDark() ? 'dark' : 'light') : theme === 'dark' ? 'dark' : 'light')

export function applyAppearance({ theme, background }) {
  const root = document.documentElement
  root.dataset.theme = resolveTheme(theme)
  if (background === 'cloud') delete root.dataset.bg
  else root.dataset.bg = background
}

// A tiny store so every component (header button, Settings, ThemeSync) stays in sync.
let state = readAppearance()
const listeners = new Set()

export const getAppearance = () => state

export function subscribeAppearance(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setAppearance(changes) {
  state = { ...state, ...changes }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // private mode: the choice still applies until the tab closes
  }
  applyAppearance(state)
  listeners.forEach((listener) => listener())
}
