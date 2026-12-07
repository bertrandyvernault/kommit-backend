import type { NextFunction, Request, Response } from 'express'

import type { ReadSession } from '@/services/auth/authService/authService.js'
import type { SessionUser } from '@/types/apiContract.js'

export const requireSession =
  (readSession: ReadSession) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const session = await readSession(req.headers)
    // Le contrat n'a pas de code pour « non authentifié » : 401 sans ApiError.
    if (!session) {
      res.status(401).json(null)
      return
    }
    const { id, name, email } = session.user
    const sessionUser: SessionUser = { id, name, email }
    res.locals.sessionUser = sessionUser
    next()
  }
