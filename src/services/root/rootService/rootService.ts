export type ServiceIdentity = {
  name: string
  version: string
}

export type Endpoint = {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'ALL'
  path: string
  description: string
}

export type ApiInfo = ServiceIdentity & {
  endpoints: Endpoint[]
}

const endpoints: Endpoint[] = [
  {
    method: 'GET',
    path: '/',
    description: "Point d'entrée de l'API : nom, version et liste des endpoints.",
  },
  {
    method: 'GET',
    path: '/health',
    description: 'État du process : status, uptime et timestamp. Ne teste pas la base de données.',
  },
  {
    method: 'GET',
    path: '/db-health',
    description: 'État de la base de données : status et latence en ms. 503 si la base est injoignable.',
  },
  {
    method: 'GET',
    path: '/me',
    description: "L'utilisateur de la session courante. Répond 401 sans session.",
  },
  {
    method: 'ALL',
    path: '/api/auth/*',
    description: 'Authentification, fournie par Better Auth : /sign-up/email, /sign-in/email, /sign-out et /get-session.',
  },
]

export const getApiInfo = (serviceIdentity: ServiceIdentity): ApiInfo => ({
  ...serviceIdentity,
  endpoints,
})
