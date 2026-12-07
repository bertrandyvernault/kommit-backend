import type { Request, Response } from 'express'
import { fromNodeHeaders } from 'better-auth/node'

import { env } from '@/config/env.js'
import { auth } from '@/repositories/betterAuth.js'
import { runAuthRequest } from '@/services/auth/authService/authService.js'

const toWebRequest = (req: Request, res: Response): globalThis.Request => {
  const headers = fromNodeHeaders(req.headers)
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
  // Le corps est re-sérialisé : l'ancienne longueur ne correspond plus.
  headers.delete('content-length')
  return new globalThis.Request(new URL(req.originalUrl, env.betterAuthUrl), {
    method: req.method,
    headers,
    // Le corps validé par validateBody (email normalisé, RM21) remplace le corps brut.
    body: hasBody ? JSON.stringify(res.locals.body ?? req.body ?? {}) : undefined,
  })
}

export const handleAuth = async (req: Request, res: Response) => {
  const response = await runAuthRequest(auth.handler, toWebRequest(req, res))

  res.status(response.status)
  response.headers.forEach((value, key) => {
    if (key !== 'set-cookie') res.setHeader(key, value)
  })
  const cookies = response.headers.getSetCookie()
  if (cookies.length > 0) res.setHeader('set-cookie', cookies)
  res.send(Buffer.from(await response.arrayBuffer()))
}
