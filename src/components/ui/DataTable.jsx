import { tableFeatures, useTable } from '@tanstack/react-table'
import EmptyState from './EmptyState'

// TanStack Table v9 is headless: it builds the header/row/cell model and we own
// the markup. Filtering, searching and paging happen upstream; this only renders.
const features = tableFeatures({})
const getRowId = (row) => row.id

/**
 * columns: [{ id, header, cell: ({ row }) => node }]  (define them outside the
 * component or with useMemo so they stay stable).
 */
export default function DataTable({ columns, data, onRowClick, emptyTitle = 'No results', emptyDescription, caption }) {
  const table = useTable({ features, columns, data, getRowId })

  if (data.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />

  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full min-w-[640px] border-separate border-spacing-y-1.5 text-left text-[14px]">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th key={header.id} scope="col" className="whitespace-nowrap px-4 pb-1 text-xs font-bold uppercase tracking-wide text-muted">
                  {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              className={`group even:bg-shell odd:bg-shell/50 ${onRowClick ? 'cursor-pointer hover:bg-accent-soft' : ''}`}
            >
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="px-4 py-3 align-middle first:rounded-l-2xl last:rounded-r-2xl">
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
