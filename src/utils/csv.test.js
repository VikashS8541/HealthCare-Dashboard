import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'

describe('toCsv', () => {
  const columns = [
    { header: 'Name', value: (r) => r.name },
    { header: 'Note', value: (r) => r.note },
  ]

  it('quotes commas and quotes', () => {
    expect(toCsv([{ name: 'Ana, P.', note: 'said "hi"' }], columns)).toBe('Name,Note\n"Ana, P.","said ""hi"""')
  })

  it('neutralises spreadsheet formulas', () => {
    expect(toCsv([{ name: '=SUM(A1)', note: 'ok' }], columns)).toBe("Name,Note\n'=SUM(A1),ok")
  })
})
