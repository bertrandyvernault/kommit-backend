import { Router } from 'express'

import { getMe } from '@/controllers/meController.js'
import { requireSession } from '@/middlewares/requireSession/requireSession.js'
import { readSession } from '@/repositories/betterAuth.js'

export const meRoutes = Router()

meRoutes.get('/', requireSession(readSession), getMe)
