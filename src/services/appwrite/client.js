// The Appwrite browser SDK. This module is imported lazily (`await import(...)`) so
// the SDK is only downloaded when VITE_DATA_SOURCE=appwrite.
// The endpoint and project id are public identifiers, not secrets. NEVER put an
// Appwrite API key in frontend code: only the signed-in user's session is used here.
import { Account, Client, ExecutionMethod, Functions, ID, Query, TablesDB } from 'appwrite'

const client = new Client()
  .setEndpoint(import.meta.env.VITE_APPWRITE_ENDPOINT)
  .setProject(import.meta.env.VITE_APPWRITE_PROJECT_ID)

export const account = new Account(client)
export const tablesDB = new TablesDB(client)
export const functions = new Functions(client)
export { ExecutionMethod }
export const DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID ?? 'carevia'
export { ID, Query }
