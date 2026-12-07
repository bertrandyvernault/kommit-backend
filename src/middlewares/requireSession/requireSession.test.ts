import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { errorHandler } from '@/middlewares/errorHandler/errorHandler.js'
import { requireSession } from '@/middlewares/requireSession/requireSession.js'

const createFakeResponse = () => {
  const fakeResponse = {
    statusCode: undefined as number | undefined,
    body: undefined as unknown,
    locals: {} as Record<string, unknown>,
    status(code: number) {
      fakeResponse.statusCode = code
      return fakeResponse
    },
    json(body: unknown) {
      fakeResponse.body = body
      return fakeResponse
    },
  }
  return fakeResponse
}

// Fait passer la requête dans le middleware comme Express 5 : une erreur passée à
// next() ou levée (même en async) part dans errorHandler.
const runMiddleware = async (middleware: RequestHandler) => {
  const request = { headers: {} } as Request
  const response = createFakeResponse()
  let passedThrough = false
  const next: NextFunction = (error?: unknown) => {
    if (error === undefined) passedThrough = true
    else errorHandler(error, request, response as unknown as Response, () => {})
  }
  try {
    await middleware(request, response as unknown as Response, next)
  } catch (error) {
    errorHandler(error, request, response as unknown as Response, () => {})
  }
  return { response, passedThrough }
}

// Forme relevée dans better-auth 1.7.29 (dist/api/routes/session.mjs) : getSession
// renvoie `null` sans session, sinon `{ session, user }`.
const betterAuthSession = {
  session: {
    id: 'session-1',
    userId: 'user-1',
    token: 'token-1',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
  },
  user: {
    id: 'user-1',
    name: 'Marc',
    email: 'marc@x.com',
    emailVerified: false,
    image: null,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
  },
}

const readSessionMock = vi.fn()

beforeEach(() => {
  readSessionMock.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('requireSession', () => {
  describe('RM2 · route protégée appelée sans session : 401', () => {
    it('répond 401 quand il n\'y a pas de session', async () => {
      readSessionMock.mockResolvedValue(null)

      const { response, passedThrough } = await runMiddleware(requireSession(readSessionMock))

      expect(response.statusCode).toBe(401)
      expect(passedThrough).toBe(false)
    })

    it('laisse passer la requête sans rien répondre quand une session existe', async () => {
      readSessionMock.mockResolvedValue(betterAuthSession)

      const { response, passedThrough } = await runMiddleware(requireSession(readSessionMock))

      expect(passedThrough).toBe(true)
      expect(response.statusCode).toBeUndefined()
    })
  })

  describe('RM18, RM19 · panne pendant la lecture de session : INTERNAL_ERROR, pas un 401', () => {
    it('répond 500 INTERNAL_ERROR quand la lecture de la session échoue', async () => {
      readSessionMock.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:5432'))

      const { response } = await runMiddleware(requireSession(readSessionMock))

      expect(response.statusCode).toBe(500)
      expect(response.body).toEqual({ code: 'INTERNAL_ERROR', message: expect.stringMatching(/\S/) })
    })
  })
})
