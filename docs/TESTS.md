# Tests

Retour au [sommaire](README.md).

| Outil | Sert à |
|---|---|
| Vitest et Testing Library | Tester un composant, un hook ou une fonction dans un navigateur simulé (`jsdom`) |
| MSW | Répondre à la place de l'API pendant ces tests |
| Playwright | Tester l'application complète dans Chromium, avec une vraie API |

## Lancer les tests

```bash
yarn test                                   # en continu
yarn test run                               # une fois
yarn test run src/features/exams            # un dossier
yarn test run --coverage                    # avec la couverture
yarn lint
yarn check-types
```

La couverture est contrôlée globalement par les seuils de `vitest.config.ts` ; en dessous, la commande échoue. Pour le code que l'on ajoute, l'objectif du projet est 80 %.

## Où mettre un test

À côté du code, dans un dossier `__tests__` :

```text
src/features/sites/components/sites-table.tsx
src/features/sites/components/__tests__/sites-table.test.tsx
```

Priorité aux tests d'intégration : afficher l'écran, agir comme l'utilisateur, vérifier ce qu'il voit. Réserver les tests unitaires aux calculs et aux conversions.

## Simuler l'API

Ne pas remplacer `fetch` ni `api` par une fausse fonction : passer par MSW. Ainsi le client, les en-têtes et les erreurs sont testés aussi.

`src/testing/setup-tests.ts` démarre MSW pour tous les tests. Un appel sans réponse prévue est refusé avec une erreur : aucun test n'atteint une vraie API.

Les réponses communes sont dans `src/testing/mocks/handlers`. Seules celles réunies dans `index.ts` sont actives d'office ; les autres fichiers s'importent dans le test qui en a besoin. Pour un cas particulier :

```tsx
server.use(
  http.get(`${env.API_URL}/depistage/sites/`, () =>
    HttpResponse.json({ count: 0, next: null, previous: null, results: [] }),
  ),
);
```

Les réponses ajoutées par `server.use` sont retirées après chaque test.

## À savoir

- Il n'y a pas de fonction `renderApp`. Chaque test installe les fournisseurs dont il a besoin ; `src/testing/query-wrapper.tsx` donne un `QueryClientProvider` minimal.
- Une page entière : `rendrePage` (`src/testing/rendre-page.tsx`), `seConnecter('STAFF')` pour un rôle avec ses droits par défaut (`profil-de-test.ts`) et `allerVers('/exams?type=enfant')` quand l'adresse porte un filtre (`navigation-de-test.ts`). L'en-tête des deux derniers fichiers dit comment les brancher.
- `setup-tests.ts` simule la navigation de Next.js, la session (absente par défaut) et les fonctions du navigateur que `jsdom` n'a pas.
- Zustand est remplacé par `__mocks__/zustand.ts`, qui remet les stores à zéro entre deux tests.
- **Formulaires d'examen** : vérifier le corps de la requête envoyée, pas seulement l'affichage. Un champ visible mais absent de la requête efface la donnée côté serveur sans erreur à l'écran.
- Un test qui parle à un vrai service est un défaut. N'utiliser que des données inventées, jamais celles d'un patient.

## Tests de bout en bout

Il faut une API lancée avec son jeu de données de test, et `AUTH_MODE` en `legacy` ou `dual` : la préparation se connecte avec l'adresse et le mot de passe, pas avec Keycloak.

```bash
yarn playwright install chromium            # la première fois
export E2E_PASSWORD='…'                     # voir la page des comptes de test
yarn playwright test --project=staff
yarn playwright test --project=public
yarn playwright show-report
```

Les comptes sont décrits dans GuissAPI, page [`COMPTES_DE_TEST.md`](https://github.com/guisstalli/GuissAPI/blob/develop/docs/01-demarrage/COMPTES_DE_TEST.md) (accès réservé à l'équipe).

Playwright démarre `yarn dev` si rien n'écoute sur le port 3000. Chaque projet se connecte une fois, puis réutilise la session gardée dans `e2e/.auth`, ignoré par Git.

| Projet | Tests joués |
|---|---|
| `staff` | Tout sauf les examens, l'administration, la connexion et les pages publiques |
| `docteur` | Tout sauf l'administration, la connexion et les pages publiques |
| `technicien` | Comme `docteur`, sans les statistiques |
| `admin` | Administration, sites, statistiques, profil ; aucun dossier ni examen |
| `public` | Fichiers `*.public.spec.ts`, sans connexion |
| `no-auth` | Page de connexion |

## Dans GitHub Actions

Sur une pull request, ESLint, TypeScript, le build et Vitest sont lancés. Playwright s'ajoute pour une pull request vers `main`, ou à la demande : il installe GuissAPI (branche `develop`), crée les données de test et joue les projets utiles.

## Storybook

`yarn storybook` ouvre le catalogue des composants de base sur le port 6006. Les fichiers `*.stories.tsx` sont à côté des composants.
