import { QueryClient } from '@tanstack/react-query'
import { isAppwrite } from '@/services/dataSource'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Appwrite's free plan limits database reads, so keep fetched lists for 5 minutes there.
      // Changes made in the app still refresh immediately (mutations invalidate their lists).
      staleTime: isAppwrite ? 300_000 : 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})
