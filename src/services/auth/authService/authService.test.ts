import { describe, expect, it } from 'vitest'

import { runAuthRequest } from '@/services/auth/authService/authService.js'

// Formes relevées dans better-auth 1.7.29 (dist/api/routes/sign-in.mjs, session.mjs) :
// le signin renvoie `{ redirect, token, url, user }`, le get-session `{ session, user }`.
const user = { id: 'user-1', name: 'Marc', email: 'marc@x.com' }
const signInBody = { redirect: false, token: 'secret-token', url: undefined, user }
const getSessionBody = { session: { id: 'session-1', userId: 'user-1', token: 'secret-token' }, user }

const request = new Request('http://localhost:3000/api/auth/sign-in/email', { method: 'POST' })

const handlerReturning = (body: unknown, init: ResponseInit = {}) => async () => Response.json(body, init)

describe('runAuthRequest', () => {
  describe('le token de session ne sort jamais dans le JSON', () => {
    it('retire le token de la réponse du signin', async () => {
      const response = await runAuthRequest(handlerReturning(signInBody), request)

      expect(await response.json()).toEqual({ redirect: false, user })
    })

    it('retire le token de la session dans la réponse du get-session', async () => {
      const response = await runAuthRequest(handlerReturning(getSessionBody), request)

      expect(await response.json()).toEqual({ session: { id: 'session-1', userId: 'user-1' }, user })
    })

    it('laisse passer une session absente', async () => {
      const response = await runAuthRequest(handlerReturning(null), request)

      expect(await response.json()).toBeNull()
    })

    it('conserve le cookie de session posé par Better Auth', async () => {
      const headers = new Headers()
      headers.append('set-cookie', 'better-auth.session_token=abc; HttpOnly')
      const authHandler = async () => Response.json(signInBody, { headers })

      const response = await runAuthRequest(authHandler, request)

      expect(response.headers.getSetCookie()).toEqual(['better-auth.session_token=abc; HttpOnly'])
    })
  })
})
