# Écrans

Retour au [sommaire](README.md).

Cette page liste toutes les routes de `src/app`.

- **Menu** : permission ou capacité qui fait apparaître l'entrée dans `src/components/layouts/menu.ts`, qui donne aussi l'ordre et les groupes de chaque rôle. Un tiret signifie que la page n'a pas d'entrée propre.
- **Contrôle dans la page** : ce que la page vérifie elle-même. « Aucun » signifie que l'adresse tapée à la main affiche la page ; l'API refuse alors les données si le droit manque.

« Provisoire » : la maquette range cette page ailleurs. L'entrée part quand cet ailleurs est livré.

Le contrôle d'entrée par zone s'applique avant ces deux colonnes : voir [Entrée dans l'application](ARCHITECTURE.md#entrée-dans-lapplication). Une permission s'écrit `patients:view` ; une capacité du serveur s'écrit `patients.read`. La différence est expliquée dans [Permissions à l'écran](ARCHITECTURE.md#permissions-à-lécran).

## Accueil et dossiers

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/` | Renvoie vers l'accueil du rôle, ou vers le site public sur le domaine racine | — | Aucun | — |
| `/tableau-de-bord` | Tableau de bord, par métier | Tous sauf `ADMIN` ; technicien et agent de saisie renvoyés vers `/ma-journee` | Liens et compteurs selon les droits | [dashboard](MODULES.md#dashboard), [a-relire](MODULES.md#a-relire) |
| `/ma-journee` | Examens du jour à reprendre ou à ouvrir | Technicien, agent de saisie | `exams.read` | [dashboard](MODULES.md#dashboard) |
| `/patients` | Tous les patients : adultes, enfants, conducteurs. `?type=adulte`, `enfant` ou `conducteur` | `patients.read` | Corbeille : `patients:delete` | [patients](MODULES.md#patients), [exams](MODULES.md#exams), [drivers](MODULES.md#drivers) |
| `/patients/[id]` | Fiche d'un patient, conducteur compris : onglets Examens et Identité (`?tab=identite`) | — | `patients.read`. Boutons : `patients:edit`, `patients:restore`, `exams.create` | [patients](MODULES.md#patients), [exams](MODULES.md#exams), [drivers](MODULES.md#drivers) |
| `/patients/corbeille` | Fiches à la corbeille, tous types | — | `patients.delete`. Effacement définitif : super-utilisateur | [patients](MODULES.md#patients) |
| `/conducteurs/[id]` | Ancienne adresse : renvoie vers la fiche du patient | — | `patients.read` | [drivers](MODULES.md#drivers) |
| `/conducteurs/analytics` | Ancienne adresse : renvoie vers `/analytics?onglet=conducteurs` | — | Aucun | [analytics](MODULES.md#analytics) |

## Examens

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/exams` | Tous les examens. `?type=adulte`, `enfant` ou `conducteur` ; `?etat=cours` ou `fini` | `exams.read` | `exams.read`. Suppression : `exams:delete`. Site : `exams:edit-site` | [exams](MODULES.md#exams) |
| `/exams/adult/[id]` | Saisie d'un examen adulte, par étapes. `new` à la place du numéro crée l'examen. `?section=technical&sub=refraction` ouvre un écran précis. La dernière étape conclut, termine et rouvre | — | Étapes et saisie : selon les capacités. Conclusion : `exams.conclusion.write`, sinon écran réservé. PDF et partage : `patients.egress`. Ordonnance et validation : selon le rôle | [exams](MODULES.md#exams) |
| `/exams/child/[id]` | Saisie d'un examen enfant, même principe | — | Comme l'adulte ; mesures : `exams.technical.write`, compléments : `exams.clinical.write`, sinon lecture seule | [exams](MODULES.md#exams) |
| `/exams/adult/[id]/partager`, `/exams/child/[id]/partager` | Lien de consultation d'un examen terminé, sauf celui d'un conducteur | — | `patients.egress` | [exams](MODULES.md#exams) |

## Suivi, statistiques et IA

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/analytics` | Analytiques, en sept onglets (`?onglet=`) | `analytics:view` | `analytics:view` | [analytics](MODULES.md#analytics) |
| `/a-relire` | Relectures suggérées, personnes à orienter, examens à relire | Super-utilisateur : `analytics:view` et `patients.read`. Le médecin y va depuis le tableau de bord | `patients.read` | [a-relire](MODULES.md#a-relire) |
| `/signalements` | Signalements reçus et envoyés | Tous (provisoire) | Aucun : l'API ne rend que ceux de l'utilisateur | [signalements](MODULES.md#signalements) |
| `/assistant-ia` | Nouveau carnet de questions | `ai.chat.access` | `ai.chat.access` | [ai-reports](MODULES.md#ai-reports) |
| `/assistant-ia/[conversationId]` | Carnet commencé | — | `ai.chat.access` | [ai-reports](MODULES.md#ai-reports) |
| `/rapports-ia` | Rapports produits par l'IA | `ai.reports.view`, sauf l'accueil | `ai-reports:view` ; création : `ai-reports:generate` | [ai-reports](MODULES.md#ai-reports) |
| `/rapports-ia/[id]` | Lecture, correction, validation et diffusion d'un rapport | — | `ai-reports:view` ; `ai-reports:approve` ; `ai-reports:deliver` | [ai-reports](MODULES.md#ai-reports) |

## Agenda, journées et facturation

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/gestion/rendez-vous` | Rendez-vous du jour et de la semaine | `appointments:view` | Gestes : `appointments:edit` ; facture : `billing.view`, « Facturer » : `billing.manage` | [appointments](MODULES.md#appointments), [billing](MODULES.md#billing) |
| `/gestion/rendez-vous/config` | Réglages de l'agenda | — (bouton dans Rendez-vous) | `settings:view` ; modifier : `config.manage` | [appointments](MODULES.md#appointments) |
| `/gestion/evenements` | Événements | `events:view` | `events:view` ; rétablir ou rouvrir : `config.manage` | [events](MODULES.md#events) |
| `/gestion/evenements/nouveau` | Création d'un événement | — | `events:view` | [events](MODULES.md#events) |
| `/gestion/evenements/[id]/modifier` | Modification d'un événement | — | `events:view` | [events](MODULES.md#events) |
| `/gestion/evenements/[id]/inscriptions` | Inscrits et pointage | — | `events:view` | [events](MODULES.md#events) |
| `/facturation` | Factures, encaissement, nouvelle facture | `billing.view` | `billing.view` ; créer, encaisser, annuler : `billing.manage` | [billing](MODULES.md#billing) |
| `/configuration/prestations` | Prestations et prix | `billing.view` | `billing.view` ; modifier : `billing.manage` | [billing](MODULES.md#billing) |

## Réglages et compte

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/sites` | Sites de dépistage | `config.view`, sauf l'agent de saisie | `config.view` | [sites](MODULES.md#sites) |
| `/parametres` | Rubriques : réglages, assistant IA, agenda, facturation, établissement, médicaments | `config.view`, sauf l'agent de saisie | Facturation : `billing.view` ; établissement : `config.view` ; les autres : `config.manage` | [reglages](MODULES.md#reglages), [appointments](MODULES.md#appointments), [billing](MODULES.md#billing), [clinic](MODULES.md#clinic), [medicaments-admin](MODULES.md#medicaments-admin) |
| `/parametres/notifications` | Règles d'envoi des notifications | — | `notifications.reglages` | [notifications](MODULES.md#notifications) |
| `/parametres/canaux-assistant` | Accès à l'assistant par WhatsApp et e-mail | `admin:agent-channels` | `admin:agent-channels` | [agent-channels](MODULES.md#agent-channels) |
| `/notifications` | Notifications, personnes à appeler, envois | Tous | Appels et envois : `notifications.appels` ; lien vers les réglages : `notifications.reglages` | [notifications](MODULES.md#notifications) |
| `/profil` | Mon profil : compte, mot de passe, droits, déconnexion | Tous, en bas du menu | Aucun | [users](MODULES.md#users) |

## Administration

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/administration` | Vue d'ensemble | `analytics.admin` | `analytics.admin` | [administration](MODULES.md#administration) |
| `/admin/utilisateurs` | Comptes. L'accueil lit la liste ; l'administration crée, désactive et ouvre la fiche | `users:view` | `users:view` ; gestes : `admin:users` et un rang inférieur | [admin](MODULES.md#admin) |
| `/admin/utilisateurs/depart` | Procédure de départ : désactiver le compte, le sortir des groupes, délier ses canaux. `?compte=` le choisit | Aucun (lien dans la liste) | `admin:users` et un rang inférieur | [admin](MODULES.md#admin) |
| `/administration/permissions` | Droits : onglets Groupes et Personnes (`?onglet=`, `?groupe=`, `?compte=`) | `permissions.manage` | `permissions.manage` | [administration](MODULES.md#administration) |
| `/administration/securite` | Journal de sécurité | `security.audit.view` | `security.audit.view` | [administration](MODULES.md#administration) |
| `/administration/journal` | Journal des modifications | `security.audit.view` | `security.audit.view` | [administration](MODULES.md#administration) |
| `/administration/journal-lectures` | Journal des lectures | `logs.reads.view` | `logs.reads.view` | [administration](MODULES.md#administration) |
| `/administration/qualite` | Qualité des données, en six onglets (`?onglet=`) ; quatre pour l'agent de saisie | `quality:view` | `quality:view`. Boutons : `quality.arbitrate`, `quality.clean`, `quality.signal` | [qualite](MODULES.md#qualite) |
| `/administration/arbitrages` | Valeurs à arbitrer | — (lien de Qualité et du tableau de bord) | `quality.arbitrate` | [qualite](MODULES.md#qualite) |
| `/administration/regles-de-saisie` | Règles de saisie et leur source | Médecin ; `ADMIN` et super-utilisateur : rubrique de `/parametres` | Aucun | [regles-saisie](MODULES.md#regles-saisie) |
| `/administration/propositions-ia` | Propositions de l'assistant | `analytics.admin`, et seulement là où l'API sert l'écran | `analytics.admin` | [ai-insights](MODULES.md#ai-insights) |

## Pages sans connexion

| Adresse | Écran | Module |
|---|---|---|
| `/auth/login` | Connexion | [auth](MODULES.md#auth) |
| `/auth/forgot-password`, `/auth/reset-password` | Mot de passe oublié. Renvoient à la connexion en mode `keycloak` | [auth](MODULES.md#auth) |
| `/public/rendez-vous` | Demande de rendez-vous | [appointments](MODULES.md#appointments) |
| `/public/rendez-vous/annuler/[token]` | Annuler ou changer son rendez-vous | [appointments](MODULES.md#appointments) |
| `/public/rendez-vous/replanifier/confirmer/[token]` | Accepter une nouvelle heure | [appointments](MODULES.md#appointments) |
| `/public/evenements` | Renvoie vers l'agenda du site public s'il est configuré | — |
| `/public/evenements/[slug]` | Fiche d'une journée | [events](MODULES.md#events) |
| `/public/evenements/[slug]/inscription` | Inscription | [events](MODULES.md#events) |
| `/public/evenements/inscription/annuler/[token]` | Annuler son inscription | [events](MODULES.md#events) |
| `/dossier/[token]` | Dossier partagé par lien, non indexé | [exams](MODULES.md#exams) |
| `/unauthorized` | Accès refusé : nomme le droit qui manque et ramène à l'accueil du rôle | — |

`/maintenance` est une page d'information ; elle demande une session, car elle ne fait pas partie des adresses publiques. `/dev/composants` montre les composants de base en développement et répond « introuvable » en production, sauf avec `NEXT_PUBLIC_ENABLE_DEV_PAGES`.

## Routes du serveur

| Adresse | Rôle |
|---|---|
| `/api/auth/*` | NextAuth |
| `/api/icd/search` | Recherche de diagnostics CIM-11, réservée à un utilisateur connecté |

## Anciennes adresses

Ces redirections sont dans `next.config.mjs`. Des liens déjà envoyés à des patients les utilisent : ne pas les retirer.

| Ancienne adresse | Nouvelle |
|---|---|
| `/rendez-vous`, `/rendez-vous/*` | `/public/rendez-vous`, `/public/rendez-vous/*` |
| `/evenements`, `/evenements/*` | `/public/evenements`, `/public/evenements/*` |
| `/events/public/[slug]` | `/public/evenements/[slug]` |
| `/landing` | Site public, ou `/public/rendez-vous` s'il n'est pas configuré |
| `/parametres?tab=rappels` | `/parametres/notifications` |
| `/facturation/[id]` | `/facturation` |
| `/conducteurs`, `/conducteurs/corbeille` | `/patients?type=conducteur`, `/patients/corbeille` |
| `/conducteurs/examens` | `/exams?type=conducteur` |
| `/exams/adult`, `/exams/child`, `/exams/incomplete` | `/exams?type=adulte`, `/exams?type=enfant`, `/exams?etat=cours` |
