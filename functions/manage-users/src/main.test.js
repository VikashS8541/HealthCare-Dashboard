// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => ({ accounts: {}, calls: [] }))

vi.mock('node-appwrite', () => {
  class Client {
    setEndpoint() { return this }
    setProject() { return this }
    setKey() { return this }
  }
  class Users {
    async get({ userId }) { return store.accounts[userId] }
    async list() { return { users: Object.values(store.accounts) } }
    async updateLabels(args) { store.calls.push(['labels', args]); return {} }
    async updatePrefs(args) { store.calls.push(['prefs', args]); return {} }
    async delete(args) { store.calls.push(['delete', args]); return {} }
  }
  const Query = { limit: (n) => `limit(${n})`, orderDesc: (k) => `orderDesc(${k})` }
  return { Client, Users, Query }
})

const { default: handler } = await import('./main.js')

const account = (id, labels = [], extra = {}) => ({ $id: id, $createdAt: '2026-12-01', name: id, email: `${id}@example.com`, labels, prefs: {}, ...extra })
const run = async (callerId, body, headers = {}) => {
  const out = { status: 200, body: null }
  const res = { json: (payload, status = 200) => Object.assign(out, { body: payload, status }) }
  await handler({ req: { headers: { 'x-appwrite-user-id': callerId, 'x-appwrite-key': 'k', ...headers }, bodyJson: body }, res, error: () => {} })
  return out
}

beforeEach(() => {
  store.calls.length = 0
  store.accounts = {
    boss: account('boss', ['superAdmin']),
    doc: account('doc', ['doctor']),
    newbie: account('newbie'),
    other: account('other', ['superAdmin']),
  }
})

describe('manage-users function', () => {
  it('rejects callers who are not signed in or have no key', async () => {
    expect((await run(undefined, { action: 'list' })).status).toBe(401)
    expect((await run('boss', { action: 'list' }, { 'x-appwrite-key': '' })).status).toBe(500)
  })

  it('only serves Super Admins', async () => {
    const result = await run('doc', { action: 'assign', userId: 'newbie', role: 'doctor' })
    expect(result.status).toBe(403)
    expect(store.calls).toEqual([])
  })

  it('lists accounts without a role as pending', async () => {
    const { body } = await run('boss', { action: 'list' })
    expect(body.pending.map((u) => u.id)).toEqual(['newbie'])
    expect(body.members.map((u) => u.id).sort()).toEqual(['boss', 'doc', 'other'])
  })

  it('assigns an allowed role and sets the job title', async () => {
    const result = await run('boss', { action: 'assign', userId: 'newbie', role: 'doctor' })
    expect(result.status).toBe(200)
    expect(store.calls).toContainEqual(['labels', { userId: 'newbie', labels: ['doctor'] }])
    expect(store.calls).toContainEqual(['prefs', { userId: 'newbie', prefs: { title: 'Doctor' } }])
  })

  it('never hands out superAdmin or unknown roles, and never edits a Super Admin or yourself', async () => {
    expect((await run('boss', { action: 'assign', userId: 'newbie', role: 'superAdmin' })).status).toBe(400)
    expect((await run('boss', { action: 'assign', userId: 'newbie', role: 'toString' })).status).toBe(400)
    expect((await run('boss', { action: 'assign', userId: 'other', role: 'doctor' })).status).toBe(403)
    expect((await run('boss', { action: 'assign', userId: 'boss', role: 'doctor' })).status).toBe(400)
    expect(store.calls).toEqual([])
  })

  it('rejects (deletes) only accounts that were never approved', async () => {
    expect((await run('boss', { action: 'reject', userId: 'doc' })).status).toBe(403)
    expect((await run('boss', { action: 'reject', userId: 'newbie' })).status).toBe(200)
    expect(store.calls).toEqual([['delete', { userId: 'newbie' }]])
  })

  it('refuses unknown actions', async () => {
    expect((await run('boss', { action: 'explode', userId: 'newbie' })).status).toBe(400)
  })
})
