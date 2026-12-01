import ErrorMessage from '@/components/feedback/ErrorMessage'
import Loader from './Loader'

/** Shows a loader or error instead of children while data is not ready. */
export default function QueryBoundary({ isLoading, isError, error, onRetry, children }) {
  if (isLoading) return <Loader />
  if (isError) return <ErrorMessage message={error?.message} onRetry={onRetry} />
  return children
}
