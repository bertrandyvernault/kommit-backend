import type { IncomingHttpHeaders } from 'node:http'

import type { NextFunction, Request, Response } from 'express'

import type { SessionUser } from '@/types/apiContract.js'

// Port : la lecture de la session à partir des en-têtes de la requête (Better Auth en vrai).
export type ReadSession = (headers: IncomingHttpHeaders) => Promise<{ user: SessionUser } | null>

// Stub test-first : ne fait rien, à remplacer par la protection de route du ticket KOM-06.
export const requireSession =
  (_readSession: ReadSession) =>
  async (_req: Request, _res: Response, _next: NextFunction): Promise<void> => {}
