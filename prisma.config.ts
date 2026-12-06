import { existsSync } from 'node:fs'

import { defineConfig } from 'prisma/config'

// Prisma ne charge pas .env tout seul. En CI / prod, DATABASE_URL vient de l'environnement.
if (existsSync('.env')) process.loadEnvFile()

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  // Le CLI (migrations) passe par la connexion directe, pas par le pooler Neon.
  datasource: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
  },
})
