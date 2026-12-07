import type { ApiError } from '@/types/apiContract.js'

// Réponse d'erreur telle que Better Auth l'écrit : statut HTTP + corps JSON parsé
// (`{ code, message }` pour une APIError, `null` quand le corps est vide).
export type BetterAuthErrorResponse = {
  status: number
  body: unknown
}

export type MappedApiError = {
  status: number
  error: ApiError
}

// Stub test-first : à remplacer par le ré-emballage des erreurs du ticket KOM-06.
export const toAuthApiError = (_response: BetterAuthErrorResponse): MappedApiError => ({
  status: 0,
  error: { code: 'INTERNAL_ERROR', message: '' },
})
