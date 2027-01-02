# Architecture

Retour au [sommaire](README.md).

- [Vue d'ensemble](#vue-densemble)
- [Dossiers](#dossiers)
- [Règle d'import](#règle-dimport)
- [Rendu serveur et rendu client](#rendu-serveur-et-rendu-client)
- [Entrée dans l'application](#entrée-dans-lapplication)
- [Connexion et session](#connexion-et-session)
- [Appel à l'API](#appel-à-lapi)
- [Erreurs](#erreurs)
- [État](#état)
- [Temps réel](#temps-réel)
- [Permissions à l'écran](#permissions-à-lécran)
- [Apparence](#apparence)
- [Sécurité](#sécurité)
- [Image Docker et intégration continue](#image-docker-et-intégration-continue)

## Vue d'ensemble

```mermaid
flowchart LR
  N[Navigateur] -->|pages| S[Serveur Next.js]
  N -->|données, jeton Bearer| A[GuissAPI]
  N -->|WebSocket, ticket| A
  N -->|connexion| K[Keycloak]
  S -->|échange du code, renouvellement| K
  S -->|profil, connexion par mot de passe| A
  S -->|couleur du site| C[CMS]
  S -->|recherche de diagnostics| O[CIM-11 de l'OMS]
```

Le navigateur appelle l'API **directement** : le serveur Next.js ne relaie pas les données. Il sert les pages, gère la session et fait deux appels que le navigateur ne doit pas faire lui-même : la connexion et la recherche de diagnostics, qui utilise un secret.

## Dossiers

| Dossier | Contenu |
|---|---|
| `src/app` | Routes. Une page assemble des modules ; elle porte peu de logique |
| `src/features` | Un dossier par domaine : voir [MODULES.md](MODULES.md) |
| `src/components/ui` | Composants de base (boutons, dialogues, formulaires, `Can`…) |
| `src/components/layouts` | Cadre de l'application et menu latéral |
| `src/lib` | Client d'API, connexion, permissions, brouillons, dictée |
| `src/config` | Variables d'environnement, adresses des pages, délais |
| `src/hooks` | Hooks partagés |
| `src/stores` | État global de l'interface |
| `src/types`, `src/utils` | Types et fonctions partagés |
| `src/styles` | `globals.css` (application) et `site-public.css` (pages publiques) |
| `src/testing` | Serveur MSW et aides de test |
| `src/middleware.ts` | Contrôle d'entrée, exécuté avant chaque page interne |
| `e2e` | Tests Playwright |

Dans un module, on trouve seulement les sous-dossiers utiles :

```text
src/features/<module>/
├── api/         # un fichier par point d'API : appel + hook TanStack Query
├── components/
├── hooks/
├── stores/
├── types/       # schémas Zod et types
└── utils/
```

Les adresses des pages se prennent dans `src/config/paths.ts`, pas dans des chaînes écrites à la main. Ce fichier déclare aussi quelques adresses sans page : vérifier dans [ECRANS.md](ECRANS.md) qu'une route existe.

## Règle d'import

```mermaid
flowchart LR
  P["Partagé : components, config, hooks, lib, stores, types, utils"] --> F[features] --> A[app]
```

La flèche se lit « peut être importé par ». Un module n'importe jamais un autre module, et le code partagé n'importe ni un module ni une page. Quand un écran a besoin de deux modules, c'est la page qui les assemble. Par exemple, `src/app/_shell.tsx` réunit le cadre partagé et la cloche du module `notifications`.

ESLint fait respecter cette règle : `.eslintrc.cjs` construit les zones à partir de la liste des dossiers de `src/features`, donc un nouveau module est couvert sans réglage. Il refuse aussi les imports circulaires et les noms de fichiers qui ne sont pas en `kebab-case`.

On évite les fichiers `index.ts` qui réexportent un dossier. Il en reste quelques-uns, surtout dans `src/components/ui`.

## Rendu serveur et rendu client

Presque toutes les pages internes sont des composants client (`'use client'`) : elles chargent leurs données dans le navigateur avec TanStack Query. Les pages de connexion et la plupart des pages publiques sont rendues côté serveur, puis confient les formulaires à des composants client.

La mise en page racine, `src/app/layout.tsx`, est en `force-dynamic`. Les réglages lus au démarrage du conteneur sont donc pris en compte sans refaire le build.

`src/app/provider.tsx` installe, de l'extérieur vers l'intérieur :

1. la barrière d'erreur React ;
2. la session NextAuth, puis `SessionConservee` ;
3. le thème ;
4. TanStack Query ;
5. les animations (elles respectent « réduire les animations ») et les infobulles ;
6. les messages à l'écran, la connexion temps réel et `InternalAppGuard`.

TanStack Query est réglé ainsi : une donnée est fraîche 60 secondes, pas de nouvel essai automatique, pas de rechargement au retour sur l'onglet.

## Entrée dans l'application

```mermaid
flowchart TD
  R[Adresse demandée] --> D{"Racine du domaine public ?"}
  D -->|oui| SP[Site public]
  D -->|non| P{"Page publique ?"}
  P -->|oui| OK[Affichée]
  P -->|non| J{"Session ?"}
  J -->|non| L["/auth/login"]
  J -->|oui| Z{"Zone ouverte à ce compte ?"}
  Z -->|oui| OK
  Z -->|non| U["/unauthorized, ou /administration pour un ADMIN"]
```

Le contrôle est fait deux fois : par `src/middleware.ts` côté serveur et par `src/lib/internal-app-guard.tsx` côté navigateur. Les deux lisent les mêmes fonctions de `src/lib/authorization.ts`. Ils doivent rester d'accord.

Ce premier contrôle dépend du rôle :

- `ADMIN` est un rôle technique, sans accès aux dossiers. Il n'ouvre que `/administration`, `/admin`, `/parametres`, `/sites`, `/signalements`, `/gestion/rendez-vous`, `/notifications` et `/profil`.
- `DATA_ENTRY` n'ouvre pas `/gestion`, `/facturation`, `/configuration/prestations`, `/assistant-ia` et `/rapports-ia`. L'adresse du refus porte le code du droit qui manque (`/unauthorized?droit=…`) ; la page l'écrit en mots, avec `src/lib/libelles-droits.ts`.

`accueilDuRole()` donne la page d'arrivée de chaque rôle : vue d'ensemble pour `ADMIN` et `SUPERUSER`, « Ma journée » pour `TECHNICIEN` et `DATA_ENTRY`, tableau de bord pour les autres. La connexion, la racine, le logo, le refus et la page introuvable s'en servent tous.
- `STAFF`, `DOCTEUR`, `TECHNICIEN` et `SUPERUSER` passent partout ; chaque écran applique ensuite ses permissions.

## Connexion et session

La connexion passe par NextAuth (`src/lib/auth-options.ts`). `AUTH_MODE` choisit le fonctionnement :

| Mode | Page de connexion |
|---|---|
| `legacy` (défaut) | Adresse e-mail et mot de passe, vérifiés par l'API |
| `dual` | Les deux possibilités |
| `keycloak` | Keycloak seul. La page l'ouvre directement ; « mot de passe oublié » renvoie à la connexion |

`AUTH_MODE` doit correspondre à `AUTH_BACKEND_MODE` côté API. Le poste local utilise `keycloak` ; la recette et la production sont encore en `legacy`. Une valeur inconnue, ou `KEYCLOAK_ISSUER` absent hors `legacy`, empêche le démarrage.

### Avec Keycloak

```mermaid
sequenceDiagram
  participant N as Navigateur
  participant S as Serveur Next.js
  participant K as Keycloak
  participant A as GuissAPI
  N->>S: /auth/login
  S->>N: redirection (PKCE, state, nonce)
  N->>K: identifiants
  K->>N: code à usage unique
  N->>S: code
  S->>K: échange du code contre les jetons
  S->>A: GET /auth/me/ avec le jeton d'accès
  alt compte connu et actif
    A->>S: identité et rôle
    S->>N: cookie de session chiffré, httpOnly
  else refus (401 ou 403)
    S->>K: fermeture de la session
    S->>N: /auth/login avec « compte non habilité »
  end
```

Le client Keycloak `guiss-ui` est public : il n'a pas de secret. **Le rôle vient toujours de l'API**, jamais du jeton Keycloak. Si l'API ne répond pas, la page annonce un service indisponible et non un compte refusé.

### Avec le mot de passe

Le serveur Next.js envoie les identifiants à `/auth/jwt/login/`. Trop d'essais et panne du serveur donnent deux messages différents.

### Durée et renouvellement

La session dure 7 jours. Le cookie contient le jeton d'accès, le jeton de renouvellement et l'identité. Le navigateur ne reçoit que le jeton d'accès, l'identité et le rôle, jamais le jeton de renouvellement.

Peu avant l'expiration (`AUTH_MARGE_S`), le serveur demande un nouveau jeton à l'API ou à Keycloak. `src/lib/session-refresh.ts` regroupe les demandes simultanées et garde le résultat en mémoire quelques minutes. Cette mémoire est locale au processus : elle suppose **un seul conteneur** d'interface.

Une panne n'est pas une déconnexion. Seul un refus clair termine la session. Pendant une coupure, `SessionConservee` garde la dernière session connue et réessaie.

La déconnexion ferme aussi la session Keycloak, vide le cache et efface les brouillons d'examen (`src/lib/auth.tsx`, et l'événement `signOut` de `src/lib/auth-options.ts`).

## Appel à l'API

```mermaid
sequenceDiagram
  participant E as Écran
  participant H as Hook du module
  participant C as api-client
  participant A as GuissAPI
  E->>H: usePatients()
  H->>C: api.get('/depistage/patients/')
  C->>C: lit la session, pose le délai
  C->>A: requête + Authorization Bearer
  alt 401
    C->>C: relit la session
    C->>A: rejoue une fois si le jeton a changé
  end
  A->>C: réponse
  C->>H: données, ou ApiError + message à l'écran
```

`src/lib/api-client.ts` est un client maison construit sur `fetch`. Il offre `api.get`, `post`, `put`, `patch`, `delete` et `upload`. Un composant n'appelle pas `api` : il passe par le hook de son module.

```ts
export const getExemples = (params?: Params): Promise<Exemple[]> =>
  api.get('/exemples/', { params });

export const useExemples = (params?: Params) =>
  useQuery({ queryKey: ['exemples', params], queryFn: () => getExemples(params) });
```

À connaître :

- **Délais** : 60 secondes pour un écran, plus pour les PDF, les fichiers et l'IA. Ils se règlent dans `src/config/delais.ts`.
- **Envoi unique** : la création d'un patient ou d'un conducteur porte un en-tête `Idempotency-Key` (`src/lib/envoi-unique.ts`). Un second envoi après une coupure ne crée pas de doublon.
- **Listes complètes** : `src/lib/fetch-all-pages.ts` parcourt les pages d'une liste paginée, dans la limite de dix pages.
- **Fichiers** : `src/utils/download-pdf.ts` télécharge les PDF.
- **Exceptions à `api`** : les fichiers binaires, la réponse de l'assistant en flux, le ticket temps réel et les lectures faites côté serveur appellent `fetch`.

Le serveur Next.js expose deux routes : `/api/auth/*` (NextAuth) et `/api/icd/search`, qui interroge la classification CIM-11 de l'OMS pour un utilisateur connecté.

## Erreurs

| Réponse | Ce que fait le client |
|---|---|
| 401, session finie | Message, puis déconnexion |
| 401, renouvellement impossible à cause d'une panne | « Connexion interrompue », la session est gardée |
| 403 | Les droits sont relus. « Action refusée : vos droits ont changé » si c'est vrai, sinon « Accès refusé ». Rien avec `silentForbidden` |
| 429 | « Limite atteinte », avec l'attente si l'API la donne |
| Pas de réponse à temps | Erreur ; pour un enregistrement, « Pas de réponse du serveur » |
| Autre erreur | Message tiré de la réponse de l'API |

Un hook qui affiche lui-même l'erreur passe `silentErrors` ou `silentStatusCodes`, sinon l'utilisateur voit deux messages. Les erreurs imbriquées de Django REST (`{patient: {phone_number: [...]}}`) sont mises à plat par `flattenFieldErrors()` dans `src/types/api.ts`.

Une erreur de rendu est reprise par `src/app/error.tsx`, ou par celui de `gestion` et de `configuration`. En dernier recours, la barrière de `provider.tsx` s'affiche.

## État

| Nature | Outil |
|---|---|
| Données du serveur | TanStack Query. Ne jamais les recopier dans un store |
| État d'un composant | `useState`, `useReducer` |
| Filtres, page, onglet | Adresse de la page (`useSearchParams`, `use-persistent-tab-state`) |
| Interface partagée | Zustand |
| Formulaires | React Hook Form et Zod |

Stores Zustand : messages à l'écran (`components/ui/notifications`), mode plein soleil, avancement d'un rapport, panneau de document, garde de navigation (`src/stores`), état du temps réel (`features/notifications/stores`).

Les **brouillons d'examen** (`src/lib/brouillons-examen.ts`) sont dans le `sessionStorage` de l'onglet, jamais dans `localStorage` : les postes sont partagés et ce sont des données de santé. Un brouillon contient les champs modifiés et des identifiants, sans nom de patient. Il disparaît avec l'onglet, à la déconnexion, après l'enregistrement ou à son échéance.

## Temps réel

```mermaid
sequenceDiagram
  participant N as Navigateur
  participant A as GuissAPI
  N->>A: POST /notifications/ws-ticket/ (Bearer)
  A->>N: ticket court
  N->>A: WebSocket /ws/notifications/?ticket=…
  A->>N: message
  N->>N: recharge les listes, affiche un message
```

Le jeton de session n'est jamais mis dans l'adresse du WebSocket : un ticket le remplace. Un message fait recharger les données concernées ; il ne sert pas de source de données. Les notifications du navigateur gardent un texte neutre, sans information sur un patient.

Si la connexion tombe, elle est relancée avec une attente croissante, de 1 à 30 secondes. Si la demande de ticket échoue, il n'y a pas de nouvel essai avant le prochain jeton ou le rechargement de la page. Le code est dans `features/notifications/hooks/use-notification-socket.ts`.

La réponse de l'assistant IA utilise un autre moyen : un flux HTTP lu par `features/ai-reports/api/chat-stream.ts`.

## Permissions à l'écran

**L'écran cache, l'API décide.** Masquer un bouton évite une action inutile ; cela ne protège rien. Chaque droit doit être vérifié par GuissAPI.

Deux systèmes cohabitent :

| | Permissions du client | Capacités du serveur |
|---|---|---|
| Fichier | `src/lib/authorization.ts` | `src/lib/capabilities.ts` |
| Forme | `patients:view` | `patients.read` |
| Origine | Liste fixe par rôle, dans le code | `GET /users/me/capabilities/`, réglable dans l'écran Permissions |

`src/lib/permission-capability-map.ts` relie les deux. Quand une permission y figure, c'est la capacité du serveur qui compte dès qu'elle est chargée. Les permissions absentes de ce fichier, par exemple celles de la facturation et des rendez-vous, suivent encore le rôle.

Trois façons de tester :

- `<Can permission="sites:create">` autour d'un bouton. Sans `fallback`, rien ne s'affiche en cas de refus. Tant que le serveur n'a pas répondu, la place du bouton reste vide. La propriété `capability` nomme la capacité quand elle ne se déduit pas de la permission ;
- `<CapabilityGate capability={CAPABILITY.CONFIG_VIEW}>` autour du contenu d'une page, ou `<PageGardee>` (`src/app/_page-gardee.tsx`) autour d'une page entière. Le refus nomme le droit qui manque ; une panne dit que ce n'est pas un refus et laisse réessayer ;
- `hasCapability()` et `hasPermission()` dans une condition. `hasPermission()` ne regarde que le rôle.

`src/lib/veille-droits.tsx` compare les droits à chaque relecture et prévient la personne s'ils ont changé.

Le menu est dans `src/components/layouts/menu.ts` : une liste d'entrées avec leur droit, puis l'ordre et les groupes de chaque rôle. Le rôle ne décide que de l'ordre. Une capacité accordée par un groupe ajoute son entrée.

Pour un nouvel écran : tester une capacité, jamais un nom de rôle. Certains endroits testent encore le rôle, dont le bouton d'ordonnance et la validation de la conclusion. Ne pas s'en servir de modèle.

Une entrée de menu masquée ne ferme pas l'adresse. Si la page doit être réservée, elle porte son propre contrôle : la colonne « Contrôle dans la page » de [ECRANS.md](ECRANS.md) le montre.

## Apparence

Les couleurs sont des variables CSS définies dans `src/styles/globals.css` et reprises par `tailwind.config.cjs`. Un composant utilise `bg-primary` ou `text-muted-foreground`, pas une couleur écrite en dur.

- **Clair et sombre** : `next-themes` pose la classe `dark` sur `<html>`. Par défaut, l'application suit le système.
- **Plein soleil** : fort contraste et grandes cibles, pour une tablette dehors. La classe `soleil` prend le dessus sur le mode sombre. Le choix est gardé sur l'appareil, et un petit script l'applique avant le premier affichage. Son bouton est sur les écrans d'examen et sur les pages qui le demandent (`soleil` sur `AppShell`) ; tant que le mode est actif, il reste partout pour pouvoir en sortir.
- **Écran tactile** : les boutons, champs et onglets passent à 44 px de haut (classe `cible`).
- **Moins de mouvement** : si l'appareil le demande, toutes les animations s'arrêtent.
- **Pages publiques** : elles utilisent `site-public.css`. Leur couleur, bleue ou noire, est réglée dans le CMS et lue par `src/lib/couleur-du-site.ts`. Si le CMS ne répond pas, elles restent bleues.

### Composants partagés

Les composants de la maquette sont dans `src/components/ui`. `/dev/composants` les montre tous. Les prendre avant d'écrire une couleur ou un bloc à la main.

| Composant | Import (`@/components/ui/…`) | Pour |
|---|---|---|
| `Badge` | `badge/badge` | Un état (`neutre`, `info`, `succes`, `alerte`, `danger`) ou un type d'examen (`adulte`, `enfant`, `conducteur`), en `variant`. Toujours avec le mot |
| `Chiffre` | `chiffre/chiffre` | Grand chiffre et libellé, sans icône ; lien avec `href`, filtre avec `onClick` et `actif`. `valeur={undefined}` affiche « — » |
| `ListeLignes`, `LigneLien` | `ligne-lien/ligne-lien` | Liste dont chaque ligne mène à une page. Colonnes par `className` : `sm:grid-cols-[76px_minmax(0,1fr)_auto]` |
| `PastillePassage` | `pastille-passage/pastille-passage` | Numéro de passage : `attente`, `courant`, `fini` |
| `Bandeau` | `bandeau/bandeau` | Message qui reste dans la page : `alerte`, `anormal` (échec de chargement), `info` |
| `PhraseLecture` | `phrase-lecture/phrase-lecture` | Phrase qui explique les chiffres ou le graphique |
| `EtatVide` | `etat-vide/etat-vide` | Liste vide et suite possible. Jamais pour une erreur |
| `EtatFerme` | `etat-ferme/etat-ferme` | Écran que le serveur n'ouvre pas, avec `estFerme(erreur)` |
| `Segments` | `segments/segments` | Choix court : `usage="filtre"`, ou `usage="reponse"` pour une question. `valeur={null}` : rien n'est choisi |
| `QuestionOuiNon` | `segments/question-oui-non` | Question d'un formulaire clinique : Oui, Non, et « Non renseigné » si besoin. Aucune réponse d'avance |
| `ChampNombre` | `champ-nombre/champ-nombre` | Mesure tapée avec virgule ou point, effaçable ; vide vaut `null`, jamais 0 |
| `PiedEcran` | `pied-ecran/pied-ecran` | Bas d'un écran de saisie : « Enregistrer et continuer » et le retour de l'envoi |
| `TabsList` | `tabs/tabs` | Onglets d'une page : cadre gris, ou soulignés avec `variant="ligne"` |
| `OngletsLiens`, `PastilleFait` | `onglets-liens/onglets-liens` | Onglets soulignés qui changent d'adresse ; pastille « fait » |
| `PuceFiltre`, `PuceRetirable` | `puce-filtre/puce-filtre` | Filtre à bascule ; filtre choisi, avec sa croix |
| `CarteGraphique` | `carte-graphique/carte-graphique` | Carte d'un graphique avec effectif, légende et « Voir en tableau » |
| `TableauGraphique` | `carte-graphique/tableau-graphique` | « Voir en tableau » seul, pour un graphique hors carte |
| `COULEUR_SERIE` | `carte-graphique/series` | Couleur d'une série : `fill={COULEUR_SERIE.enfant}` |
| `LienExplorer` | `lien-explorer/lien-explorer` | Petit lien bleu pâle : « Voir les examens » |
| `LibelleSection` | `libelle-section/libelle-section` | Petit titre gris en capitales |
| `Button` | `button` | Bouton de 32 px ; `isLoading`, `icon`, `variant="saved"` |
| `Input`, `Checkbox` | `input`, `checkbox/checkbox` | Les mêmes que dans `form` |
| `ChampSaisie`, `LigneLue` | `champ-saisie/champ-saisie` | Champ avec libellé, refus et avis, en pile ou en ligne ; la même ligne en lecture, dans une `<dl>` |
| `CarteReglage` | `carte-reglage/carte-reglage` | Carte d'un groupe de réglages : titre, étiquette, champs, bande d'enregistrement ; `classeLectureSeule` garde les valeurs lisibles sans droit de modifier |
| `Initiales` | `initiales/initiales` | Pastille d'initiales, colorée par type de patient |
| `PiedPages` | `pied-pages/pied-pages` | « Page 1 sur 3 », Précédent et Suivant ; rien s'il n'y a qu'une page |

L'en-tête se règle sur `AppShell` : `fil` (écrans parents), `info` (à droite du titre), `headerActions` (boutons, puis « Site du jour »), `soleil` et `theme`.

Trois pièges de Tailwind 3 avec ces jetons, sans erreur à l'écran ni au build :

- `bg-primary/10` ne produit rien : l'opacité ne marche pas sur une variable CSS. Prendre `bg-primary-subtle`, `bg-warning-subtle`… ;
- `aria-invalid:` n'existe pas. Écrire `aria-[invalid=true]:` ;
- l'anneau de focus est déjà posé pour tout le monde dans `globals.css`. `outline-none` l'enlève.

## Sécurité

`next.config.mjs` ajoute ces en-têtes à toutes les réponses :

| En-tête | Effet |
|---|---|
| `Content-Security-Policy` | Limite les origines des scripts, connexions, images et cadres |
| `X-Frame-Options: DENY` et `frame-ancestors 'none'` | L'application ne peut pas être affichée dans un cadre |
| `X-Content-Type-Options: nosniff` | Le navigateur ne devine pas le type d'un fichier |
| `Referrer-Policy` | N'envoie que l'origine vers un autre site |
| `Permissions-Policy` | Micro permis pour la dictée ; caméra et position interdites |

L'adresse de l'API autorisée par la CSP vient de `NEXT_PUBLIC_API_URL` : elle est figée au build. Une nouvelle origine, par exemple un autre stockage de fichiers, doit être ajoutée dans ce fichier, sinon le navigateur la bloque. Les scripts en ligne restent permis ; `'unsafe-eval'` ne l'est qu'en développement.

Autres règles :

- après la connexion, le retour n'est accepté que vers la même origine ;
- le HTML saisi dans une description d'événement est nettoyé avant l'affichage (`features/events/utils/html-description.ts`) ;
- une variable `NEXT_PUBLIC_*` est lisible par tout visiteur : jamais de secret dedans.

## Image Docker et intégration continue

Le `Dockerfile` construit une image en trois étapes (`output: 'standalone'`) qui tourne sans droits d'administration. Les variables `NEXT_PUBLIC_*` sont des arguments de build ; les autres se règlent au lancement.

| Workflow | Quand | Ce qu'il fait |
|---|---|---|
| `.github/workflows/tests.yml` | Pull request | Vitest avec couverture ; Playwright vers `main` ou à la demande |
| `.github/workflows/nextjs.yml` | Pull request et push | ESLint, types et build ; sur push, tests, image et demande de déploiement |

Une pull request limitée à la documentation ne lance pas Vitest.
