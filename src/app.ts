import cors from 'cors'
import express from 'express'

import { allowedOrigins } from '@/config/cors.js'
import { errorHandler } from '@/middlewares/errorHandler/errorHandler.js'
import { notFound } from '@/middlewares/notFound.js'
import { routes } from '@/routes/index.js'

export const app = express()

app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(express.json())
app.use(routes)
app.use(notFound)
app.use(errorHandler)
