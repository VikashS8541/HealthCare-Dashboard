import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import Button from '@/components/ui/Button'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Select from '@/components/ui/Select'
import { useAudit } from '@/hooks/useAudit'
import { useToast } from '@/hooks/useToast'
import { assignRole, listAccounts, rejectAccount } from '@/services/appwrite/accountAdmin'

/**
 * Super Admin only (Appwrite mode). New sign-ups wait here until a role is chosen.
 * The role change itself is done by the "manage-users" Appwrite Function, which re-checks on the server
 * that the caller is a Super Admin.
 */
export default function AccountApprovals() {
  const toast = useToast()
  const audit = useAudit()
  const queryClient = useQueryClient()
  const [roles, setRoles] = useState({}) // userId -> chosen role
  const [toReject, setToReject] = useState(null)
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: listAccounts, staleTime: 15_000 })

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['accounts'] })
  const onError = (error) => toast.error(error.message)

  const approve = useMutation({
    mutationFn: ({ account, role }) => assignRole(account.id, role),
    onSuccess: async (_data, { account, role }) => {
      await audit('edited', `Approved the account of ${account.name} as ${accounts.data.assignable[role]}`)
      toast.success(`${account.name} approved`)
      refresh()
    },
    onError,
  })

  const reject = useMutation({
    mutationFn: (account) => rejectAccount(account.id),
    onSuccess: async (_data, account) => {
      await audit('edited', `Rejected the sign-up of ${account.name}`)
      toast.success('Sign-up rejected')
      setToReject(null)
      refresh()
    },
    onError,
  })

  const pending = accounts.data?.pending ?? []
  const roleOptions = Object.entries(accounts.data?.assignable ?? {}).map(([value, label]) => ({ value, label }))

  return (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-5 sm:p-6" aria-labelledby="pending-accounts">
      <div>
        <h2 id="pending-accounts" className="text-2xl font-semibold tracking-tight">
          New accounts{pending.length ? ` (${pending.length})` : ''}
        </h2>
        <p className="text-sm text-muted">People who signed up and are waiting for a role. Until you approve them they can see nothing.</p>
      </div>

      {accounts.isLoading && <p className="text-sm text-muted">Loading accounts…</p>}
      {accounts.isError && (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger-strong">
          {accounts.error.message}{' '}
          <button type="button" className="underline" onClick={() => accounts.refetch()}>
            Try again
          </button>
        </p>
      )}
      {accounts.isSuccess && pending.length === 0 && <p className="text-sm text-subtle">No accounts are waiting.</p>}

      <ul className="flex flex-col gap-3">
        {pending.map((account) => {
          const role = roles[account.id] ?? ''
          return (
            <li key={account.id} className="flex flex-col gap-3 rounded-2xl bg-shell p-4 lg:flex-row lg:items-end">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{account.name}</p>
                <p className="truncate text-[13px] text-muted">{account.email}</p>
              </div>
              <Select
                label="Role"
                className="lg:w-60"
                placeholder="Choose a role"
                options={roleOptions}
                value={role}
                onChange={(event) => setRoles((current) => ({ ...current, [account.id]: event.target.value }))}
              />
              <div className="flex gap-2">
                <Button variant="dark" disabled={!role || approve.isPending} onClick={() => approve.mutate({ account, role })}>
                  Approve
                </Button>
                <Button variant="secondary" disabled={reject.isPending} onClick={() => setToReject(account)}>
                  Reject
                </Button>
              </div>
            </li>
          )
        })}
      </ul>

      <ConfirmDialog
        open={Boolean(toReject)}
        title="Reject this sign-up?"
        message={`The account for ${toReject?.name} (${toReject?.email}) will be deleted. They can sign up again later.`}
        confirmLabel="Reject sign-up"
        loading={reject.isPending}
        onConfirm={() => reject.mutate(toReject)}
        onCancel={() => setToReject(null)}
      />
    </section>
  )
}
