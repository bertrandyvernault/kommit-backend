# Inventaire de test : KOM-06 « Authentification · backend »

Source : contenu du ticket relu par l'agent principal le 2026-12-06 (outil Notion indisponible dans la session de l'inventaire). Doctrine appliquée : `docs/testing-strategy.md`. Paquets et ordre repris du ticket.

### 1. Cas nominaux

| Règle | Ce qu'on vérifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| RM8 | Signup valide : le compte est réellement créé et l'utilisateur repart connecté (cookie de session posé et relu en cross-origin 5173 → 3000) | 🔴 | Tout le comportement sous test appartient à Better Auth (création du compte, auto sign-in, cookie) et à son branchement (contrainte 3 : CORS `credentials: true`, `trustedOrigins`). Aucune logique à nous à isoler : la route n'est pas réécrite (contrainte 4) | Manuel (smoke) : `POST /sign-up/email` avec un `Origin: http://localhost:5173`, vérifier le `Set-Cookie`, `Access-Control-Allow-Credentials: true`, puis `GET /get-session` avec le cookie renvoie le `SessionUser` |
| RM12 | Signin valide : l'utilisateur est connecté | 🔴 | Vérification des identifiants et pose de session faites par Better Auth ; même dépendance à la config cross-origin (contrainte 3) que RM8 | Manuel (smoke) : `POST /sign-in/email` puis `GET /get-session` avec le cookie |
| RM5 | Signout : la session est fermée | 🔴 | Invalidation de session réalisée par Better Auth sur sa propre route (contrainte 4), rien à nous à tester | Manuel (smoke) : `POST /sign-out` avec le cookie, puis `GET /get-session` renvoie `null` |

### 2. Valeurs refusées

| Règle | Ce qu'on vérifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| RM10 | Email mal formé, mot de passe < 8 ou > 128 caractères : refus `VALIDATION_ERROR`, aucun compte créé | 🟠 | Le schéma Zod est à nous (bornes 7/8/128/129, format email) → unitaire. Mais la tranche « aucun compte créé » repose sur le branchement réel du middleware `validateBody` **devant** une route Better Auth qu'on ne possède pas (contraintes 4 et 7) : s'il n'est pas monté, Better Auth refuse avec sa propre erreur, qui ressortirait en `INTERNAL_ERROR` (contrainte 5). Aucun autre smoke ne couvre ce branchement. Contrainte 9 : le minimum 8 doit aussi être celui de la config Better Auth | Unitaire (schéma Zod) + smoke manuel : `POST /sign-up/email` avec un mot de passe de 7 caractères → `400 VALIDATION_ERROR`, et aucune ligne créée en base |
| RM11 | Signup sans prénom : refus `VALIDATION_ERROR`, aucun compte créé | 🟢 | Règle portée entièrement par le schéma Zod (champ `name`, contrainte 6). Le branchement du middleware devant la route est déjà couvert par le smoke de RM10 | Unitaire, test-first |
| RM20 | Prénom fait seulement d'espaces : refusé exactement comme RM11 | 🟢 | Trim puis non-vide dans le schéma Zod (contrainte 7) : code à nous, même branchement que RM10 | Unitaire, test-first |

### 3. Unicité de l'email

| Règle | Ce qu'on vérifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| RM9 | Email déjà utilisé : `EMAIL_ALREADY_EXISTS`, aucun compte créé ; une violation `UNIQUE` ne sort jamais en 500 | 🟠 | Le mapping vers `EMAIL_ALREADY_EXISTS` est à nous (contrainte 5) → unitaire, mais il mocke 2 formes d'erreur de dépendances : la réponse de Better Auth sur un email pris, et l'erreur Prisma de violation `UNIQUE` (contrainte 8). Aucun smoke ne confirme ces formes réelles, ni que la contrainte `UNIQUE` arbitre vraiment | Unitaire (mapping des 2 formes → `EMAIL_ALREADY_EXISTS`, statut 4xx conservé) + smoke manuel : 2 signups successifs sur le même email → `EMAIL_ALREADY_EXISTS` et 1 seule ligne en base ; puis 2 signups lancés en parallèle → aucun 500 |
| RM21 | Unicité insensible à la casse et aux espaces : `marc@x.com` existe, `" MARC@x.com "` est refusé | 🟠 | La normalisation (trim + minuscules) est dans le schéma Zod → unitaire. Mais elle ne sert que si l'email normalisé est bien celui que Better Auth reçoit et stocke (contrainte 8) : le middleware pose les données validées dans `res.locals.body` alors que Better Auth lit sa propre requête. Ce branchement réel n'est couvert par aucun autre smoke | Unitaire (normalisation) + smoke manuel : signup `marc@x.com`, puis signup `" MARC@x.com "` → `EMAIL_ALREADY_EXISTS`, et l'email stocké en base est en minuscules sans espaces |

### 4. Erreurs et pannes

| Règle | Ce qu'on vérifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| RM13 | Identifiants incorrects au signin : `INVALID_CREDENTIALS`, même message que l'email soit inconnu ou le mot de passe faux | 🟠 | Le mapping vers `INVALID_CREDENTIALS` est à nous → unitaire, mais il mocke la forme de l'erreur que Better Auth renvoie sur un mauvais signin. Le smoke de RM12 ne couvre que le cas qui réussit | Unitaire (mapping) + smoke manuel : `POST /sign-in/email` avec un mauvais mot de passe, puis avec un email inconnu → même `INVALID_CREDENTIALS` dans les 2 cas |
| RM18, RM19 | Panne (5xx, timeout) : `INTERNAL_ERROR`, distinct des erreurs métier, jamais d'erreur brute | 🟠 | Le repli « non reconnu → `INTERNAL_ERROR` » et le maintien en 4xx des erreurs métier sont à nous (contrainte 5) → unitaire. Mais la forme réelle d'une panne (Better Auth qui lève ou renvoie son propre 500 quand Postgres tombe) est mockée, et aucun smoke ne la provoque | Unitaire (repli `INTERNAL_ERROR`, erreur métier qui reste 4xx) + smoke manuel : Postgres arrêté (ou `DATABASE_URL` invalide), `POST /sign-in/email` → `500 INTERNAL_ERROR` avec un message en français, sans corps brut de Better Auth ni de Prisma |
| RM2 | Route protégée appelée sans session : 401 | 🟠 | La décision « pas de session → 401 » dans le middleware de protection est à nous → unitaire avec la lecture de session mockée. La lecture réelle du cookie par Better Auth n'est confirmée par aucun smoke | Unitaire (middleware : session `null` → 401, session présente → suite) + smoke manuel : route protégée sans cookie → 401, avec le cookie du signin → accès |

## Points à signaler

- **Pas de code d'erreur pour le 401 (RM2)** : `ApiError` dans `src/types/apiContract.ts` n'a aucun code pour « non authentifié » (`AuthErrorCode` = `EMAIL_ALREADY_EXISTS`, `INVALID_CREDENTIALS`). Le ticket demande un 401 mais le contrat (contrainte 1) ne dit pas quel `code` le porte. À trancher avant d'écrire le test de RM2.
- **Pas de route protégée dans le ticket (RM2)** : les routes `GET /standups` arrivent avec F2. Le smoke de RM2 a besoin d'une route protégée à appeler ; à préciser laquelle.
- **Contrainte 7, minuscules sur le prénom** : « un seul schéma qui retire les espaces et met en minuscules » se lit comme s'appliquant aussi au prénom. Probablement réservé à l'email (contrainte 8) ; à confirmer avant d'écrire le test de RM20.
- **Contrainte 2 (ESLint, alias `@/`)** : pas une règle métier, donc hors inventaire. Elle se vérifie par `pnpm lint`, pas par un test.

## Récap

**Test unitaire automatisé (→ `unit-test-writer`)**
- RM11 : prénom absent refusé par le schéma Zod.
- RM20 : prénom fait d'espaces refusé par le schéma Zod.

**Couverture partielle 🟠 (unitaire + smoke manuel)**
- RM10 : unitaire sur le schéma Zod (bornes 7/8/128/129, email) + smoke « mot de passe de 7 caractères au signup → `400 VALIDATION_ERROR`, aucun compte en base ».
- RM9 : unitaire sur le mapping des erreurs Better Auth et Prisma `UNIQUE` → `EMAIL_ALREADY_EXISTS` + smoke « 2 signups successifs puis 2 en parallèle sur le même email → `EMAIL_ALREADY_EXISTS`, 1 seule ligne, aucun 500 ».
- RM21 : unitaire sur la normalisation de l'email + smoke « signup `marc@x.com` puis `" MARC@x.com "` → `EMAIL_ALREADY_EXISTS`, email stocké normalisé ».
- RM13 : unitaire sur le mapping → `INVALID_CREDENTIALS` + smoke « mauvais mot de passe et email inconnu → même `INVALID_CREDENTIALS` ».
- RM18, RM19 : unitaire sur le repli `INTERNAL_ERROR` + smoke « Postgres arrêté, signin → `500 INTERNAL_ERROR` en français, aucun corps brut ».
- RM2 : unitaire sur le middleware de protection + smoke « route protégée sans cookie → 401, avec cookie → accès ».

**Vérification manuelle (→ `smoke-test-writer`)**
- RM8 : signup valide, compte créé et session posée en cross-origin.
- RM12 : signin valide, session posée en cross-origin.
- RM5 : signout, `GET /get-session` renvoie `null`.
