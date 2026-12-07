# Smokes : KOM-06 « Authentification · backend »

> **Écrits avant l'implémentation (test-first), à exécuter après.** Ces scénarios se lancent à la main une fois le code de KOM-06 en place. Avant, ils échouent tous, c'est normal.

Source : `testing/inventaire-KOM-06.md` (mêmes paquets, mêmes lignes, même ordre), ticket KOM-06 et contrat `src/types/apiContract.ts`. Doctrine : `docs/testing-strategy.md`.

## Mise en place commune

À faire 1 fois avant la série, dans le même terminal pour garder les variables.

```bash
# Serveur lancé dans un autre terminal : pnpm dev
API=http://localhost:3000
# À AJUSTER : chemin de montage de Better Auth (défaut Better Auth : /api/auth).
AUTH=$API/api/auth
FRONT=http://localhost:5173
JAR=$(mktemp)        # cookies de session de la série
PASSWORD=motdepasse123
```

Nettoyage de la base avant la série (les emails de test sont tous en `@kommit.test`) :

```bash
# À AJUSTER : nom de la table utilisateur selon le schéma Prisma livré par KOM-06.
psql "$DATABASE_URL_UNPOOLED" -c "DELETE FROM \"user\" WHERE email ILIKE '%@kommit.test%';"
```

Requête de contrôle réutilisée dans plusieurs scénarios :

```bash
psql "$DATABASE_URL_UNPOOLED" -c "SELECT id, name, email FROM \"user\" WHERE email ILIKE '%kommit.test%' ORDER BY email;"
```

Rappel du contrat : toute erreur sort en `ApiError` `{ "code": ..., "message": ... }`, `message` en français, jamais un corps brut de Better Auth ou de Prisma.

---

### 1. Cas nominaux

| Règle | Inventaire | Ce qu'on vérifie | Scénario |
|---|---|---|---|
| RM8 | 🔴 | Signup valide : compte créé, utilisateur connecté, cookie posé et relu en cross-origin 5173 → 3000 | S1 ci-dessous |
| RM12 | 🔴 | Signin valide : utilisateur connecté | S2 ci-dessous |
| RM5 | 🔴 | Signout : session fermée | S3 ci-dessous |

#### S1 · RM8 : signup valide, compte créé et connecté en cross-origin

> ✅ **Ce qu'on vérifie :**
> - Un signup valide crée réellement le compte et repart avec une session (cookie posé), relue ensuite par `GET /get-session`.
> - Les en-têtes CORS laissent passer le cookie depuis le front (`http://localhost:5173`) : `credentials: true` et origine dans `trustedOrigins` (contrainte 3).
> - Manuel parce que tout ce comportement appartient à Better Auth et à son branchement : la route n'est pas réécrite (contrainte 4), il n'y a aucune logique à nous à isoler.

**Préconditions** : serveur lancé, mise en place commune faite, aucun compte `marc@kommit.test` en base.

**Étapes**

1. Signup depuis l'origine du front :
   ```bash
   curl -i -c "$JAR" -X POST "$AUTH/sign-up/email" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" \
     -d "{\"name\":\"Marc\",\"email\":\"marc@kommit.test\",\"password\":\"$PASSWORD\"}"
   ```
2. Relire la session avec le cookie reçu :
   ```bash
   curl -i -b "$JAR" -H "Origin: $FRONT" "$AUTH/get-session"
   ```
3. Requête de contrôle en base.

**Résultat attendu**

- Étape 1 : statut `200`, en-têtes `Access-Control-Allow-Origin: http://localhost:5173` et `Access-Control-Allow-Credentials: true`, un `Set-Cookie` de session (`better-auth.session_token=...`) avec `SameSite=Lax` et `HttpOnly`.
- Étape 2 : statut `200`, le corps contient `user` avec `id`, `name: "Marc"`, `email: "marc@kommit.test"` (forme `SessionUser` du contrat).
- Étape 3 : exactement 1 ligne `marc@kommit.test`, `name` = `Marc`.

- [ ] S1 · RM8 exécuté et conforme

---

#### S2 · RM12 : signin valide, connecté

> ✅ **Ce qu'on vérifie :**
> - Un signin avec les bons identifiants pose une session relue par `GET /get-session`.
> - Manuel parce que la vérification des identifiants et la pose de session sont faites par Better Auth, avec la même dépendance à la config cross-origin (contrainte 3) que RM8.

**Préconditions** : S1 exécuté (le compte `marc@kommit.test` existe). On repart d'un pot de cookies vide pour ne pas réutiliser la session du signup : `JAR=$(mktemp)`.

**Étapes**

1. Signin :
   ```bash
   curl -i -c "$JAR" -X POST "$AUTH/sign-in/email" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" \
     -d "{\"email\":\"marc@kommit.test\",\"password\":\"$PASSWORD\"}"
   ```
2. Relire la session :
   ```bash
   curl -i -b "$JAR" -H "Origin: $FRONT" "$AUTH/get-session"
   ```

**Résultat attendu**

- Étape 1 : statut `200`, `Access-Control-Allow-Origin: http://localhost:5173`, `Access-Control-Allow-Credentials: true`, `Set-Cookie` de session posé.
- Étape 2 : statut `200`, `user.email` = `marc@kommit.test`, `user.name` = `Marc`.

- [ ] S2 · RM12 exécuté et conforme

---

#### S3 · RM5 : signout, session fermée

> ✅ **Ce qu'on vérifie :**
> - Après `POST /sign-out`, la session n'existe plus : `GET /get-session` avec le même cookie renvoie `null`.
> - Manuel parce que l'invalidation de session est faite par Better Auth sur sa propre route (contrainte 4) : rien à nous à tester.

**Préconditions** : S2 exécuté, `$JAR` contient la session du signin.

**Étapes**

1. Signout avec le cookie :
   ```bash
   curl -i -b "$JAR" -c "$JAR" -X POST "$AUTH/sign-out" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" -d '{}'
   ```
2. Relire la session avec l'ancien cookie (réutiliser une copie du pot faite avant l'étape 1 si on veut prouver que le jeton est invalidé côté serveur, pas seulement effacé du pot) :
   ```bash
   curl -i -b "$JAR" -H "Origin: $FRONT" "$AUTH/get-session"
   ```

**Résultat attendu**

- Étape 1 : statut `200`, `Set-Cookie` qui efface le cookie de session (`Max-Age=0` ou date expirée).
- Étape 2 : statut `200`, corps `null` (état « non connecté » du contrat, `Session = null`).

- [ ] S3 · RM5 exécuté et conforme

---

### 2. Valeurs refusées

| Règle | Inventaire | Ce qu'on vérifie | Scénario |
|---|---|---|---|
| RM10 | 🟠 | Mot de passe de 7 caractères au signup : `400 VALIDATION_ERROR` et aucun compte créé (branchement réel de `validateBody` devant la route Better Auth) | S4 ci-dessous (complément smoke, le schéma Zod est en unitaire) |
| RM11 | 🟢 | Signup sans prénom refusé, aucun compte créé | Aucun smoke, couvert en unitaire |
| RM20 | 🟢 | Prénom fait seulement d'espaces refusé comme RM11 | Aucun smoke, couvert en unitaire |

#### S4 · RM10 (complément smoke) : mot de passe trop court refusé par notre validation, aucun compte

> ✅ **Ce qu'on vérifie :**
> - Un signup avec un mot de passe de 7 caractères ressort en `400` avec `code: "VALIDATION_ERROR"` et un message en français, et aucune ligne n'est créée en base.
> - Les bornes du schéma Zod (7/8/128/129, format email) sont testées en unitaire. Ce smoke vérifie la tranche que l'unitaire ne voit pas : le middleware `validateBody` est réellement monté **devant** la route Better Auth (contraintes 4 et 7). S'il ne l'est pas, Better Auth refuse avec sa propre erreur, qui ressortirait en `INTERNAL_ERROR` (contrainte 5).

**Préconditions** : serveur lancé, aucun compte `court@kommit.test` en base.

**Étapes**

1. Signup avec un mot de passe de 7 caractères :
   ```bash
   curl -i -X POST "$AUTH/sign-up/email" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" \
     -d '{"name":"Court","email":"court@kommit.test","password":"1234567"}'
   ```
2. Requête de contrôle en base.

**Résultat attendu**

- Étape 1 : statut `400`, corps `{ "code": "VALIDATION_ERROR", "message": "<message en français>" }`, sans autre champ venant de Better Auth. Le message mentionne le minimum de 8 caractères (contrainte 9). Pas de `Set-Cookie` de session.
- Étape 2 : aucune ligne `court@kommit.test`.
- Lecture d'un écart : `INTERNAL_ERROR` ou un code Better Auth (`PASSWORD_TOO_SHORT`) au lieu de `VALIDATION_ERROR` signifie que `validateBody` n'est pas monté devant la route.

- [ ] S4 · RM10 exécuté et conforme

---

### 3. Unicité de l'email

| Règle | Inventaire | Ce qu'on vérifie | Scénario |
|---|---|---|---|
| RM9 | 🟠 | Email déjà utilisé : `EMAIL_ALREADY_EXISTS`, 1 seule ligne ; 2 signups en parallèle ne sortent jamais en 500 (formes réelles des erreurs Better Auth et Prisma `UNIQUE`) | S5 ci-dessous (complément smoke, le mapping est en unitaire) |
| RM21 | 🟠 | `" MARC@kommit.test "` refusé quand `marc@kommit.test` existe ; l'email stocké est normalisé | S6 ci-dessous (complément smoke, la normalisation est en unitaire) |

#### S5 · RM9 (complément smoke) : email déjà utilisé, en séquence puis en parallèle

> ✅ **Ce qu'on vérifie :**
> - Un 2e signup sur un email déjà pris ressort en `EMAIL_ALREADY_EXISTS` avec le message français, et la base ne garde qu'1 ligne.
> - 2 signups lancés en même temps sur un email neuf : 1 réussit, l'autre ressort en `EMAIL_ALREADY_EXISTS`, aucun `500`.
> - Le mapping des 2 formes d'erreur vers `EMAIL_ALREADY_EXISTS` est testé en unitaire avec des erreurs mockées. Ce smoke confirme les formes réelles : la réponse de Better Auth sur un email pris (cas séquentiel) et la violation `UNIQUE` de Prisma (cas parallèle, quand les 2 requêtes passent le contrôle d'existence de Better Auth avant l'insertion), et que la contrainte `UNIQUE` arbitre vraiment (contrainte 8).

**Préconditions** : S1 exécuté (`marc@kommit.test` existe), aucun compte `duo@kommit.test` en base.

**Étapes**

1. Signup séquentiel sur l'email déjà pris :
   ```bash
   curl -i -X POST "$AUTH/sign-up/email" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" \
     -d "{\"name\":\"Marc\",\"email\":\"marc@kommit.test\",\"password\":\"$PASSWORD\"}"
   ```
2. 2 signups en parallèle sur un email neuf :
   ```bash
   for i in 1 2; do
     curl -s -w "\n-> HTTP %{http_code}\n" -X POST "$AUTH/sign-up/email" \
       -H "Origin: $FRONT" -H "Content-Type: application/json" \
       -d "{\"name\":\"Duo\",\"email\":\"duo@kommit.test\",\"password\":\"$PASSWORD\"}" &
   done; wait
   ```
3. Requête de contrôle en base.

**Résultat attendu**

- Étape 1 : statut 4xx (le contrat ne fixe pas le statut ; Better Auth renvoie `422`, statut d'origine conservé), corps `{ "code": "EMAIL_ALREADY_EXISTS", "message": "Un compte avec cet email existe déjà" }`.
- Étape 2 : 1 réponse `200` et 1 réponse 4xx `EMAIL_ALREADY_EXISTS`. Aucune réponse `500`, aucun `INTERNAL_ERROR`.
- Étape 3 : exactement 1 ligne `marc@kommit.test` et 1 ligne `duo@kommit.test`.
- Le cas parallèle dépend du timing : si les 2 requêtes ne se croisent pas, on retombe sur le cas séquentiel. Relancer 2 ou 3 fois (en changeant l'email) donne plus de chances de toucher la violation `UNIQUE` ; un `500` sur une seule des passes suffit à faire échouer le scénario.

- [ ] S5 · RM9 exécuté et conforme

---

#### S6 · RM21 (complément smoke) : unicité insensible à la casse et aux espaces

> ✅ **Ce qu'on vérifie :**
> - Quand `marc@kommit.test` existe, un signup avec `" MARC@kommit.test "` ressort en `EMAIL_ALREADY_EXISTS`.
> - L'email stocké en base est en minuscules et sans espaces.
> - La normalisation (trim + minuscules) est testée en unitaire sur le schéma Zod. Ce smoke vérifie qu'elle sert réellement : le middleware pose les données validées dans `res.locals.body` alors que Better Auth lit sa propre requête. Si l'email normalisé n'est pas celui que Better Auth reçoit, le doublon passe.

**Préconditions** : S1 exécuté (`marc@kommit.test` existe), aucun compte `lea@kommit.test` en base.

**Étapes**

1. Signup avec la variante en majuscules et espaces :
   ```bash
   curl -i -X POST "$AUTH/sign-up/email" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" \
     -d "{\"name\":\"Marc\",\"email\":\" MARC@kommit.test \",\"password\":\"$PASSWORD\"}"
   ```
2. Signup d'un compte neuf saisi en majuscules et espaces, pour voir ce qui est stocké :
   ```bash
   curl -i -X POST "$AUTH/sign-up/email" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" \
     -d "{\"name\":\"Léa\",\"email\":\"  LEA@Kommit.TEST \",\"password\":\"$PASSWORD\"}"
   ```
3. Requête de contrôle en base.

**Résultat attendu**

- Étape 1 : statut 4xx, `{ "code": "EMAIL_ALREADY_EXISTS", "message": "Un compte avec cet email existe déjà" }`.
- Étape 2 : statut `200`.
- Étape 3 : 1 seule ligne pour Marc (`marc@kommit.test`), et la ligne de Léa stockée exactement `lea@kommit.test` (minuscules, sans espaces). Une ligne `" MARC@kommit.test "` ou `LEA@Kommit.TEST` signifie que Better Auth a reçu l'email brut.

- [ ] S6 · RM21 exécuté et conforme

---

### 4. Erreurs et pannes

| Règle | Inventaire | Ce qu'on vérifie | Scénario |
|---|---|---|---|
| RM13 | 🟠 | Mauvais mot de passe et email inconnu : même `INVALID_CREDENTIALS`, même message (forme réelle de l'erreur Better Auth) | S7 ci-dessous (complément smoke, le mapping est en unitaire) |
| RM18, RM19 | 🟠 | Base injoignable : `500 INTERNAL_ERROR` en français, aucun corps brut (forme réelle d'une panne Better Auth / Prisma) | S8 ci-dessous (complément smoke, le repli est en unitaire) |
| RM2 | 🟠 | Route protégée sans cookie → `401`, avec cookie → accès (lecture réelle du cookie par Better Auth) | S9 ci-dessous (complément smoke, le middleware est en unitaire) |

#### S7 · RM13 (complément smoke) : identifiants incorrects, même réponse dans les 2 cas

> ✅ **Ce qu'on vérifie :**
> - Un signin avec un mauvais mot de passe et un signin avec un email inconnu ressortent tous les 2 en `INVALID_CREDENTIALS`, avec le même statut et le même message (le signin ne révèle jamais lequel est faux, cf. contrat).
> - Le mapping vers `INVALID_CREDENTIALS` est testé en unitaire avec l'erreur Better Auth mockée. Ce smoke confirme la forme réelle de cette erreur ; le smoke de RM12 (S2) ne couvre que le cas qui réussit.

**Préconditions** : S1 exécuté (`marc@kommit.test` existe), aucun compte `inconnu@kommit.test`.

**Étapes**

1. Mauvais mot de passe :
   ```bash
   curl -i -X POST "$AUTH/sign-in/email" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" \
     -d '{"email":"marc@kommit.test","password":"mauvaispass99"}'
   ```
2. Email inconnu :
   ```bash
   curl -i -X POST "$AUTH/sign-in/email" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" \
     -d "{\"email\":\"inconnu@kommit.test\",\"password\":\"$PASSWORD\"}"
   ```

**Résultat attendu**

- Étapes 1 et 2 : même statut 4xx (le contrat ne fixe pas le statut ; Better Auth renvoie `401`), même corps `{ "code": "INVALID_CREDENTIALS", "message": "<même message générique en français>" }`, aucun `Set-Cookie` de session.
- Un message différent entre les 2 étapes, ou un `INTERNAL_ERROR`, fait échouer le scénario.

- [ ] S7 · RM13 exécuté et conforme

---

#### S8 · RM18, RM19 (complément smoke) : base injoignable, INTERNAL_ERROR propre

> ✅ **Ce qu'on vérifie :**
> - Quand Postgres est injoignable, un signin ressort en `500` avec `code: "INTERNAL_ERROR"` et un message en français, sans corps brut de Better Auth ni de Prisma (pas de stack, pas de message `PrismaClient...`).
> - Le repli « non reconnu → `INTERNAL_ERROR` » et le maintien en 4xx des erreurs métier sont testés en unitaire. Ce smoke provoque une vraie panne pour confirmer la forme réelle qu'elle prend (Better Auth qui lève ou qui renvoie son propre 500).

**Préconditions** : S1 exécuté. La base du projet est distante (Neon) : on ne l'arrête pas, on fait pointer le serveur vers une adresse injoignable.

**Étapes**

1. Arrêter `pnpm dev`, puis le relancer avec une base injoignable :
   ```bash
   DATABASE_URL="postgresql://kom06:kom06@127.0.0.1:1/kom06" pnpm dev
   ```
   (`process.loadEnvFile()` ne remplace pas une variable déjà définie. Si le serveur atteint quand même la vraie base, modifier temporairement `DATABASE_URL` dans `.env`.)
2. Signin valide :
   ```bash
   curl -i -X POST "$AUTH/sign-in/email" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" \
     -d "{\"email\":\"marc@kommit.test\",\"password\":\"$PASSWORD\"}"
   ```
3. Remettre le serveur dans son état normal (`pnpm dev` sans surcharge, `.env` restauré).

**Résultat attendu**

- Étape 2 : statut `500`, corps exactement `{ "code": "INTERNAL_ERROR", "message": "<message en français>" }`. Aucun champ de Better Auth, aucun texte Prisma, aucune stack.
- Le timeout (RM19) n'est pas provoqué par ce scénario : une connexion refusée sur le port 1 échoue tout de suite. Le cas timeout reste couvert par l'unitaire.

- [ ] S8 · RM18, RM19 exécuté et conforme

---

#### S9 · RM2 (complément smoke) : route protégée sans session

> ✅ **Ce qu'on vérifie :**
> - Une route protégée appelée sans cookie répond `401` ; la même route avec le cookie d'un signin répond normalement.
> - La décision « pas de session → 401 » est testée en unitaire avec la lecture de session mockée. Ce smoke confirme la lecture réelle du cookie par Better Auth dans le middleware.

> **Route protégée à préciser.** Aucune route protégée n'existe dans KOM-06 (`GET /standups` arrive avec F2), et le contrat n'a pas de `code` pour le 401. Ce scénario attend donc **seulement le statut `401`**, sans `code` attendu, tant que ces 2 points ne sont pas tranchés.

**Préconditions** : serveur lancé normalement, S1 exécuté, une route protégée montée.

```bash
# À PRÉCISER : route protégée par le middleware de session.
PROTECTED_URL=$API/<route-protegee-a-preciser>
```

**Étapes**

1. Sans cookie :
   ```bash
   curl -i -H "Origin: $FRONT" "$PROTECTED_URL"
   ```
2. Signin dans un pot neuf puis appel avec le cookie :
   ```bash
   JAR=$(mktemp)
   curl -s -c "$JAR" -X POST "$AUTH/sign-in/email" \
     -H "Origin: $FRONT" -H "Content-Type: application/json" \
     -d "{\"email\":\"marc@kommit.test\",\"password\":\"$PASSWORD\"}" > /dev/null
   curl -i -b "$JAR" -H "Origin: $FRONT" "$PROTECTED_URL"
   ```

**Résultat attendu**

- Étape 1 : statut `401`. Le corps n'est pas vérifié tant que le contrat n'a pas de code pour ce cas.
- Étape 2 : statut 2xx (pas `401`).
- Lecture d'un écart : `404` à l'étape 1 signifie que `PROTECTED_URL` ne correspond à aucune route montée (route absente ou mal branchée), pas que la protection marche. `200` à l'étape 1 signifie que le middleware de protection n'est pas monté sur la route. `401` à l'étape 2 signifie que le middleware ne lit pas le cookie de Better Auth.

- [ ] S9 · RM2 exécuté et conforme
