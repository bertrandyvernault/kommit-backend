import type { Request, Response } from 'express'

export const getMe = (_req: Request, res: Response) => {
  res.json(res.locals.sessionUser)
}
