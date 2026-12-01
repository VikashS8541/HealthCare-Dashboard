import { apiClient } from '@/services/apiClient'

/**
 * Real-backend repository with the same interface as the mock one.
 * Enabled with VITE_DATA_SOURCE=api. The backend must enforce authorization
 * for every request; nothing here can do that.
 */
export function createApiRepository(endpoint) {
  return {
    list: async () => (await apiClient.get(endpoint)).data,
    get: async (id) => (await apiClient.get(`${endpoint}/${id}`)).data,
    create: async (data) => (await apiClient.post(endpoint, data)).data,
    update: async (id, changes) => (await apiClient.patch(`${endpoint}/${id}`, changes)).data,
    remove: async (id) => {
      await apiClient.delete(`${endpoint}/${id}`)
      return id
    },
  }
}
