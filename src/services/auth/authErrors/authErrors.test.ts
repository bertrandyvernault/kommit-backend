import { describe, expect, it } from 'vitest'

import { toAuthApiError } from '@/services/auth/authErrors/authErrors.js'

// Formes relevées dans better-auth 1.7.29 (dist/api/routes/sign-up.mjs, sign-in.mjs) et
// better-call 1.4.6 (router.mjs, to-response.mjs) : une APIError sort en JSON
// `{ message, code }` avec son statut ; une erreur non-APIError sort en 500 au corps vide.
const signUpPath = '/api/auth/sign-up/email'
const signInPath = '/api/auth/sign-in/email'

const emailAlreadyUsedResponse = {
  path: signUpPath,
  status: 422,
  body: { code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL', message: 'User already exists. Use another email.' },
}
const invalidCredentialsResponse = {
  path: signInPath,
  status: 401,
  body: { code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' },
}
const crashResponse = { path: signInPath, status: 500, body: null }
const invalidEmailBody = { code: 'INVALID_EMAIL', message: 'Invalid email' }
const invalidEmailAtSignUpResponse = { path: signUpPath, status: 400, body: invalidEmailBody }
const invalidEmailAtSignInResponse = { path: signInPath, status: 400, body: invalidEmailBody }
// Forme relevée dans better-call 1.4.6 (dist/endpoint.mjs) : corps qui ne passe pas le schéma.
const invalidBodyResponse = {
  path: signUpPath,
  status: 400,
  body: { code: 'VALIDATION_ERROR', message: '[body.email] Invalid input' },
}
// Forme relevée dans better-auth 1.7.29 (dist/api/rate-limiter/index.mjs) : corps sans code.
const tooManyRequestsResponse = {
  path: signInPath,
  status: 429,
  body: { message: 'Too many requests. Please try again later.' },
}

describe('toAuthApiError', () => {
  describe('RM9 · email déjà utilisé', () => {
    it('ré-emballe le refus Better Auth en EMAIL_ALREADY_EXISTS avec le message du contrat', () => {
      const emailAlreadyExistsError = toAuthApiError(emailAlreadyUsedResponse)

      expect(emailAlreadyExistsError.error).toEqual({
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'Un compte avec cet email existe déjà',
      })
    })

    it('conserve le statut 4xx d\'origine : une erreur métier ne devient jamais un 500', () => {
      const emailAlreadyExistsError = toAuthApiError(emailAlreadyUsedResponse)

      expect(emailAlreadyExistsError.status).toBe(422)
    })
  })

  describe('RM13 · identifiants incorrects au signin', () => {
    it('ré-emballe le refus Better Auth en INVALID_CREDENTIALS', () => {
      const invalidCredentialsError = toAuthApiError(invalidCredentialsResponse)

      expect(invalidCredentialsError.error.code).toBe('INVALID_CREDENTIALS')
    })

    it('remplace le message anglais de Better Auth par un message non vide', () => {
      const invalidCredentialsError = toAuthApiError(invalidCredentialsResponse)

      expect(invalidCredentialsError.error.message).not.toBe('')
      expect(invalidCredentialsError.error.message).not.toBe(invalidCredentialsResponse.body.message)
    })

    it('conserve le statut 401 d\'origine', () => {
      const invalidCredentialsError = toAuthApiError(invalidCredentialsResponse)

      expect(invalidCredentialsError.status).toBe(401)
    })
  })

  describe('RM18, RM19 · panne : INTERNAL_ERROR, distinct des erreurs métier', () => {
    it('ré-emballe un 500 au corps vide en INTERNAL_ERROR, statut 500', () => {
      const internalError = toAuthApiError(crashResponse)

      expect(internalError).toEqual({
        status: 500,
        error: { code: 'INTERNAL_ERROR', message: expect.stringMatching(/\S/) },
      })
    })

    it('ne laisse passer ni le code ni le message bruts de Better Auth', () => {
      const internalError = toAuthApiError(tooManyRequestsResponse)

      expect(internalError.error).toEqual({ code: 'INTERNAL_ERROR', message: expect.stringMatching(/\S/) })
      expect(internalError.error.message).not.toBe(tooManyRequestsResponse.body.message)
    })

    it('donne à la panne un message distinct de celui des erreurs métier', () => {
      const internalError = toAuthApiError(crashResponse)
      const emailAlreadyExistsError = toAuthApiError(emailAlreadyUsedResponse)

      expect(internalError.error.message).not.toBe(emailAlreadyExistsError.error.message)
    })
  })

  describe('email mal formé', () => {
    it('au signup, ré-emballe INVALID_EMAIL en VALIDATION_ERROR avec un message qui nomme l\'email, statut 400', () => {
      const invalidEmailError = toAuthApiError(invalidEmailAtSignUpResponse)

      expect(invalidEmailError).toEqual({
        status: 400,
        error: { code: 'VALIDATION_ERROR', message: "L'email n'est pas valide" },
      })
    })

    it('au signin, répond exactement comme pour des identifiants incorrects (RM13)', () => {
      const invalidEmailError = toAuthApiError(invalidEmailAtSignInResponse)

      expect(invalidEmailError).toEqual(toAuthApiError(invalidCredentialsResponse))
    })
  })

  describe('refus Better Auth sans traduction dédiée : le statut 4xx est conservé', () => {
    it('ré-emballe un 400 non traduit en VALIDATION_ERROR, statut 400', () => {
      const validationError = toAuthApiError(invalidBodyResponse)

      expect(validationError).toEqual({
        status: 400,
        error: { code: 'VALIDATION_ERROR', message: expect.stringMatching(/\S/) },
      })
      expect(validationError.error.message).not.toBe(invalidBodyResponse.body.message)
    })

    it('ré-emballe le 429 de la limite de requêtes en INTERNAL_ERROR, statut 429', () => {
      const tooManyRequestsError = toAuthApiError(tooManyRequestsResponse)

      expect(tooManyRequestsError.status).toBe(429)
      expect(tooManyRequestsError.error.code).toBe('INTERNAL_ERROR')
    })
  })
})
