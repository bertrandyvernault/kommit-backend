export type ServiceIdentity = {
  name: string
  version: string
}

export type Endpoint = {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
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
]

export const getApiInfo = (serviceIdentity: ServiceIdentity): ApiInfo => ({
  ...serviceIdentity,
  endpoints,
})
