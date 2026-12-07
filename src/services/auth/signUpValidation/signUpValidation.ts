import { z } from 'zod'

// Mêmes bornes pour Zod, ses messages et la config Better Auth (contrainte 9).
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

const requiredNameMessage = 'Le prénom est obligatoire'

export const signUpSchema = z.object({
  name: z.string({ error: requiredNameMessage }).trim().min(1, { error: requiredNameMessage }),
  email: z
    .string({ error: "L'email est obligatoire" })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "L'email n'est pas valide" })),
  password: z
    .string({ error: 'Le mot de passe est obligatoire' })
    .min(PASSWORD_MIN_LENGTH, {
      error: `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères`,
    })
    .max(PASSWORD_MAX_LENGTH, {
      error: `Le mot de passe doit contenir au plus ${PASSWORD_MAX_LENGTH} caractères`,
    }),
})

export type SignUp = z.infer<typeof signUpSchema>
