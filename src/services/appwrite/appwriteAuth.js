import { labelToRole } from './access'

const sdk = () => import('./client')

/** Appwrite account -> the user shape the app uses ({ id, staffId, name, title, role }). */
function toAppUser(account) {
  const role = labelToRole(account.labels)
  if (!role) return null
  return { id: account.$id, staffId: account.prefs?.staffId ?? null, name: account.name, title: account.prefs?.title ?? '', role }
}

/** Existing session -> user, or null when signed out. */
export async function restoreSession() {
  const { account } = await sdk()
  try {
    return toAppUser(await account.get())
  } catch {
    return null
  }
}

export async function signIn(email, password) {
  const { account } = await sdk()
  await account.createEmailPasswordSession({ email, password })
  const user = toAppUser(await account.get())
  if (!user) {
    await account.deleteSession({ sessionId: 'current' })
    throw new Error('This account has no role assigned. Ask an administrator.')
  }
  return user
}

export async function signOut() {
  const { account } = await sdk()
  try {
    await account.deleteSession({ sessionId: 'current' })
  } catch {
    // already signed out
  }
}
