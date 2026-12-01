import { useState } from 'react'

/**
 * Client-side paging. Pass a `resetKey` (e.g. the joined filter values): when it
 * changes the list jumps back to page 1 without needing an effect.
 */
export function usePagination(items, pageSize = 8, resetKey = '') {
  const [state, setState] = useState({ page: 1, key: resetKey })
  const total = items.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = state.key === resetKey ? Math.min(state.page, pageCount) : 1

  return {
    page,
    pageCount,
    total,
    pageSize,
    pageItems: items.slice((page - 1) * pageSize, page * pageSize),
    setPage: (next) => setState({ page: next, key: resetKey }),
  }
}
