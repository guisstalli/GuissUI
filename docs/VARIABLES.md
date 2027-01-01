# Variables d'environnement

Retour au [sommaire](README.md).

Le modèle est `.env.example`. En local, le copier en `.env.local`, qui n'est pas versé dans Git.

Une variable `NEXT_PUBLIC_*` est **figée au build** : elle est écrite dans le JavaScript envoyé au navigateur. La changer demande une nouvelle image, et tout visiteur peut la lire. Les autres sont lues par le serveur au démarrage : il suffit de relancer le conteneur.

`src/config/env.ts` vérifie les variables principales avec Zod et arrête l'application si une valeur obligatoire manque.

## Adresses (figées au build)

| Variable | Défaut | Rôle | Lue dans |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | aucun, obligatoire | Adresse de l'API vue du navigateur, avec `/api/v1` | `src/config/env.ts`, `next.config.mjs` (CSP) |
| `NEXT_PUBLIC_URL` | `http://localhost:3000` | Adresse de l'application | `src/config/env.ts` |
| `NEXT_PUBLIC_SITE_PUBLIC_URL` | vide | Adresse du site public. Vide : les liens vers lui disparaissent | `src/config/env.ts`, `next.config.mjs` |

## Comportement de l'écran (figé au build)

| Variable | Défaut | Rôle | Lue dans |
|---|---|---|---|
| `NEXT_PUBLIC_BROUILLON_EXAMEN_DUREE_MINUTES` | 240 | Durée de vie d'un brouillon d'examen. `0` le désactive | `src/config/env.ts` |
| `NEXT_PUBLIC_DELAI_ECRAN_MS` | 60000 | Attente maximale d'un appel courant | `src/config/delais.ts` |
| `NEXT_PUBLIC_DELAI_PDF_MS` | 180000 | Attente d'un PDF | `src/config/delais.ts` |
| `NEXT_PUBLIC_DELAI_TELEVERSEMENT_MS` | 300000 | Attente d'un envoi de fichier | `src/config/delais.ts` |
| `NEXT_PUBLIC_DELAI_IA_MS` | 600000 | Attente d'une réponse de l'IA | `src/config/delais.ts` |
| `NEXT_PUBLIC_DELAI_REPRISE_SESSION_MS` | 10000 | Intervalle entre deux essais après une coupure | `src/config/delais.ts` |
| `NEXT_PUBLIC_DELAI_RECHERCHE_DOUBLON_MS` | 1000 | Pause avant de chercher un doublon pendant la frappe | `src/config/delais.ts` |
| `NEXT_PUBLIC_ENABLE_DEV_PAGES` | vide | `true` ouvre `/dev/composants` hors développement | `src/lib/pages-dev.ts` |
| `NEXT_PUBLIC_REACT_QUERY_DEVTOOLS` | vide | `1` affiche l'outil TanStack Query, en développement seulement | `src/app/provider.tsx` |

`NEXT_PUBLIC_ENABLE_DEV_PAGES` n'est pas un argument du `Dockerfile` : elle ne peut pas être réglée par ce moyen.

## Session (lue au démarrage)

| Variable | Défaut | Rôle |
|---|---|---|
| `NEXTAUTH_URL` | aucun, obligatoire | Adresse de l'application, utilisée par NextAuth |
| `NEXTAUTH_SECRET` | aucun, obligatoire | Chiffre le cookie de session. **Secret** |
| `INTERNAL_API_URL` | `NEXT_PUBLIC_API_URL` | Adresse de l'API vue du serveur Next.js |
| `AUTH_MODE` | `legacy` | `legacy`, `dual` ou `keycloak` ; même valeur que `AUTH_BACKEND_MODE` côté API |
| `KEYCLOAK_ISSUER` | vide | Adresse du realm `guiss`. Obligatoire en `dual` et `keycloak` |
| `KEYCLOAK_CLIENT_ID` | `guiss-ui` | Client Keycloak public, sans secret |
| `TRUSTED_PROXY_COUNT` | 1 | Nombre de proxys de confiance, pour transmettre la bonne adresse du visiteur à l'API |

`NEXTAUTH_SECRET` se crée par exemple avec `openssl rand -base64 32`. Le `Dockerfile` contient une valeur provisoire qui sert seulement au build : la vraie valeur se donne au lancement.

### Renouvellement de la session

| Variable | Défaut | Rôle |
|---|---|---|
| `AUTH_DELAI_MS` | 10000 | Attente maximale d'un essai |
| `AUTH_ESSAIS_MAX` | 3 | Nombre d'essais |
| `AUTH_ATTENTE_INITIALE_MS` | 300 | Pause avant le deuxième essai, doublée ensuite |
| `AUTH_ATTENTE_MAX_MS` | 2000 | Pause la plus longue |
| `AUTH_MARGE_S` | 120 | Avance prise sur l'expiration du jeton |
| `AUTH_MEMOIRE_S` | 600 | Durée pendant laquelle un renouvellement réussi est réutilisé |

## Classification CIM-11 (lue au démarrage)

| Variable | Rôle |
|---|---|
| `ICD_CLIENT_ID` | Identifiant du service de l'OMS, utilisé par `/api/icd/search` |
| `ICD_CLIENT_SECRET` | **Secret** associé |

## Tests

| Variable | Rôle |
|---|---|
| `E2E_PASSWORD` | Mot de passe des comptes de test, lu par `e2e/tests/auth.setup.ts` |
| `NEXT_PUBLIC_API_URL` | API utilisée par Playwright, `http://localhost:8000/api/v1` par défaut |
| `CI` | Posée par GitHub Actions : nouveaux essais et un seul processus |

Vitest définit ses propres adresses dans `vitest.config.ts` ; il n'a besoin d'aucun fichier d'environnement.

## Ajouter une variable

1. La déclarer dans `src/config/env.ts`, ou dans le fichier de `src/config` concerné.
2. L'ajouter à `.env.example` avec un commentaire.
3. Si elle commence par `NEXT_PUBLIC_`, ajouter `ARG` et `ENV` dans le `Dockerfile`, et l'argument dans `.github/workflows/nextjs.yml`.
4. La décrire ici.
