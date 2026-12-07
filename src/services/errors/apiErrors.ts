import type { ApiError } from '@/types/apiContract.js'

export const internalApiError: ApiError = {
  code: 'INTERNAL_ERROR',
  message: 'Une erreur est survenue, réessaie dans un instant',
}
