import { useEffect } from 'react'

const EVENTS = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart']

/** Calls onIdle after `minutes` without user activity (only while `enabled`). */
export function useIdleSignOut(enabled, minutes, onIdle) {
  useEffect(() => {
    if (!enabled) return undefined
    let timer
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(onIdle, minutes * 60_000)
    }
    reset()
    EVENTS.forEach((name) => window.addEventListener(name, reset, { passive: true }))
    return () => {
      clearTimeout(timer)
      EVENTS.forEach((name) => window.removeEventListener(name, reset))
    }
  }, [enabled, minutes, onIdle])
}
