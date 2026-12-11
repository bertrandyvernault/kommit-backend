import { env } from '@/config/env.js'

const localOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
]

const parseOrigins = (value: string | undefined): string[] =>
  (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

const configuredOrigins = parseOrigins(env.corsAllowedOrigins)

// Origins autorisées à appeler l'API depuis un navigateur (CORS et trustedOrigins de Better Auth).
export const allowedOrigins = configuredOrigins.length > 0 ? configuredOrigins : localOrigins
