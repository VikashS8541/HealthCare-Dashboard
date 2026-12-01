import { useSearchParams } from 'react-router-dom'

/**
 * Modal open-state kept in the URL (?new=1), so header buttons on any screen
 * can deep-link into a page's "create" dialog.
 */
export function useModalParam(name = 'new') {
  const [params, setParams] = useSearchParams()
  const isOpen = params.get(name) === '1'

  const open = () =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      next.set(name, '1')
      return next
    })
  const close = () =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      next.delete(name)
      return next
    })

  return { isOpen, open, close }
}
