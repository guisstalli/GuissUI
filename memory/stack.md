# Stack technique — GuissUI

## Dépendances principales

| Package | Version | Rôle |
|---------|---------|------|
| Next.js | 14.2 | Framework (App Router) |
| React | 18.3 | UI |
| @tanstack/react-query | 5.32 | Données serveur, cache |
| react-hook-form | 7.51 | Formulaires |
| zod | 3.23 | Validation schémas |
| next-auth | 4 | Session, connexion par mot de passe et Keycloak |
| zustand | 4.5 | État UI global |
| shadcn/ui + Radix UI | — | Composants UI |
| Tailwind CSS | 3.4 | Styles |

Client HTTP : client maison sur `fetch`, `src/lib/api-client.ts`. Le paquet `axios` est encore dans `package.json` mais aucun code ne l'utilise.

## Tests

| Outil | Usage |
|-------|-------|
| Vitest | Runner de tests |
| Testing Library | Rendu composants + assertions |
| MSW | Mock API (jamais mocker `fetch` ni `api` directement) |
| Playwright | Tests E2E (`e2e/tests/`) |

```bash
yarn test            # mode watch
yarn test run        # une seule fois
yarn check-types     # vérification TypeScript
yarn lint
```

## Package manager

**yarn** obligatoire — `yarn.lock` présent. Ne jamais utiliser `npm`. Node 22 (`.nvmrc`).

## Structure src/

```
src/
├── app/           # Routes App Router
├── components/    # UI partagés
│   └── ui/        # Primitives (Button, Dialog, Form…)
├── features/      # Modules fonctionnels (isolation stricte)
├── config/        # Variables d'environnement, adresses, délais
├── hooks/         # Hooks partagés
├── lib/           # api-client.ts, auth-options.ts, authorization.ts, capabilities.ts
├── stores/        # Zustand (plein soleil, garde de navigation…)
├── styles/        # globals.css, site-public.css
├── types/         # Types partagés (api.ts…)
├── utils/         # Fonctions partagées
└── testing/       # MSW handlers, test-utils
```

## Règles d'import (ESLint enforced)

- Pas d'import cross-feature (`features/A` → `features/B`)
- Flux unidirectionnel : `shared → features → app`
- Pas de nouveau barrel file (`index.ts` qui réexporte tout) ; convention, non vérifiée par ESLint. Il en reste dans `components/ui`

Détails : [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).
