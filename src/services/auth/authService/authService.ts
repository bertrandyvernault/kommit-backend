import type { IncomingHttpHeaders } from 'node:http'

import { toAuthApiError } from '@/services/auth/authErrors/authErrors.js'
import type { SessionUser } from '@/types/apiContract.js'

export type AuthHandler = (request: Request) => Promise<Response>

// Port : la lecture de la session à partir des en-têtes de la requête (Better Auth en vrai).
export type ReadSession = (headers: IncomingHttpHeaders) => Promise<{ user: SessionUser } | null>

const readJsonBody = async (response: Response): Promise<unknown> => {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

// Better Auth renvoie le token de session dans le JSON (`token` au signup/signin,
// `session.token` au get-session) : le laisser passer le rendrait lisible par du JS,
// alors que le cookie httpOnly existe pour l'empêcher.
const withoutSessionToken = (body: unknown): unknown => {
  if (!isObject(body)) return body
  const { token: _token, ...bodyWithoutToken } = body
  if (!isObject(bodyWithoutToken.session)) return bodyWithoutToken
  const { token: _sessionToken, ...sessionWithoutToken } = bodyWithoutToken.session
  return { ...bodyWithoutToken, session: sessionWithoutToken }
}

const isJson = (response: Response) => response.headers.get('content-type')?.includes('application/json') ?? false

// On intercepte la RÉPONSE, pas une exception : sur un refus métier, Better Auth ne lève
// rien, il écrit lui-même sa réponse d'erreur.
export const runAuthRequest = async (authHandler: AuthHandler, request: Request): Promise<Response> => {
  const response = await authHandler(request)

  if (response.status >= 400) {
    const { status, error } = toAuthApiError({
      path: new URL(request.url).pathname,
      status: response.status,
      body: await readJsonBody(response),
    })
    return Response.json(error, { status })
  }

  if (!isJson(response)) return response
  const headers = new Headers(response.headers)
  headers.delete('content-length')
  const body = withoutSessionToken(await readJsonBody(response))
  return new Response(JSON.stringify(body), { status: response.status, headers })
}
