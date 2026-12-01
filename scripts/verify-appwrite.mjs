#!/usr/bin/env node
/**
 * Read-only health check of your Appwrite backend. Changes nothing.
 *   npm run appwrite:verify
 *
 * Needs .env.local with VITE_APPWRITE_ENDPOINT, VITE_APPWRITE_PROJECT_ID, APPWRITE_API_KEY
 * (VITE_APPWRITE_DATABASE_ID defaults to "carevia").
 * Prints PASS / FAIL per check and exits with code 1 if anything failed.
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer } from 'vite'

const ROOT = resolve(import.meta.dirname, '..')
for (const name of ['.env.local', '.env']) {
  const file = resolve(ROOT, name)
  if (!existsSync(file)) continue
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line)
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const endpoint = process.env.VITE_APPWRITE_ENDPOINT
const projectId = process.env.VITE_APPWRITE_PROJECT_ID
const databaseId = process.env.VITE_APPWRITE_DATABASE_ID || 'carevia'
const apiKey = process.env.APPWRITE_API_KEY
const absent = [['VITE_APPWRITE_ENDPOINT', endpoint], ['VITE_APPWRITE_PROJECT_ID', projectId], ['APPWRITE_API_KEY', apiKey]].filter(([, v]) => !v).map(([k]) => k)
if (absent.length) {
  console.error(`Missing ${absent.join(', ')} in .env.local`)
  process.exit(1)
}

const vite = await createServer({ root: ROOT, appType: 'custom', server: { middlewareMode: true }, logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const load = (p) => vite.ssrLoadModule(p)
const [{ TABLES }, { permissionStrings, ROLE_LABELS }, { DEMO_USERS }] = await Promise.all([
  load('/src/services/appwrite/schema.js'),
  load('/src/services/appwrite/access.js'),
  load('/src/features/auth/demoUsers.js'),
])
const { Client, Query, TablesDB, Users } = await import('node-appwrite')
const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey)
const tablesDB = new TablesDB(client)
const users = new Users(client)

let failures = 0
const pass = (message) => console.log(`  PASS  ${message}`)
const fail = (message) => {
  failures += 1
  console.log(`  FAIL  ${message}`)
}
const check = (condition, good, bad) => (condition ? pass(good) : fail(bad))

try {
  console.log(`\nProject ${projectId} at ${endpoint}`)

  console.log('\n1. Connection and database')
  try {
    const db = await tablesDB.get({ databaseId })
    pass(`reached Appwrite; database "${db.name}" (${databaseId}) exists`)
  } catch (error) {
    fail(`database "${databaseId}" not reachable: ${error.message}. Run npm run appwrite:setup`)
    throw new Error('stop')
  }

  console.log('\n2. Tables, columns and permissions')
  for (const [table, definition] of Object.entries(TABLES)) {
    try {
      const info = await tablesDB.getTable({ databaseId, tableId: table })
      const columns = (await tablesDB.listColumns({ databaseId, tableId: table })).columns
      const have = new Set(columns.map((c) => c.key))
      const missingColumns = definition.columns.filter((c) => !have.has(c.key)).map((c) => c.key)
      const notReady = columns.filter((c) => c.status !== 'available').map((c) => c.key)
      check(missingColumns.length === 0 && notReady.length === 0, `${table}: ${definition.columns.length} columns ready`, `${table}: missing columns [${missingColumns}] not-ready [${notReady}]`)

      const want = new Set(permissionStrings(table))
      const got = new Set(info.$permissions)
      const lacking = [...want].filter((p) => !got.has(p))
      const extra = [...got].filter((p) => !want.has(p))
      check(lacking.length === 0 && extra.length === 0, `${table}: permissions match the app's rules (${want.size})`, `${table}: permissions differ. missing [${lacking}] unexpected [${extra}]`)
      check(info.rowSecurity === false, `${table}: row security off (table-level rules apply)`, `${table}: row security is ON, expected off`)
    } catch (error) {
      fail(`${table}: ${error.message}`)
    }
  }

  console.log('\n3. Seed data')
  for (const table of Object.keys(TABLES)) {
    try {
      const { total } = await tablesDB.listRows({ databaseId, tableId: table, queries: [Query.limit(1)] })
      check(total > 0, `${table}: ${total} rows`, `${table}: EMPTY (run npm run appwrite:setup)`)
    } catch (error) {
      fail(`${table}: ${error.message}`)
    }
  }

  console.log('\n4. Demo users and roles')
  for (const demo of DEMO_USERS) {
    const userId = `u_${demo.staffId.replace(/^s-/, '')}`
    try {
      const account = await users.get({ userId })
      const label = ROLE_LABELS[demo.role]
      check(account.labels.includes(label) && account.prefs?.staffId === demo.staffId, `${demo.name}: label "${label}", staffId ${demo.staffId}`, `${demo.name}: wrong labels [${account.labels}] or prefs`)
    } catch (error) {
      fail(`${demo.name}: ${error.code === 404 ? 'user not found' : error.message}`)
    }
  }
} catch (error) {
  if (error.message !== 'stop') console.error(`\nUnexpected error: ${error.message}`)
  failures += error.message === 'stop' ? 0 : 1
} finally {
  await vite.close()
}

console.log(failures === 0 ? '\nAll checks passed: the backend is set up correctly.' : `\n${failures} check(s) failed. Fix them (usually: npm run appwrite:setup) and run again.`)
process.exit(failures === 0 ? 0 : 1)
