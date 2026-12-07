import type { NextFunction, Request, Response } from 'express'
import type { ZodType } from 'zod'

import { invalidInputApiError } from '@/services/errors/apiErrors.js'
import type { ApiError } from '@/types/apiContract.js'

export const validateBody =
  (schema: ZodType) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const parsedBody = schema.safeParse(req.body)
    if (!parsedBody.success) {
      const validationError: ApiError = {
        code: 'VALIDATION_ERROR',
        message: parsedBody.error.issues[0]?.message ?? invalidInputApiError.message,
      }
      res.status(400).json(validationError)
      return
    }
    res.locals.body = parsedBody.data
    next()
  }
