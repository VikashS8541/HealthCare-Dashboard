import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import { toApiError } from './apiClient'
import { queryClient } from './queryClient'

describe('toApiError', () => {
  it('uses the server message when present', () => {
    const error = new AxiosError('fail', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 422,
      data: { message: 'Invalid MRN' },
    })
    expect(toApiError(error)).toEqual({ status: 422, message: 'Invalid MRN' })
  })

  it('reports a network error when there is no response', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK')
    expect(toApiError(error)).toEqual({ status: null, message: 'Network error. Please check your connection.' })
  })

  it('handles non-Axios errors', () => {
    expect(toApiError(new Error('boom'))).toEqual({ status: null, message: 'boom' })
  })
})

describe('queryClient', () => {
  it('has sensible defaults', () => {
    const { queries } = queryClient.getDefaultOptions()
    expect(queries).toMatchObject({ retry: 1, refetchOnWindowFocus: false })
  })
})
