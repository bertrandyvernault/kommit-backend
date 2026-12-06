import type { Request, Response } from 'express'

import { env } from '@/config/env.js'
import { getApiInfo } from '@/services/root/rootService/rootService.js'

export const getRoot = (_req: Request, res: Response) => {
  res.json(getApiInfo({ name: env.serviceName, version: env.serviceVersion }))
}
