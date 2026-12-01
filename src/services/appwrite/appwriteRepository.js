import { fromRow, toRowData } from './schema'

const sdk = () => import('./client')
const DENIED = [401, 403]
const FIRST_PAGE = 500
const PARALLEL_PAGES = 6

/**
 * Repository with the same interface as the mock and REST ones, backed by Appwrite.
 * - list() returns [] when Appwrite says "not allowed" (401/403): the role simply may not read that
 *   table, and the UI already hides those screens. Writes still throw so forms can show the error.
 */
export function createAppwriteRepository(table) {
  return {
    async list() {
      const { tablesDB, DATABASE_ID, Query } = await sdk()
      const fetchPage = (extra) =>
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: table, queries: [Query.orderAsc('$id'), ...extra] })

      try {
        const first = await fetchPage([Query.limit(FIRST_PAGE)])
        const rows = [...first.rows]
        // The server may cap the page size, so continue by the size it actually returned.
        const size = first.rows.length
        const offsets = []
        for (let offset = size; size > 0 && offset < first.total; offset += size) offsets.push(offset)
        for (let i = 0; i < offsets.length; i += PARALLEL_PAGES) {
          const pages = await Promise.all(
            offsets.slice(i, i + PARALLEL_PAGES).map((offset) => fetchPage([Query.limit(size), Query.offset(offset)])),
          )
          pages.forEach((page) => rows.push(...page.rows))
        }
        return rows.map((row) => fromRow(table, row))
      } catch (error) {
        if (DENIED.includes(error?.code)) return []
        throw error
      }
    },

    async get(id) {
      const { tablesDB, DATABASE_ID } = await sdk()
      return fromRow(table, await tablesDB.getRow({ databaseId: DATABASE_ID, tableId: table, rowId: id }))
    },

    async create(entity) {
      const { tablesDB, DATABASE_ID, ID } = await sdk()
      const row = await tablesDB.createRow({
        databaseId: DATABASE_ID,
        tableId: table,
        rowId: entity.id ?? ID.unique(),
        data: toRowData(table, entity),
      })
      return fromRow(table, row)
    },

    async update(id, changes) {
      const { tablesDB, DATABASE_ID } = await sdk()
      const row = await tablesDB.updateRow({ databaseId: DATABASE_ID, tableId: table, rowId: id, data: toRowData(table, changes) })
      return fromRow(table, row)
    },

    async remove(id) {
      const { tablesDB, DATABASE_ID } = await sdk()
      await tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId: table, rowId: id })
      return id
    },
  }
}
