// Port : ce dont le service a besoin pour savoir si la base répond.
export type DbHealthRepository = {
  ping: () => Promise<void>
}

export type DbHealth = { status: 'ok'; latencyMs: number } | { status: 'unavailable' }

export const checkDbHealth = async (
  repository: DbHealthRepository,
  nowInMs: () => number = () => performance.now(),
): Promise<DbHealth> => {
  const start = nowInMs()
  try {
    await repository.ping()
  } catch {
    return { status: 'unavailable' }
  }
  return { status: 'ok', latencyMs: Math.round(nowInMs() - start) }
}
