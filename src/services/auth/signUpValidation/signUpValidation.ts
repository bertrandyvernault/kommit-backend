import type { z } from 'zod'

export type SignUp = { name: string; email: string; password: string }

// Stub test-first : ne valide rien, à remplacer par le schéma Zod du ticket KOM-06.
export const signUpSchema = { safeParse: () => ({}) } as unknown as z.ZodType<SignUp>
