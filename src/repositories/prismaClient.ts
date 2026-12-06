import { PrismaPg } from '@prisma/adapter-pg'

import { env } from '@/config/env.js'
import { PrismaClient } from '@/repositories/generated/prisma/client.js'

// Sans délai max, une base injoignable fait attendre la requête indéfiniment.
const adapter = new PrismaPg({ connectionString: env.databaseUrl, connectionTimeoutMillis: 5000 })

export const prisma = new PrismaClient({ adapter })
