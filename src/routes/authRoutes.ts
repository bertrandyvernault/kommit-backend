import { Router } from 'express'

import { handleAuth } from '@/controllers/authController.js'
import { validateBody } from '@/middlewares/validateBody/validateBody.js'
import { signUpSchema } from '@/services/auth/signUpValidation/signUpValidation.js'

export const authRoutes = Router()

authRoutes.post('/sign-up/email', validateBody(signUpSchema), handleAuth)
authRoutes.post('/sign-in/email', handleAuth)
authRoutes.post('/sign-out', handleAuth)
authRoutes.get('/get-session', handleAuth)
