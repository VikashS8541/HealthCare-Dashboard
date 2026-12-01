import axios from 'axios'

/** Single Axios instance used by every real (non-mock) API service. */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

/** Turn any Axios failure into one predictable error shape for the UI. */
export function toApiError(error) {
  if (axios.isAxiosError(error)) {
    return {
      status: error.response?.status ?? null,
      message:
        error.response?.data?.message ??
        (error.response ? 'The server could not complete the request.' : 'Network error. Please check your connection.'),
    }
  }
  return { status: null, message: error?.message ?? 'Something went wrong.' }
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(toApiError(error)),
)
