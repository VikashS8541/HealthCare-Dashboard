import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { can as roleCan } from '@/constants/permissions'
import { DEMO_USERS } from '@/features/auth/demoUsers'
import { restoreSession, signIn, signOut, signUp } from '@/services/appwrite/appwriteAuth'
import { isAppwrite } from '@/services/dataSource'
import { AuthContext } from './authContext'

// Demo mode keeps only the demo user's id (and, while previewing a custom role, that role's name
// and permission names) in sessionStorage. Appwrite mode keeps NOTHING: the session is managed by the
// Appwrite SDK. Never store passwords or tokens yourself.
const SESSION_KEY = 'carevia.session'
const PREVIEW_KEY = 'carevia.preview'

function readSession() {
  if (isAppwrite) return null
  try {
    const id = window.sessionStorage.getItem(SESSION_KEY)
    return DEMO_USERS.find((u) => u.id === id) ?? null
  } catch {
    return null
  }
}

function readPreview() {
  try {
    const raw = window.sessionStorage.getItem(PREVIEW_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const store = (key, value) => {
  try {
    if (value === null) window.sessionStorage.removeItem(key)
    else window.sessionStorage.setItem(key, value)
  } catch {
    // the session still works in memory
  }
}

export default function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState(readSession)
  // True while we ask Appwrite whether a session already exists.
  const [isLoading, setIsLoading] = useState(isAppwrite)
  // True after an explicit sign-out (or idle timeout): the login page must not send the NEXT user
  // back to the previous user's last page.
  const [sessionEnded, setSessionEnded] = useState(false)
  // Appwrite mode: an account that exists but has no role yet ({ name, email }), waiting for a Super Admin.
  const [pendingAccount, setPendingAccount] = useState(null)
  // preview = { name, permissions } while "previewing" a custom role, otherwise null
  const [preview, setPreview] = useState(readPreview)

  useEffect(() => {
    if (!isAppwrite) return undefined
    let active = true
    restoreSession().then((restored) => {
      if (!active) return
      setUser(restored.user)
      setPendingAccount(restored.pending)
      setIsLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  // Cached server data belongs to ONE user. When the user signs out, drop everything so the next
  // person can never see the previous person's data. This runs after the signed-in screens unmount,
  // so no active query is interrupted.
  const userId = user?.id ?? null
  const previousUserId = useRef(userId)
  useEffect(() => {
    if (previousUserId.current !== null && userId === null) queryClient.clear()
    previousUserId.current = userId
  }, [userId, queryClient])

  /** Demo mode: pick a fictional user. */
  const login = useCallback(
    (id) => {
      const next = DEMO_USERS.find((u) => u.id === id)
      if (!next) return
      store(SESSION_KEY, next.id)
      queryClient.clear() // start the new session with an empty cache
      setSessionEnded(false)
      setUser(next)
    },
    [queryClient],
  )

  const applySession = useCallback(
    ({ user: next, pending }) => {
      queryClient.clear() // never reuse another user's cached data
      setSessionEnded(false)
      setUser(next)
      setPendingAccount(pending)
    },
    [queryClient],
  )

  /** Appwrite mode: real email + password. Throws on failure; the form shows a readable message. */
  const loginWithPassword = useCallback(
    async (email, password) => {
      applySession(await signIn(email, password))
    },
    [applySession],
  )

  /** Appwrite mode: create an account. It stays "pending" until a Super Admin assigns a role. */
  const register = useCallback(
    async (details) => {
      applySession(await signUp(details))
    },
    [applySession],
  )

  /** Pending account: ask Appwrite again whether a role was assigned. Resolves true when approved. */
  const checkApproval = useCallback(async () => {
    const restored = await restoreSession()
    if (restored.user) applySession(restored)
    return Boolean(restored.user)
  }, [applySession])

  const logout = useCallback(() => {
    if (isAppwrite) signOut()
    store(SESSION_KEY, null)
    store(PREVIEW_KEY, null)
    setSessionEnded(true)
    setUser(null)
    setPendingAccount(null)
    setPreview(null)
  }, [])

  const startPreview = useCallback((name, permissions) => {
    store(PREVIEW_KEY, JSON.stringify({ name, permissions }))
    setPreview({ name, permissions })
  }, [])

  const exitPreview = useCallback(() => {
    store(PREVIEW_KEY, null)
    setPreview(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      pendingAccount,
      preview,
      isLoading,
      sessionEnded,
      isAuthenticated: Boolean(user),
      login,
      loginWithPassword,
      register,
      checkApproval,
      logout,
      startPreview,
      exitPreview,
      can: (permission) => {
        if (!user) return false
        return preview ? preview.permissions.includes(permission) : roleCan(user.role, permission)
      },
    }),
    [user, pendingAccount, preview, isLoading, sessionEnded, login, loginWithPassword, register, checkApproval, logout, startPreview, exitPreview],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
