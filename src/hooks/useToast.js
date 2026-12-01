import { useContext } from 'react'
import { ToastContext } from '@/context/toastContext'

/** toast.success('Saved'), toast.error('Failed'), toast.info('...') */
export function useToast() {
  const value = useContext(ToastContext)
  if (!value) throw new Error('useToast must be used inside <ToastProvider>.')
  return value
}
