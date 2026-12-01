import { describe, expect, it } from 'vitest'
import { getSeed } from '@/data'
import { TABLES, fromRow, toRowData, validateEntity } from './schema'

const seed = getSeed()

describe('Appwrite schema serialisation', () => {
  it('turns nested data into JSON text and drops the id', () => {
    const invoice = seed.invoices[0]
    const data = toRowData('invoices', invoice)
    expect(data.id).toBeUndefined()
    expect(typeof data.items).toBe('string')
    expect(JSON.parse(data.items)).toEqual(invoice.items)
  })

  it('supports partial updates and ignores undefined values', () => {
    expect(toRowData('appointments', { status: 'cancelled', notes: undefined })).toEqual({ status: 'cancelled' })
  })

  it('rejects a field that has no column (Appwrite would reject it too)', () => {
    expect(() => toRowData('patients', { name: 'X', nickname: 'Y' })).toThrow(/not a column/)
  })

  it('round-trips every kind of seed row without losing data', () => {
    for (const table of Object.keys(TABLES)) {
      for (const entity of seed[table].slice(0, 25)) {
        const row = { $id: entity.id, $createdAt: 'x', $permissions: [], ...toRowData(table, entity) }
        expect(fromRow(table, row)).toMatchObject(entity)
      }
    }
  })

  it('gives safe defaults for empty Appwrite values', () => {
    const invoice = fromRow('invoices', { $id: 'INV-1', items: null, payments: null, voided: null })
    expect(invoice).toMatchObject({ id: 'INV-1', items: [], payments: [], voided: false })
    expect(fromRow('staff', { $id: 's-1', shiftDays: null }).shiftDays).toEqual([])
  })
})

describe('validateEntity', () => {
  it('accepts every seed row (so the setup script cannot fail on data)', () => {
    for (const table of Object.keys(TABLES)) {
      for (const entity of seed[table]) expect(validateEntity(table, entity), `${table} ${entity.id}`).toEqual([])
    }
  })

  it('reports too-long text, unknown columns and invalid ids', () => {
    expect(validateEntity('patients', { id: 'p-1', gender: 'Female' })).toEqual([expect.stringContaining('"gender" is 6 characters (limit 1)')])
    expect(validateEntity('patients', { id: 'p-1', shoeSize: 9 })).toEqual(['unknown column "shoeSize"'])
    expect(validateEntity('patients', { id: '-bad id' })).toEqual([expect.stringContaining('invalid row id')])
  })
})
