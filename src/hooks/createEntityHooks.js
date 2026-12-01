import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

/**
 * Builds list/create/update/remove hooks for one repository.
 * Every mutation invalidates the entity's cache so all screens refresh.
 */
export function createEntityHooks(key, repository) {
  const useList = () => useQuery({ queryKey: [key], queryFn: () => repository.list() })

  const useInvalidatingMutation = (mutationFn) => {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: [key] }),
    })
  }

  const useCreate = () => useInvalidatingMutation((data) => repository.create(data))
  const useUpdate = () => useInvalidatingMutation(({ id, changes }) => repository.update(id, changes))
  const useRemove = () => useInvalidatingMutation((id) => repository.remove(id))

  return { useList, useCreate, useUpdate, useRemove }
}
