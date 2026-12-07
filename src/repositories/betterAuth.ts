import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { APIError } from 'better-auth/api'
import { fromNodeHeaders } from 'better-auth/node'

import { allowedOrigins } from '@/config/cors.js'
import { env } from '@/config/env.js'
import type { ReadSession } from '@/middlewares/requireSession/requireSession.js'
import { Prisma } from '@/repositories/generated/prisma/client.js'
import { prisma } from '@/repositories/prismaClient.js'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/services/auth/signUpValidation/signUpValidation.js'

// Vérifié dans better-auth 1.7.29 (dist/api/routes/sign-up.mjs) : quand 2 signups sur le même
// email passent tous les 2 le contrôle d'existence, la violation UNIQUE du 2e est avalée en
// 422 FAILED_TO_CREATE_USER. Better Auth relance en revanche telle quelle toute APIError :
// on convertit donc le P2002 en son erreur « email déjà pris » avant qu'il ne l'atteigne.
const prismaForBetterAuth = prisma.$extends({
  query: {
    user: {
      async create({ args, query }) {
        try {
          return await query(args)
        } catch (error) {
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            throw new APIError('UNPROCESSABLE_ENTITY', {
              code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
              message: 'User already exists. Use another email.',
            })
          }
          throw error
        }
      },
    },
  },
})

export const auth = betterAuth({
  database: prismaAdapter(prismaForBetterAuth, { provider: 'postgresql' }),
  secret: env.betterAuthSecret,
  baseURL: env.betterAuthUrl,
  basePath: '/api/auth',
  trustedOrigins: allowedOrigins,
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
  },
})

export const readSession: ReadSession = (headers) => auth.api.getSession({ headers: fromNodeHeaders(headers) })
