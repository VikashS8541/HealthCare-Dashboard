import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import ToastProvider from '@/components/feedback/ToastProvider'
import ThemeSync from '@/components/layout/ThemeSync'
import AuthProvider from '@/context/AuthProvider'
import AppRoutes from '@/routes/AppRoutes'
import { queryClient } from '@/services/queryClient'

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <ThemeSync />
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}
