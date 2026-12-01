import { useQueryClient } from '@tanstack/react-query'
import { repositories } from '@/services/repositories'
import * as entities from './useEntities'

const SETTINGS_ID = 'app'
const FALLBACK = { id: SETTINGS_ID, clinicName: 'Northfield Medical', accent: '11 127 69', twoStep: true, autoSignOut: true, breakGlass: true }

/** The single app-settings record plus a save() helper. */
export function useSettings() {
  const { data } = entities.settings.useList()
  const queryClient = useQueryClient()
  const current = data?.find((s) => s.id === SETTINGS_ID) ?? FALLBACK

  const save = async (changes) => {
    await repositories.settings.update(SETTINGS_ID, changes)
    await queryClient.invalidateQueries({ queryKey: ['settings'] })
  }

  return { settings: current, save }
}
