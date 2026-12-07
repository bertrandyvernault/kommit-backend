import type { NextFunction, Request, Response } from 'express'

import { internalApiError, invalidInputApiError } from '@/services/errors/apiErrors.js'

// `express.json()` signale un corps illisible par une erreur au `type` `entity.parse.failed` (body-parser).
const isJsonParseError = (error: unknown) =>
  typeof error === 'object' && error !== null && 'type' in error && error.type === 'entity.parse.failed'

export const errorHandler = (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (isJsonParseError(error)) {
    res.status(400).json(invalidInputApiError)
    return
  }
  console.error(error)
  res.status(500).json(internalApiError)
}
