import type { Request, Response } from 'express'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { errorHandler } from '@/middlewares/errorHandler/errorHandler.js'

const createFakeResponse = () => {
  const fakeResponse = {
    statusCode: undefined as number | undefined,
    body: undefined as unknown,
    locals: {},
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

const fakeRequest = {} as Request

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('errorHandler', () => {
  describe('RM18, RM19 · panne : INTERNAL_ERROR, jamais d\'erreur brute', () => {
    it('répond 500 INTERNAL_ERROR avec un message pour une erreur inattendue', () => {
      const unexpectedError = new Error('connect ECONNREFUSED 127.0.0.1:5432')
      const response = createFakeResponse()

      errorHandler(unexpectedError, fakeRequest, response as unknown as Response, () => {})

      expect(response.statusCode).toBe(500)
      expect(response.body).toEqual({ code: 'INTERNAL_ERROR', message: expect.stringMatching(/\S/) })
    })

    it('ne renvoie pas le message brut de l\'erreur', () => {
      const unexpectedError = new Error('connect ECONNREFUSED 127.0.0.1:5432')
      const response = createFakeResponse()

      errorHandler(unexpectedError, fakeRequest, response as unknown as Response, () => {})

      expect(JSON.stringify(response.body)).not.toContain('ECONNREFUSED')
    })

    it('répond 500 INTERNAL_ERROR pour un timeout', () => {
      const timeoutError = new DOMException('The operation was aborted due to timeout', 'TimeoutError')
      const response = createFakeResponse()

      errorHandler(timeoutError, fakeRequest, response as unknown as Response, () => {})

      expect(response.statusCode).toBe(500)
      expect(response.body).toEqual({ code: 'INTERNAL_ERROR', message: expect.stringMatching(/\S/) })
    })

    it('répond 500 INTERNAL_ERROR quand ce qui est levé n\'est pas une Error', () => {
      const thrownString = 'boom'
      const response = createFakeResponse()

      errorHandler(thrownString, fakeRequest, response as unknown as Response, () => {})

      expect(response.statusCode).toBe(500)
      expect(response.body).toEqual({ code: 'INTERNAL_ERROR', message: expect.stringMatching(/\S/) })
    })
  })

  describe('corps JSON mal formé : VALIDATION_ERROR, pas une panne', () => {
    it('répond 400 VALIDATION_ERROR quand express.json() ne peut pas lire le corps', () => {
      const jsonParseError = Object.assign(new SyntaxError('Unexpected token } in JSON'), {
        type: 'entity.parse.failed',
        status: 400,
      })
      const response = createFakeResponse()

      errorHandler(jsonParseError, fakeRequest, response as unknown as Response, () => {})

      expect(response.statusCode).toBe(400)
      expect(response.body).toEqual({ code: 'VALIDATION_ERROR', message: expect.stringMatching(/\S/) })
    })
  })
})
