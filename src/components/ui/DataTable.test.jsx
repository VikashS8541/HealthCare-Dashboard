import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import DataTable from './DataTable'

const columns = [
  { id: 'name', header: 'Name', cell: ({ row }) => row.original.name },
  { id: 'age', header: 'Age', cell: ({ row }) => `${row.original.age} yrs` },
]
const data = [
  { id: '1', name: 'Ana', age: 52 },
  { id: '2', name: 'Marcus', age: 7 },
]

describe('DataTable', () => {
  it('renders headers and rows', () => {
    render(<DataTable columns={columns} data={data} />)
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Ana' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '7 yrs' })).toBeInTheDocument()
  })

  it('calls onRowClick with the row data', async () => {
    const onRowClick = vi.fn()
    render(<DataTable columns={columns} data={data} onRowClick={onRowClick} />)
    await userEvent.click(screen.getByText('Marcus'))
    expect(onRowClick).toHaveBeenCalledWith(data[1])
  })

  it('shows an empty state without rows', () => {
    render(<DataTable columns={columns} data={[]} emptyTitle="No patients" />)
    expect(screen.getByText('No patients')).toBeInTheDocument()
  })
})
