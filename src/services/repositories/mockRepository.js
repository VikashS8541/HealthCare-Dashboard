// Local demo "database". Stores FICTIONAL demo entities in localStorage so edits
// survive a refresh. Never put passwords, tokens or real patient data here.
// This is the only place that touches localStorage for entity data.
import { getSeed } from '@/data'

const PREFIX = 'carevia.demo.v1.'
const memory = new Map()

const clone = (value) => JSON.parse(JSON.stringify(value))

function save(key, rows) {
  memory.set(key, rows)
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(rows))
  } catch {
    // Storage full or unavailable (private mode): keep working in memory.
  }
}

function readStored(key) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function load(key) {
  if (memory.has(key)) return memory.get(key)
  const stored = readStored(key)
  if (stored) {
    memory.set(key, stored)
    return stored
  }
  const seeded = clone(getSeed()[key])
  save(key, seeded)
  return seeded
}

let idCounter = 0
const newId = (key) => `${key}-${Date.now().toString(36)}${(idCounter += 1)}`

/** Same interface as the API repository, so the UI never knows which one it uses. */
export function createMockRepository(key) {
  return {
    async list() {
      return load(key)
    },
    async get(id) {
      const row = load(key).find((r) => r.id === id)
      if (!row) throw new Error('Record not found.')
      return row
    },
    async create(data) {
      const row = { ...data, id: data.id ?? newId(key) }
      save(key, [row, ...load(key)])
      return row
    },
    async update(id, changes) {
      let updated
      const rows = load(key).map((r) => {
        if (r.id !== id) return r
        updated = { ...r, ...changes }
        return updated
      })
      if (!updated) throw new Error('Record not found.')
      save(key, rows)
      return updated
    },
    async remove(id) {
      save(key, load(key).filter((r) => r.id !== id))
      return id
    },
  }
}

/** Forget every saved demo entity so the next load starts from the seed data. */
export function resetDemoData() {
  memory.clear()
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => window.localStorage.removeItem(k))
  } catch {
    // ignore
  }
}
