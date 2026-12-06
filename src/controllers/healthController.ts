import type { Request, Response } from 'express'

import { getHealth } from '@/services/health/healthService/healthService.js'

export const getHealthStatus = (_req: Request, res: Response) => {
  res.json(getHealth({ uptimeInSeconds: process.uptime(), now: new Date() }))
}
