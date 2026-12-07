import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { errorHandler } from '@/middlewares/errorHandler/errorHandler.js'
import { validateBody } from '@/middlewares/validateBody/validateBody.js'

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
// next() ou levée (même en async) part dans errorHandler. Le test reste ainsi
// indépendant de la façon dont le middleware refuse.
const runMiddleware = async (middleware: RequestHandler, body: unknown) => {
  const request = { body } as Request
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

const nameSchema = z.object({ name: z.string().trim().min(1) })

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('validateBody', () => {
  describe('RM10, RM11, RM20 · une saisie refusée par le schéma sort en VALIDATION_ERROR', () => {
    it('répond 400 VALIDATION_ERROR avec un message quand le corps est invalide', async () => {
      const invalidBody = { name: '   ' }

      const { response, passedThrough } = await runMiddleware(validateBody(nameSchema), invalidBody)

      expect(response.statusCode).toBe(400)
      expect(response.body).toEqual({ code: 'VALIDATION_ERROR', message: expect.stringMatching(/\S/) })
      expect(passedThrough).toBe(false)
    })

    it('répond 400 VALIDATION_ERROR quand le champ attendu est absent', async () => {
      const bodyWithoutName = {}

      const { response, passedThrough } = await runMiddleware(validateBody(nameSchema), bodyWithoutName)

      expect(response.statusCode).toBe(400)
      expect(response.body).toEqual({ code: 'VALIDATION_ERROR', message: expect.stringMatching(/\S/) })
      expect(passedThrough).toBe(false)
    })

    it('laisse passer la requête sans rien répondre quand le corps est valide', async () => {
      const validBody = { name: 'marc' }

      const { response, passedThrough } = await runMiddleware(validateBody(nameSchema), validBody)

      expect(passedThrough).toBe(true)
      expect(response.statusCode).toBeUndefined()
    })
  })
})
