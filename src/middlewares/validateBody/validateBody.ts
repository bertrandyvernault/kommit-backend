import type { NextFunction, Request, Response } from 'express'
import type { ZodType } from 'zod'

// Stub test-first : ne fait rien, à remplacer par la validation d'entrée du ticket KOM-06.
export const validateBody =
  (_schema: ZodType) =>
  (_req: Request, _res: Response, _next: NextFunction): void => {}
