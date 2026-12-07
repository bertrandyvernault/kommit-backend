import { toAuthApiError } from '@/services/auth/authErrors/authErrors.js'

export type AuthHandler = (request: Request) => Promise<Response>

const readJsonBody = async (response: Response): Promise<unknown> => {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

// On intercepte la RÉPONSE, pas une exception : sur un refus métier, Better Auth ne lève
// rien, il écrit lui-même sa réponse d'erreur.
export const runAuthRequest = async (authHandler: AuthHandler, request: Request): Promise<Response> => {
  const response = await authHandler(request)
  if (response.status < 400) return response

  const { status, error } = toAuthApiError({ status: response.status, body: await readJsonBody(response) })
  return Response.json(error, { status })
}
