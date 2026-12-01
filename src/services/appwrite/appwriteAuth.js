import { labelToRole } from './access'

const sdk = () => import('./client')

/** Appwrite account -> the user shape the app uses ({ id, staffId, name, title, role }). */
function toAppUser(account) {
  const role = labelToRole(account.labels)
  if (!role) return null
  return { id: account.$id, staffId: account.prefs?.staffId ?? null, name: account.name, title: account.prefs?.title ?? '', role }
}

/**
 * An account that exists but has no role yet is "pending approval": it is signed in with Appwrite
 * but the app shows it nothing until a Super Admin assigns a role.
 */
function toSessionState(account) {
  const user = toAppUser(account)
  return { user, pending: user ? null : { name: account.name, email: account.email } }
}

/** Existing session -> { user, pending }, both null when signed out. */
export async function restoreSession() {
  const { account } = await sdk()
  try {
    return toSessionState(await account.get())
  } catch {
    return { user: null, pending: null }
  }
}

export async function signIn(email, password) {
  const { account } = await sdk()
  await account.createEmailPasswordSession({ email, password })
  return toSessionState(await account.get())
}

/** Creates the account, signs in, and returns { user: null, pending } (a Super Admin must approve). */
export async function signUp({ name, email, password }) {
  const { account, ID } = await sdk()
  await account.create({ userId: ID.unique(), email, password, name })
  return signIn(email, password)
}

export async function signOut() {
  const { account } = await sdk()
  try {
    await account.deleteSession({ sessionId: 'current' })
  } catch {
    // already signed out
  }
}

/** Turns Appwrite's technical errors into messages a person can act on. */
export function friendlyAuthError(error, fallback) {
  switch (error?.code) {
    case 409:
      return 'An account with this email already exists. Try signing in instead.'
    case 401:
      return 'Wrong email or password.'
    case 429:
      return 'Too many attempts. Please wait a minute and try again.'
    default:
      return error?.message || fallback
  }
}
