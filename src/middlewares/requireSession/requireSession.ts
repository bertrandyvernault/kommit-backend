import type { IncomingHttpHeaders } from 'node:http'

import type { NextFunction, Request, Response } from 'express'

import type { SessionUser } from '@/types/apiContract.js'

// Port : la lecture de la session à partir des en-têtes de la requête (Better Auth en vrai).
export type ReadSession = (headers: IncomingHttpHeaders) => Promise<{ user: SessionUser } | null>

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
