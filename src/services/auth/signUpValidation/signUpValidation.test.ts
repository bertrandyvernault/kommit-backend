import { describe, expect, it } from 'vitest'

import { signUpSchema } from '@/services/auth/signUpValidation/signUpValidation.js'

const validSignUp = {
  name: 'Marc',
  email: 'marc@x.com',
  password: 'motdepasse',
}

describe('signUpSchema', () => {
  describe('RM10 · email mal formé ou mot de passe hors bornes refusé', () => {
    it.each(['marc', 'marc@', '@x.com', 'marc x@x.com', ''])('refuse l\'email mal formé "%s"', (malformedEmail) => {
      const signUpWithMalformedEmail = { ...validSignUp, email: malformedEmail }

      expect(signUpSchema.safeParse(signUpWithMalformedEmail).success).toBe(false)
    })

    it('refuse un signup sans email', () => {
      const { email: _email, ...signUpWithoutEmail } = validSignUp

      expect(signUpSchema.safeParse(signUpWithoutEmail).success).toBe(false)
    })

    it('refuse un mot de passe de 7 caractères', () => {
      const signUpWith7CharPassword = { ...validSignUp, password: 'a'.repeat(7) }

      expect(signUpSchema.safeParse(signUpWith7CharPassword).success).toBe(false)
    })

    it('accepte un mot de passe de 8 caractères', () => {
      const signUpWith8CharPassword = { ...validSignUp, password: 'a'.repeat(8) }

      expect(signUpSchema.safeParse(signUpWith8CharPassword).success).toBe(true)
    })

    it('accepte un mot de passe de 128 caractères', () => {
      const signUpWith128CharPassword = { ...validSignUp, password: 'a'.repeat(128) }

      expect(signUpSchema.safeParse(signUpWith128CharPassword).success).toBe(true)
    })

    it('refuse un mot de passe de 129 caractères', () => {
      const signUpWith129CharPassword = { ...validSignUp, password: 'a'.repeat(129) }

      expect(signUpSchema.safeParse(signUpWith129CharPassword).success).toBe(false)
    })

    it('refuse un signup sans mot de passe', () => {
      const { password: _password, ...signUpWithoutPassword } = validSignUp

      expect(signUpSchema.safeParse(signUpWithoutPassword).success).toBe(false)
    })
  })

  describe('RM11 · signup sans prénom refusé', () => {
    it('refuse un signup sans champ name', () => {
      const { name: _name, ...signUpWithoutName } = validSignUp

      expect(signUpSchema.safeParse(signUpWithoutName).success).toBe(false)
    })

    it('refuse un prénom vide', () => {
      const signUpWithEmptyName = { ...validSignUp, name: '' }

      expect(signUpSchema.safeParse(signUpWithEmptyName).success).toBe(false)
    })
  })

  describe('RM20 · prénom fait seulement d\'espaces refusé comme RM11', () => {
    it.each(['   ', ' ', '\t \n'])('refuse le prénom blanc %j', (blankName) => {
      const signUpWithBlankName = { ...validSignUp, name: blankName }

      expect(signUpSchema.safeParse(signUpWithBlankName).success).toBe(false)
    })

    it('retire les espaces autour du prénom', () => {
      const signUpWithPaddedName = { ...validSignUp, name: '  marc  ' }

      const parsedSignUp = signUpSchema.safeParse(signUpWithPaddedName)

      expect(parsedSignUp.data?.name).toBe('marc')
    })
  })

  describe('RM21 · email normalisé (trim + minuscules) avant le contrôle d\'unicité', () => {
    it('accepte un email entouré d\'espaces et en majuscules, et le normalise', () => {
      const signUpWithUnnormalizedEmail = { ...validSignUp, email: ' MARC@x.com ' }

      const parsedSignUp = signUpSchema.safeParse(signUpWithUnnormalizedEmail)

      expect(parsedSignUp.data?.email).toBe('marc@x.com')
    })

    it('laisse inchangé un email déjà normalisé', () => {
      const signUpWithNormalizedEmail = { ...validSignUp, email: 'marc@x.com' }

      const parsedSignUp = signUpSchema.safeParse(signUpWithNormalizedEmail)

      expect(parsedSignUp.data?.email).toBe('marc@x.com')
    })
  })
})
