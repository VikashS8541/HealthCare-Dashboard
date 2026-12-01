// Where the app reads and writes its data. Set VITE_DATA_SOURCE in .env.local:
//   mock      browser-only fictional demo data (default, needs no backend)
//   appwrite  Appwrite Cloud / self-hosted (real sign-in, server-side permissions)
//   api       a generic REST backend (see services/endpoints.js)
export const DATA_SOURCE = import.meta.env.VITE_DATA_SOURCE ?? 'mock'

export const isAppwrite = DATA_SOURCE === 'appwrite'
