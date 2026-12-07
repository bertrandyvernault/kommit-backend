import { Router } from 'express'

import { handleAuth } from '@/controllers/authController.js'
import { validateBody } from '@/middlewares/validateBody/validateBody.js'
import { signUpSchema } from '@/services/auth/signUpValidation/signUpValidation.js'

export const authRoutes = Router()

authRoutes.post('/sign-up/email', validateBody(signUpSchema), handleAuth)
authRoutes.all('/*splat', handleAuth)
