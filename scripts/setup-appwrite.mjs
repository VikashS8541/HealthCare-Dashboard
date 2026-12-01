#!/usr/bin/env node
/**
 * Sets up the Appwrite backend for Carevia: database, tables, columns, indexes,
 * permissions, fictional seed data and the five demo users.
 *
 *   npm run appwrite:check     validate everything locally, NO network, NO key needed
 *   npm run appwrite:setup     create / update everything in your Appwrite project
 *
 * Flags: --reseed (overwrite seeded rows by id)   --reset-passwords (new passwords for demo users)
 *        --history-days=N (how many days of past appointments/invoices to load, default 30).
 *        Fewer rows = fewer database reads on Appwrite's free plan (500K reads a month).
 *
 * Reads .env.local (git-ignored):
 *   VITE_APPWRITE_ENDPOINT, VITE_APPWRITE_PROJECT_ID, VITE_APPWRITE_DATABASE_ID (default "carevia")
 *   APPWRITE_API_KEY   <- SECRET. Server key, only ever used by this script on your machine.
 *
 * The script is idempotent: running it again only adds what is missing.
 */
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer } from 'vite'

const args = new Set(process.argv.slice(2))
const DRY_RUN = args.has('--dry-run')
const RESEED = args.has('--reseed')
const RESET_PASSWORDS = args.has('--reset-passwords')
const ROOT = resolve(import.meta.dirname, '..')
const BATCH = 100

if (args.has('--help')) {
  console.log('Usage: node scripts/setup-appwrite.mjs [--dry-run] [--reseed] [--reset-passwords]')
  process.exit(0)
}

// ---- tiny .env reader (works on any Node version) ----
function loadEnvFile(name) {
  const file = resolve(ROOT, name)
  if (!existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line)
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^["']|["']$/g, '')
  }
}
loadEnvFile('.env.local')
loadEnvFile('.env')

const log = (message = '') => console.log(message)
const step = (message) => console.log(`\n== ${message}`)
const ok = (message) => console.log(`  ok  ${message}`)

// ---- load the app's own schema/seed through Vite (understands the "@/" alias) ----
const vite = await createServer({ root: ROOT, appType: 'custom', server: { middlewareMode: true }, logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const load = (path) => vite.ssrLoadModule(path)
const [{ getSeed }, { DEMO_TODAY }, { addDaysIso }, { TABLES, toRowData, validateEntity }, { permissionStrings, ROLE_LABELS }, { DEMO_USERS }] = await Promise.all([
  load('/src/data/index.js'),
  load('/src/constants/demo.js'),
  load('/src/utils/date.js'),
  load('/src/services/appwrite/schema.js'),
  load('/src/services/appwrite/access.js'),
  load('/src/features/auth/demoUsers.js'),
])
const full = getSeed()
const historyArg = process.argv.find((a) => a.startsWith('--history-days='))
const HISTORY_DAYS = historyArg ? Number(historyArg.split('=')[1]) : 30
const cutoff = addDaysIso(DEMO_TODAY, -HISTORY_DAYS)
const seed = {
  ...full,
  appointments: full.appointments.filter((a) => a.date >= cutoff),
  invoices: full.invoices.filter((i) => i.issueDate >= cutoff),
}
const tableKeys = Object.keys(TABLES)

// ---- 1. validate the seed against the schema (always runs) ----
step(`Checking seed data against the schema (appointments and invoices from ${cutoff} on)`)
let problems = 0
for (const table of tableKeys) {
  const rows = seed[table] ?? []
  const issues = []
  for (const row of rows) for (const issue of validateEntity(table, row)) issues.push(`${row.id}: ${issue}`)
  const ids = new Set(rows.map((r) => r.id))
  if (ids.size !== rows.length) issues.push('duplicate row ids')
  if (issues.length) {
    problems += issues.length
    console.error(`  FAIL ${table}: ${issues.slice(0, 5).join('; ')}${issues.length > 5 ? ` (+${issues.length - 5} more)` : ''}`)
  } else {
    ok(`${table}: ${rows.length} rows, ${TABLES[table].columns.length} columns, ${permissionStrings(table).length} permission rules`)
  }
}
if (problems) {
  await vite.close()
  console.error(`\n${problems} problem(s). Nothing was sent to Appwrite.`)
  process.exit(1)
}

if (DRY_RUN) {
  step('Dry run: permissions that would be applied')
  for (const table of tableKeys) log(`  ${table.padEnd(15)} ${permissionStrings(table).join(' ')}`)
  step('Dry run: demo users that would be created')
  for (const user of DEMO_USERS) log(`  ${user.name.padEnd(18)} label:${ROLE_LABELS[user.role]}`)
  await vite.close()
  log('\nAll checks passed. Nothing was sent to Appwrite.')
  process.exit(0)
}

// ---- 2. connect ----
const endpoint = process.env.VITE_APPWRITE_ENDPOINT
const projectId = process.env.VITE_APPWRITE_PROJECT_ID
const databaseId = process.env.VITE_APPWRITE_DATABASE_ID || 'carevia'
const apiKey = process.env.APPWRITE_API_KEY
const missing = [['VITE_APPWRITE_ENDPOINT', endpoint], ['VITE_APPWRITE_PROJECT_ID', projectId], ['APPWRITE_API_KEY', apiKey]].filter(([, v]) => !v).map(([k]) => k)
if (missing.length) {
  await vite.close()
  console.error(`\nMissing ${missing.join(', ')}. Add them to .env.local (see .env.example). Never commit that file.`)
  process.exit(1)
}

const { Client, Query, TablesDB, TablesDBIndexType, Users } = await import('node-appwrite')
const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey)
const tablesDB = new TablesDB(client)
const users = new Users(client)

const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const notFound = (error) => error?.code === 404

async function waitUntilAvailable(label, list) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const items = await list()
    const failed = items.find((item) => item.status === 'failed')
    if (failed) throw new Error(`${label} "${failed.key}" failed: ${failed.error ?? 'unknown error'}`)
    if (items.every((item) => item.status === 'available')) return
    await sleep(1000)
  }
  throw new Error(`Timed out waiting for ${label} to become available.`)
}

try {
  step(`Database "${databaseId}"`)
  try {
    await tablesDB.get({ databaseId })
    ok('exists')
  } catch (error) {
    if (!notFound(error)) throw error
    await tablesDB.create({ databaseId, name: 'Carevia' })
    ok('created')
  }

  for (const table of tableKeys) {
    step(`Table "${table}"`)
    const definition = TABLES[table]
    const permissions = permissionStrings(table)
    try {
      await tablesDB.getTable({ databaseId, tableId: table })
      await tablesDB.updateTable({ databaseId, tableId: table, name: definition.name, permissions, rowSecurity: false })
      ok('exists, permissions synced')
    } catch (error) {
      if (!notFound(error)) throw error
      await tablesDB.createTable({ databaseId, tableId: table, name: definition.name, permissions, rowSecurity: false })
      ok('created')
    }

    const existingColumns = new Set((await tablesDB.listColumns({ databaseId, tableId: table })).columns.map((c) => c.key))
    for (const column of definition.columns) {
      if (existingColumns.has(column.key)) continue
      const base = { databaseId, tableId: table, key: column.key, required: false }
      if (column.type === 'string') await tablesDB.createStringColumn({ ...base, size: column.size, array: Boolean(column.array) })
      else if (column.type === 'integer') await tablesDB.createIntegerColumn({ ...base, array: Boolean(column.array) })
      else if (column.type === 'boolean') await tablesDB.createBooleanColumn({ ...base, xdefault: false })
      else throw new Error(`Unsupported column type ${column.type}`)
    }
    await waitUntilAvailable('column', async () => (await tablesDB.listColumns({ databaseId, tableId: table })).columns)
    ok(`${definition.columns.length} columns ready`)

    const existingIndexes = new Set((await tablesDB.listIndexes({ databaseId, tableId: table })).indexes.map((i) => i.key))
    for (const index of definition.indexes) {
      if (existingIndexes.has(index.key)) continue
      await tablesDB.createIndex({ databaseId, tableId: table, key: index.key, type: TablesDBIndexType.Key, columns: index.columns })
    }
    if (definition.indexes.length) {
      await waitUntilAvailable('index', async () => (await tablesDB.listIndexes({ databaseId, tableId: table })).indexes)
      ok(`${definition.indexes.length} indexes ready`)
    }

    const current = (await tablesDB.listRows({ databaseId, tableId: table, queries: [Query.limit(1)] })).total
    if (current > 0 && !RESEED) {
      ok(`already has ${current} rows, seed skipped (use --reseed to overwrite)`)
      continue
    }
    const rows = seed[table].map((entity) => ({ $id: entity.id, ...toRowData(table, entity) }))
    for (let i = 0; i < rows.length; i += BATCH) {
      const batch = rows.slice(i, i + BATCH)
      if (RESEED) await tablesDB.upsertRows({ databaseId, tableId: table, rows: batch })
      else await tablesDB.createRows({ databaseId, tableId: table, rows: batch })
      process.stdout.write(`\r  ..  seeding ${table}: ${Math.min(i + BATCH, rows.length)}/${rows.length}`)
    }
    process.stdout.write('\n')
    ok(`seeded ${rows.length} rows`)
  }

  step('Demo users')
  const credentials = []
  for (const demo of DEMO_USERS) {
    const userId = `u_${demo.staffId.replace(/^s-/, '')}`
    const email = `${demo.name.replace(/^Dr\.\s+/, '').toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`
    const newPassword = randomBytes(12).toString('base64url')
    let created = false
    try {
      await users.get({ userId })
    } catch (error) {
      if (!notFound(error)) throw error
      await users.create({ userId, email, password: newPassword, name: demo.name })
      created = true
    }
    if (!created && RESET_PASSWORDS) await users.updatePassword({ userId, password: newPassword })
    await users.updateLabels({ userId, labels: [ROLE_LABELS[demo.role]] })
    await users.updatePrefs({ userId, prefs: { staffId: demo.staffId, title: demo.title } })
    if (created || RESET_PASSWORDS) credentials.push({ name: demo.name, role: ROLE_LABELS[demo.role], email, password: newPassword })
    ok(`${demo.name} (${ROLE_LABELS[demo.role]}) ${created ? 'created' : 'updated'}`)
  }

  if (credentials.length) {
    const file = resolve(ROOT, '.appwrite-demo-credentials.local.txt')
    writeFileSync(file, credentials.map((c) => `${c.name} [${c.role}]\n  email:    ${c.email}\n  password: ${c.password}\n`).join('\n'))
    step('New demo credentials')
    for (const c of credentials) log(`  ${c.name.padEnd(18)} ${c.email.padEnd(32)} ${c.password}`)
    log(`\n  Saved to ${file} (git-ignored). Keep it private; delete it when you have copied them.`)
  }

  log('\nDone. Next: set VITE_DATA_SOURCE=appwrite in .env.local and run npm run dev.')
} catch (error) {
  console.error(`\nSetup failed: ${error?.message ?? error}`)
  if (error?.code === 401) console.error('The API key was rejected or lacks scopes (needs databases, tables, columns, indexes, rows and users scopes).')
  process.exitCode = 1
} finally {
  await vite.close()
}
