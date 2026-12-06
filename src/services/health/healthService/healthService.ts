export type ProcessState = {
  uptimeInSeconds: number
  now: Date
}

export type Health = {
  status: 'ok'
  uptime: number
  timestamp: string
}

export const getHealth = ({ uptimeInSeconds, now }: ProcessState): Health => ({
  status: 'ok',
  uptime: uptimeInSeconds,
  timestamp: now.toISOString(),
})
