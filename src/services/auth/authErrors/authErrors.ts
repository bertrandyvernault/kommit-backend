import { internalApiError, invalidInputApiError } from '@/services/errors/apiErrors.js'
import type { ApiError } from '@/types/apiContract.js'

// Réponse d'erreur telle que Better Auth l'écrit : statut HTTP + corps JSON parsé
// (`{ code, message }` pour une APIError, `null` quand le corps est vide).
export type BetterAuthErrorResponse = {
  path: string
  status: number
  body: unknown
}

export type MappedApiError = {
  status: number
  error: ApiError
}

const invalidCredentialsApiError: ApiError = { code: 'INVALID_CREDENTIALS', message: 'Email ou mot de passe incorrect' }

const authErrorsByBetterAuthCode = new Map<string, ApiError>([
  [
    'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
    { code: 'EMAIL_ALREADY_EXISTS', message: 'Un compte avec cet email existe déjà' },
  ],
  ['INVALID_EMAIL_OR_PASSWORD', invalidCredentialsApiError],
  ['INVALID_EMAIL', { code: 'VALIDATION_ERROR', message: "L'email n'est pas valide" }],
])

// Au signin, un email mal formé reçoit la même réponse qu'un mauvais identifiant (RM13).
// Better Auth renvoie INVALID_EMAIL au signin comme au signup : seul le chemin les distingue.
const signInErrorsByBetterAuthCode = new Map<string, MappedApiError>([
  ['INVALID_EMAIL', { status: 401, error: invalidCredentialsApiError }],
])

const isSignIn = (path: string) => path.endsWith('/sign-in/email')

const readBetterAuthCode = (body: unknown): string | undefined =>
  typeof body === 'object' && body !== null && 'code' in body && typeof body.code === 'string'
    ? body.code
    : undefined

export const toAuthApiError = ({ path, status, body }: BetterAuthErrorResponse): MappedApiError => {
  const betterAuthCode = readBetterAuthCode(body)
  const authError = betterAuthCode === undefined ? undefined : authErrorsByBetterAuthCode.get(betterAuthCode)
  const signInError =
    betterAuthCode === undefined || !isSignIn(path) ? undefined : signInErrorsByBetterAuthCode.get(betterAuthCode)

  if (status >= 500) return { status: 500, error: internalApiError }
  if (signInError) return signInError
  // Le statut d'origine est conservé : une erreur métier reste un 4xx, elle ne devient jamais un 500 (RM9).
  if (authError) return { status, error: authError }
  // Un 400 non traduit est une saisie refusée par Better Auth (corps invalide).
  if (status === 400) return { status, error: invalidInputApiError }
  // Les autres 4xx (dont le 429 de la limite de requêtes) n'ont pas de code dans le contrat.
  return { status, error: internalApiError }
}
