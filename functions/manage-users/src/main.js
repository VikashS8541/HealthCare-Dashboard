// Appwrite Function: lets a Super Admin approve, re-assign or reject accounts.
//
// Why a function? A user's role is an Appwrite "label". Only code holding a server API key may
// change labels, and that key must NEVER be in the browser. The key Appwrite hands to this
// function (header x-appwrite-key) only exists while it runs, and only has the scopes set in
// scripts/deploy-function.mjs (users.read, users.write).
//
// Every call re-checks, on the server, that the CALLER is a Super Admin.
import { Client, Query, Users } from 'node-appwrite'

// Roles an admin may hand out. "superAdmin" is deliberately NOT here: create those in the console.
const ASSIGNABLE = {
  administrator: 'Hospital Administrator',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  billing: 'Billing Staff',
}
const KNOWN_LABELS = ['superAdmin', ...Object.keys(ASSIGNABLE)]
const hasRole = (user) => user.labels.some((label) => KNOWN_LABELS.includes(label))
const summary = (user) => ({ id: user.$id, name: user.name, email: user.email, createdAt: user.$createdAt, labels: user.labels })

export default async ({ req, res, error }) => {
  const callerId = req.headers['x-appwrite-user-id']
  const key = req.headers['x-appwrite-key']
  if (!callerId) return res.json({ error: 'Sign in first.' }, 401)
  if (!key) return res.json({ error: 'The function has no API scopes. Redeploy it with npm run appwrite:function.' }, 500)

  const client = new Client()
    .setEndpoint(process.env.APPWRITE_FUNCTION_API_ENDPOINT)
    .setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID)
    .setKey(key)
  const users = new Users(client)

  try {
    const caller = await users.get({ userId: callerId })
    if (!caller.labels.includes('superAdmin')) return res.json({ error: 'Only a Super Admin can manage accounts.' }, 403)

    const { action, userId, role } = req.bodyJson ?? {}

    if (action === 'list') {
      const { users: all } = await users.list({ queries: [Query.limit(100), Query.orderDesc('$createdAt')] })
      return res.json({
        pending: all.filter((u) => !hasRole(u)).map(summary),
        members: all.filter(hasRole).map(summary),
        assignable: ASSIGNABLE,
      })
    }

    if (!userId || typeof userId !== 'string') return res.json({ error: 'userId is required.' }, 400)
    if (userId === callerId) return res.json({ error: 'You cannot change your own account here.' }, 400)
    const target = await users.get({ userId })

    if (action === 'assign') {
      if (!Object.hasOwn(ASSIGNABLE, role)) return res.json({ error: 'Unknown role.' }, 400)
      if (target.labels.includes('superAdmin')) return res.json({ error: 'Super Admin accounts are managed in the Appwrite console.' }, 403)
      await users.updateLabels({ userId, labels: [role] })
      await users.updatePrefs({ userId, prefs: { ...target.prefs, title: ASSIGNABLE[role] } })
      return res.json({ ok: true })
    }

    if (action === 'reject') {
      // Only accounts that were never approved can be removed from here.
      if (hasRole(target)) return res.json({ error: 'Only accounts waiting for approval can be rejected.' }, 403)
      await users.delete({ userId })
      return res.json({ ok: true })
    }

    return res.json({ error: 'Unknown action.' }, 400)
  } catch (err) {
    error(String(err?.message ?? err))
    return res.json({ error: 'Something went wrong on the server.' }, 500)
  }
}
