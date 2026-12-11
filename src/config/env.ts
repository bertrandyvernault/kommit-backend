import { existsSync, readFileSync } from 'node:fs'

// En local, les variables viennent de .env. En CI / prod, de l'environnement.
if (existsSync('.env')) process.loadEnvFile()

// package.json est à 2 niveaux au-dessus, depuis src/config/ comme depuis dist/config/.
const packageJson = JSON.parse(
  readFileSync(new URL('../../package.json', import.meta.url), 'utf-8'),
) as { name: string; version: string }

const requireEnv = (name: string): string => {
  const value = process.env[name]
  if (!value) throw new Error(`Variable d'environnement manquante : ${name}`)
  return value
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: requireEnv('DATABASE_URL'),
  betterAuthSecret: requireEnv('BETTER_AUTH_SECRET'),
  betterAuthUrl: requireEnv('BETTER_AUTH_URL'),
  corsAllowedOrigins: process.env.CORS_ALLOWED_ORIGINS,
  serviceName: packageJson.name,
  serviceVersion: packageJson.version,
}
