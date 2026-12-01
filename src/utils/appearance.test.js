import { beforeEach, describe, expect, it } from 'vitest'
import { applyAppearance, getAppearance, readAppearance, resolveTheme, setAppearance } from './appearance'

beforeEach(() => {
  window.localStorage.clear()
  setAppearance({ theme: 'light', background: 'cloud' })
  window.localStorage.clear()
})

describe('appearance', () => {
  it('falls back to day mode and the Cloud background when nothing valid is saved', () => {
    expect(readAppearance()).toEqual({ theme: 'light', background: 'cloud' })
    window.localStorage.setItem('carevia.appearance', JSON.stringify({ theme: 'purple', background: 'nope' }))
    expect(readAppearance()).toEqual({ theme: 'light', background: 'cloud' })
    window.localStorage.setItem('carevia.appearance', '{broken')
    expect(readAppearance()).toEqual({ theme: 'light', background: 'cloud' })
  })

  it('sets data-theme and data-bg on <html> and remembers the choice', () => {
    setAppearance({ theme: 'dark', background: 'mint' })
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.bg).toBe('mint')
    expect(readAppearance()).toEqual({ theme: 'dark', background: 'mint' })
    expect(getAppearance().theme).toBe('dark')
  })

  it('removes data-bg for the default background', () => {
    setAppearance({ background: 'sand' })
    expect(document.documentElement.dataset.bg).toBe('sand')
    setAppearance({ background: 'cloud' })
    expect(document.documentElement.dataset.bg).toBeUndefined()
  })

  it('resolves "system" without crashing when matchMedia is missing', () => {
    expect(['light', 'dark']).toContain(resolveTheme('system'))
    applyAppearance({ theme: 'system', background: 'cloud' })
    expect(['light', 'dark']).toContain(document.documentElement.dataset.theme)
  })
})
