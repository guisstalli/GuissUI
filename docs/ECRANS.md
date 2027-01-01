# Écrans

Retour au [sommaire](README.md).

Cette page liste toutes les routes de `src/app`.

- **Menu** : permission ou capacité qui fait apparaître l'entrée dans `src/components/layouts/sidebar.tsx`. Un tiret signifie que la page n'a pas d'entrée propre.
- **Contrôle dans la page** : ce que la page vérifie elle-même. « Aucun » signifie que l'adresse tapée à la main affiche la page ; l'API refuse alors les données si le droit manque.

Le contrôle d'entrée par zone s'applique avant ces deux colonnes : voir [Entrée dans l'application](ARCHITECTURE.md#entrée-dans-lapplication). Une permission s'écrit `patients:view` ; une capacité du serveur s'écrit `patients.read`. La différence est expliquée dans [Permissions à l'écran](ARCHITECTURE.md#permissions-à-lécran).

## Accueil et dossiers

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/` | Renvoie vers `/tableau-de-bord`, ou vers le site public sur le domaine racine | — | Aucun | — |
| `/tableau-de-bord` | Tableau de bord | Tous | Liens et compteurs selon les droits | [dashboard](MODULES.md#dashboard), [a-relire](MODULES.md#a-relire) |
| `/patients` | Liste des patients, hors conducteurs | `patients:view` | Aucun | [patients](MODULES.md#patients), [exams](MODULES.md#exams), [drivers](MODULES.md#drivers) |
| `/patients/[id]` | Dossier d'un patient | — | Aucun | [patients](MODULES.md#patients), [exams](MODULES.md#exams) |
| `/patients/corbeille` | Patients supprimés | `patients:view` | Boutons : `patients:restore`, `patients:hard-delete` | [patients](MODULES.md#patients) |
| `/conducteurs` | Liste des conducteurs | `drivers:view` | Aucun | [drivers](MODULES.md#drivers), [patients](MODULES.md#patients) |
| `/conducteurs/[id]` | Dossier d'un conducteur | — | Aucun | [drivers](MODULES.md#drivers), [patients](MODULES.md#patients), [exams](MODULES.md#exams) |
| `/conducteurs/corbeille` | Conducteurs supprimés | `drivers:view` | Boutons : `patients:restore`, `patients:hard-delete` | [drivers](MODULES.md#drivers) |
| `/conducteurs/examens` | Examens des conducteurs | `exams:view` | Aucun | [exams](MODULES.md#exams) |
| `/conducteurs/analytics` | Statistiques des conducteurs | `analytics:view` | `analytics:view` | [analytics](MODULES.md#analytics) |

## Examens

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/exams` | Tous les examens | `exams:view` | Suppression : `exams:delete` | [exams](MODULES.md#exams) |
| `/exams/adult` | Examens adultes | — | Aucun | [exams](MODULES.md#exams) |
| `/exams/child` | Examens enfants | — | Aucun | [exams](MODULES.md#exams) |
| `/exams/incomplete` | Examens non terminés | — | Aucun | [exams](MODULES.md#exams) |
| `/exams/adult/[id]` | Saisie d'un examen adulte. `new` à la place du numéro crée l'examen | — | Ordonnance et conclusion : selon le rôle | [exams](MODULES.md#exams) |
| `/exams/child/[id]` | Saisie d'un examen enfant, même principe | — | Ordonnance et conclusion : selon le rôle | [exams](MODULES.md#exams) |

## Suivi, statistiques et IA

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/analytics` | Statistiques | `analytics:view` | `analytics:view` | [analytics](MODULES.md#analytics) |
| `/a-relire` | Examens à relire | `analytics:view` et `patients.read` | `patients.read` | [a-relire](MODULES.md#a-relire) |
| `/signalements` | Signalements reçus et envoyés | Tous | Aucun : l'API ne rend que ceux de l'utilisateur | [signalements](MODULES.md#signalements) |
| `/assistant-ia` | Nouvelle conversation | `ai-reports:generate` et `ai.chat.access` | `ai.chat.access` | [ai-reports](MODULES.md#ai-reports) |
| `/assistant-ia/[conversationId]` | Conversation | — | `ai.chat.access` | [ai-reports](MODULES.md#ai-reports) |
| `/rapports-ia` | Rapports produits par l'IA | `ai-reports:view` | `ai-reports:view` ; création : `ai-reports:generate` | [ai-reports](MODULES.md#ai-reports) |
| `/rapports-ia/[id]` | Lecture et validation d'un rapport | — | `ai-reports:view` ; `ai-reports:approve` ; `ai-reports:deliver` | [ai-reports](MODULES.md#ai-reports) |

## Agenda, journées et facturation

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/gestion/rendez-vous` | Agenda | `appointments:view` | Actions : `appointments:edit` ; facture : `billing:view` | [appointments](MODULES.md#appointments), [billing](MODULES.md#billing) |
| `/gestion/rendez-vous/config` | Horaires et jours fermés | `appointments:view` | Aucun | [appointments](MODULES.md#appointments) |
| `/gestion/evenements` | Journées de dépistage | `appointments:view` | Rétablir ou rouvrir : `config.manage` | [events](MODULES.md#events) |
| `/gestion/evenements/nouveau` | Création d'une journée | — | Aucun | [events](MODULES.md#events) |
| `/gestion/evenements/[id]/modifier` | Modification d'une journée | — | Aucun | [events](MODULES.md#events) |
| `/gestion/evenements/[id]/inscriptions` | Inscrits, pointage, QR code | — | Aucun | [events](MODULES.md#events), [drivers](MODULES.md#drivers) |
| `/facturation` | Factures | `billing:view` | Aucun | [billing](MODULES.md#billing) |
| `/facturation/[id]` | Une facture et ses paiements | — | Aucun | [billing](MODULES.md#billing) |
| `/configuration/prestations` | Tarifs | `sites:view` | Aucun | [billing](MODULES.md#billing) |

## Réglages et compte

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/sites` | Sites de dépistage | `sites:view` | `config.view` ; boutons : `sites:create`, `sites:hard-delete` | [sites](MODULES.md#sites) |
| `/parametres` | Facturation, clinique, médicaments | `settings:view` | Onglets clinique et médicaments : `settings:manage` | [billing](MODULES.md#billing), [clinic](MODULES.md#clinic), [medicaments-admin](MODULES.md#medicaments-admin) |
| `/parametres/notifications` | Règles d'envoi des notifications | — | `notifications.reglages` | [notifications](MODULES.md#notifications) |
| `/parametres/canaux-assistant` | Accès à l'assistant par WhatsApp et e-mail | `admin:agent-channels` | `admin:agent-channels` | [agent-channels](MODULES.md#agent-channels) |
| `/notifications` | Notifications, personnes à appeler, envois | Tous | Appels et envois : `notifications.appels` ; lien vers les réglages : `notifications.reglages` | [notifications](MODULES.md#notifications) |
| `/profil` | Mon profil | — | Aucun | [users](MODULES.md#users) |

## Administration

| Adresse | Écran | Menu | Contrôle dans la page | Module |
|---|---|---|---|---|
| `/administration` | Vue d'ensemble | `analytics.admin` | `analytics.admin` | [administration](MODULES.md#administration) |
| `/admin/utilisateurs` | Comptes | `admin:users` | `admin:users` | [admin](MODULES.md#admin) |
| `/administration/permissions` | Groupes de permissions | `permissions.manage` | `permissions.manage` | [administration](MODULES.md#administration) |
| `/administration/securite` | Journal de sécurité | `security.audit.view` | `security.audit.view` | [administration](MODULES.md#administration) |
| `/administration/journal` | Journal des modifications | `security.audit.view` | `security.audit.view` | [administration](MODULES.md#administration) |
| `/administration/journal-lectures` | Journal des lectures | `logs.reads.view` | `logs.reads.view` | [administration](MODULES.md#administration) |
| `/administration/qualite` | Qualité des données | `analytics.admin` | Boutons : `quality.arbitrate`, `quality.clean`, `quality.signal` | [qualite](MODULES.md#qualite) |
| `/administration/arbitrages` | Valeurs à arbitrer | `quality.arbitrate` | `quality.arbitrate` | [qualite](MODULES.md#qualite) |
| `/administration/regles-de-saisie` | Règles de saisie et leur source | `analytics.admin` | Aucun | [regles-saisie](MODULES.md#regles-saisie) |
| `/administration/propositions-ia` | Insights et propositions de l'IA | `analytics.admin` | `analytics.admin` | [ai-insights](MODULES.md#ai-insights) |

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
| `/unauthorized` | Accès refusé | — |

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
