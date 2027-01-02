# Modules

Retour au [sommaire](README.md).

Un module est un dossier de `src/features`. Il ne dépend d'aucun autre module : les pages les assemblent ([règle d'import](ARCHITECTURE.md#règle-dimport)).

Les adresses d'API ci-dessous s'ajoutent à `NEXT_PUBLIC_API_URL`. Les permissions sont celles que l'interface teste ; l'API applique les siennes. Pour la liste complète des pages, voir [ECRANS.md](ECRANS.md).

| Domaine | Modules |
|---|---|
| Dossiers et examens | [patients](#patients), [drivers](#drivers), [exams](#exams) |
| Qualité et relecture | [a-relire](#a-relire), [signalements](#signalements), [qualite](#qualite), [regles-saisie](#regles-saisie) |
| Agenda et facturation | [appointments](#appointments), [events](#events), [billing](#billing) |
| Statistiques et IA | [dashboard](#dashboard), [analytics](#analytics), [ai-reports](#ai-reports), [ai-insights](#ai-insights), [agent-channels](#agent-channels) |
| Comptes et administration | [auth](#auth), [users](#users), [admin](#admin), [administration](#administration) |
| Réglages | [reglages](#reglages), [sites](#sites), [clinic](#clinic), [medicaments-admin](#medicaments-admin), [notifications](#notifications) |

## Dossiers et examens

### patients

Dossiers des patients, antécédents, corbeille et aide contre les doublons.

- **Écrans** : `/patients`, `/patients/[id]`, `/patients/corbeille`. « Nouveau patient » est dans `src/app/nouveau-patient-dialog.tsx`.
- **API** : `/depistage/patients/` et ses sous-adresses : `create`, `{id}/edit`, `delete`, `restore`, `hard-delete`, `deleted`, `{id}/antecedent`, `{id}/examens`, `candidats`, `lookup-telephone`, `{id}/corriger-naissance`, `{id}/retirer-statut-conducteur`, `bulk-import`.
- **Permissions** : `patients:view` (menu), `patients:edit`, `patients:delete`, `patients:restore`, toutes arbitrées par le serveur.
- **Composants** : `antecedents-patient` (résumé) et `medical-history-form` (saisie), `fiches-proches` et `telephone-connu` (fiches ressemblantes).

À savoir :

- Un conducteur est un patient : une seule liste, une seule fiche, une seule corbeille. `is_driver` ne sert qu'à la tuile choisie.
- La date de naissance se corrige par `corriger-naissance`, qui garde le motif ; les autres champs par `{id}/edit`.
- Le téléphone est facultatif.
- La création porte une clé d'envoi unique, pour ne pas créer deux dossiers après une coupure.
- `has_antecedents` doit être envoyé avec les antécédents : sans antécédent déclaré, le serveur vide les champs liés.

### drivers

Dossier de conduite d'un patient : permis et accidents.

- **Écrans** : onglet Identité de `/patients/[id]`, « Nouveau patient », et `/conducteurs/[id]` qui renvoie vers la fiche.
- **API** : `/conducteurs/` : `create`, `create-for-patient`, `{id}/edit`, `{id}/accidents`, `restore`.
- **Permissions** : celles des patients. Rendre un statut demande `patients:restore`.
- **Composants** : `champs-permis` (création et fiche).

À savoir :

- `create` crée le conducteur et sa fiche patient ; `create-for-patient` ajoute le statut de conducteur à un patient existant.
- Les règles du permis (refus et avis) sont dans `types/permis.ts`. Aucune réponse n'est choisie d'avance.
- Un dossier archivé répond 404 alors que `has_driver` reste vrai : `useDossierConducteur` fait la différence.
- Les accidents passent par `{id}/accidents`, qui remet la conclusion « à valider ».
- Zéro accident est incompatible avec une date de dernier accident.

### exams

Saisie et lecture des examens adultes et enfants. C'est le module le plus délicat.

- **Écrans** : `/exams` et ses pages, `/dossier/[token]`. `liste-examens` fusionne adultes et enfants. Le fil de commentaires sert aussi dans `/patients/[id]`.
- **API** :

| Sujet | Adresses |
|---|---|
| Examen adulte | `/depistage/examens/adultes/` : `create`, `{id}/section`, `add-technical`, `add-clinical`, `complete`, `uncomplete`, `delete` |
| Examen enfant | `/depistage/examens/enfants/` : `create`, `{id}/technical`, `{id}/clinical`, `complete`, `uncomplete`, `delete` |
| Conclusion et PDF | `{id}/conclusion/valider`, `conclusion/pdf`, `report/pdf` |
| Rappels de conclusion | `/analytics/rappels/{type}/{id}/` |
| Ordonnances | `{id}/ordonnance`, `ordonnance/prefill`, `ordonnances`, `/depistage/ordonnances/{id}/download/` |
| Pièces jointes | `/depistage/clinical-examens/{id}/attachments/`, `/depistage/attachments/{id}/` |
| Commentaires | `{type}/{id}/comments`, `/depistage/comments/{id}/` |
| Conduite | `/conducteurs/exams/{id}/driver-experience/`, `/conducteurs/exams/{id}/accidents-confirmation/` |
| Réglages lus | `/depistage/bornes-saisie/`, `/depistage/protocole/motifs-mesures/` |
| Partage | `/share/create/`, `/share/{token}/` |

- **Étapes** : `utils/etapes-examen.ts` déduit les étapes du panneau de gauche des capacités du compte (`exams.technical.write`, `exams.clinical.write`, `exams.conclusion.write`, `patients.write`) ; `utils/parcours-examen.ts` dit quel écran suit et quels blocs il enregistre.
- **Permissions** : `exams:view` (menu), `exams:delete`. L'ordonnance et la validation de la conclusion testent encore le rôle.
- **Hooks** : `use-adult-exam-page` et `use-child-exam-page` portent chaque page ; `use-saisie-examen` gère l'enregistrement, les brouillons et les conflits ; `use-terminer-examen` enchaîne conclusion, ordonnance et fin ; `use-ordonnance-en-cours` garde l'ordonnance en cours d'écriture.
- **Composants** : un formulaire par groupe de mesures dans `components/forms`, des panneaux par section, `partage-examen`. La dernière étape est dans `components/conclusion` (`etape-conclusion`), commune à l'adulte, au conducteur et à l'enfant.

#### Comment un examen s'enregistre

1. Chaque section s'enregistre seule : un examen se remplit en plusieurs fois, souvent par plusieurs personnes.
2. `valider-section.ts` contrôle la section avant l'envoi. Sans lui, les règles Zod ne s'appliqueraient pas, car la page n'utilise pas la soumission normale du formulaire. Une valeur restée telle que le serveur l'a rendue (`utils/base-saisie.ts`) n'est pas jugée : un dossier ancien s'enregistre sans être corrigé d'office.
3. La fiche de conduite et les antécédents n'ont pas de version : leur écran les relit avant d'écrire, et n'envoie rien si un collègue les a changés entre-temps.
4. Si quelqu'un a modifié l'examen entre-temps, l'API répond 409. `fusion-saisie.ts` réunit les deux saisies champ par champ. Quand le même champ a changé des deux côtés, `conflits-saisie-dialog` demande de choisir.
5. Les champs non enregistrés sont gardés dans un [brouillon](ARCHITECTURE.md#état).
6. Un examen terminé est en lecture seule. Il faut le rouvrir pour le modifier. Seuls les antécédents, qui sont à la fiche du patient, se corrigent encore.
7. Une mesure exigée mais absente n'empêche pas de terminer : la conclusion demande un motif, dans la page.
8. L'API refuse de terminer un examen dont la conclusion n'est pas validée par un médecin.
9. « Terminer l'examen » enregistre d'abord la conclusion écrite, puis l'ordonnance, puis termine. Un échec arrête tout. Avant d'envoyer des lunettes, `use-suivi-refraction` relit la réfraction enregistrée : ce qui n'a pas été retouché la suit, le reste attend un choix.
10. Les mesures du jour et les lignes rouges de la conclusion lisent ce qui est **enregistré**. L'accueil et le technicien ne voient pas les lignes rouges. Les seuils du glaucome et du champ visuel viennent des rappels de l'API : ils ne sont pas recopiés dans l'écran.

#### Champs qui dépendent d'un autre

Ces règles sont dans `features/exams/types/schemas.ts` et `features/patients/types/medical-history-schema.ts`. L'API a les siennes : modifier les deux côtés ensemble. Une règle clinique ne se change pas sans validation médicale.

| Groupe | Si | Alors il faut |
|---|---|---|
| Plaintes | diplopie | son type |
| Plaintes | strabisme | le type et l'œil |
| Plaintes | nystagmus | l'œil |
| Plaintes | ptosis | l'œil, et le degré s'il vient d'être saisi ou modifié |
| Plaintes | symptôme « Autres » | une précision |
| Acuité | valeur 0 | le stade de basse vision |
| Acuité | porte déjà des lunettes | au moins une acuité avec lunettes |
| Acuité | une acuité avec la nouvelle correction | les trois : œil droit, œil gauche, les deux yeux |
| Réfraction | sphère ou cylindre mesuré | l'autre aussi ; l'axe si le cylindre n'est pas nul |
| Réfraction | correction prescrite | un œil au moins : sphère et cylindre, l'axe si le cylindre n'est pas nul. Si les deux yeux sont prescrits, les trois acuités aussi |
| Vision binoculaire | Hirschberg autre qu'orthotropie | le détail |
| Vision binoculaire | reflet pupillaire autre que rouge | la latéralité et une précision |
| Vision binoculaire | test de l'écran autre qu'orthotropie | la direction, de loin comme de près |
| Examen clinique enfant | fond d'œil anormal | une précision |
| Ordonnance | un médicament | le nom et la posologie ; l'œil aussi pour un collyre ou une pommade |
| Segment antérieur | transparence anormale | le type et la quantité |
| Segments antérieur et postérieur | valeur « Autre » | une précision |
| Segment postérieur | papille normale et C/D de 0,4 ou plus, une fois arrondi au dixième | une explication |
| Antécédents | antécédent, pathologie ou addiction déclaré | au moins un élément |
| Antécédents | antécédent familial ou addiction « Autre » | une précision |
| Antécédents | usage d'un écran | le nombre d'heures par jour |

À savoir :

- En « présence de lésion », les champs de la biomicroscopie restent **facultatifs**.
- Un reflet pupillaire rouge est normal : ni latéralité ni précision. Il se saisit une fois et remplit les deux champs de l'API (vision binoculaire et examen clinique).
- Rien n'est coché d'avance (plaintes, segments) : un examen non fait reste vide, jamais « Normal ».
- La rétinoscopie est une mesure par examen, sans et avec cycloplégie : l'API ne distingue pas l'œil.
- Les bornes de la rétinoscopie et de la sphère prescrite viennent de l'API (`utils/retinoscopie-bornes.ts`).
- L'acuité se choisit sur l'échelle ou se tape : tout nombre de 0 à 10, au millième, comme dans l'API.
- Une étape n'est « Faite » qu'avec les mesures que l'API attend à la fin (`utils/statut-sections.ts`) : un Parinaud ou une distance pupillaire seuls la laissent « En cours ».
- L'acuité avec la nouvelle correction se lit une fois, à la réfraction, et s'enregistre dans les deux blocs de l'API (acuité et réfraction).
- Les avis orange (lunettes moins bonnes, myopie et 10/10, écart entre les yeux, tension, cornée fine, Esterman) n'empêchent jamais d'enregistrer. Leurs seuils sont dans `utils/avis-*.ts` et dans les formulaires.
- L'expérience de conduite peut ne pas exister encore : l'API répond `null`, pas une erreur.

## Qualité et relecture

### a-relire

Relectures suggérées, personnes à orienter, et examens à relire par motif.

- **Écran** : `/a-relire`, et des chiffres dans `/tableau-de-bord`.
- **API** : `/analytics/a-relire/`, `/analytics/relecture/reunion/`, `/analytics/a-orienter/` ; les compteurs viennent de `/analytics/overview/`.
- **Permissions** : `analytics:view` et `patients.read`.
- **À savoir** : le motif et la page sont dans l'adresse, donc un lien se partage.

### signalements

Prévenir un profil qu'un examen est à corriger, et suivre la demande.

- **Écran** : `/signalements`. Le bouton « Signaler à… » est aussi dans les examens et l'écran Qualité.
- **API** : `/signalements/`, `create`, `{id}/{action}`.
- **Permission** : `quality.signal` pour envoyer.
- **À savoir** : le message ne doit porter **aucune donnée clinique**.

### qualite

Anomalies de saisie, signaux de la nuit, nettoyage et arbitrage de valeurs.

- **Écrans** : `/administration/qualite`, `/administration/arbitrages`.
- **API** : `/analytics/qualite/` : `jour`, `detecteurs`, `doublons`, `nettoyage` (`simulation`, `historique`, `{id}/restaurer`), `sites` (`doublons`, `fusion`) ; `/analytics/rappels/statistiques/` ; `/analytics/arbitrages/` (`?statut=` vide : toutes) et `{id}/decision`.
- **Permissions** : `quality.arbitrate`, `quality.clean`, `quality.signal`.
- **Composants** : un par onglet (`a-corriger`, `en-direct`, `signaux-nuit`, `rapport-qualite`, `nettoyage-doublons` et `sites-doubles`) ; `ligne-arbitrage`. L'onglet Automatisations prend ses modes dans [reglages](#reglages).
- **À savoir** : aucun patient n'y est nommé. Garder la valeur de l'examen supprimé modifie le dossier, et une décision ne s'annule pas.
- **À savoir** : un nettoyage commence par une simulation et peut être restauré depuis l'historique. L'agent de saisie a une vue réduite à son périmètre.

### regles-saisie

Montre les règles qui imposent ou refusent une saisie, avec leur source et leur état de validation.

- **Écran** : `/administration/regles-de-saisie`.
- **API** : `/depistage/regles-saisie/`, en lecture seule.
- **À savoir** : les règles sont définies dans GuissAPI. L'écran les lit, il n'en change aucune.

## Agenda et facturation

### appointments

Agenda de l'équipe et prise de rendez-vous en ligne.

- **Écrans** : `/gestion/rendez-vous`, `/gestion/rendez-vous/config`, `/public/rendez-vous` et ses liens d'annulation et de changement.
- **API interne** : `/rendez-vous/`, `{id}/confirmer`, `annuler`, `present`, `absent`, `config`, `jours-fermes`.
- **API publique** : `/rendez-vous/disponibilites/`, `disponibilites/semaine`, `reserver`, `annuler/{token}`, `changer/{token}`, `replanifier/confirmer/{token}`.
- **Permissions** : `appointments:view` (le technicien et l'`ADMIN` lisent seulement), `appointments:edit`.
- **Composants** : `journee-rdv` (tuiles et liste), `semaine-rdv`, `reglages-agenda` (page et rubrique de Paramètres).

À savoir :

- Les pages publiques sont ouvertes depuis des liens envoyés par message. Garder leurs adresses. La clé du lien (`token`) remplace la connexion.
- Confirmer un rendez-vous crée un brouillon de facture vide dans l'API. « Facturer » le complète : ne pas en créer un second.
- Dans les réglages, « 0 report » veut dire « sans limite ».

### events

Journées de dépistage : préparation, publication, inscriptions, pointage.

- **Écrans** : `/gestion/evenements` et ses pages ; `/public/evenements/[slug]` et son inscription.
- **API interne** : `/events/`, `creer`, `images`, `{id}/modifier`, `publier`, `depublier`, `terminer`, `rouvrir`, `annuler`, `retablir`, `supprimer`, `inscriptions`, `checkin`, `statistiques`, `qr-code`.
- **API publique** : `/events/public/{slug}/`, `inscrire`, `inscription/annuler/{token}`.
- **Permissions** : `events:view` (menu) ; `config.manage` pour rétablir une journée annulée ou rouvrir une journée terminée.
- **Composants** : `editeur-description` (texte riche), `champ-photo` et `cadrage-photo`, `affiche-imprimable`, `table-inscrits` (chercher et pointer), `geste-evenement-dialog` (annuler, clôturer, rouvrir…).

À savoir :

- L'agenda public est tenu par le CMS ; les fiches et les inscriptions restent ici.
- La description est du HTML. Elle est nettoyée par `utils/html-description.ts` : ne pas l'afficher sans passer par lui.
- Le pointage d'un inscrit peut créer ou retrouver son dossier de patient.

### billing

Factures, paiements, tarifs et préférences de facturation.

- **Écrans** : `/facturation`, `/configuration/prestations`, rubrique Facturation de `/parametres`.
- **API** : `/billing/factures/` (`stats`, `{id}/emettre`, `annuler`, `paiements`, `pdf`), `/billing/prestations/`, `/billing/preferences/`.
- **Permissions** : `billing.view` pour lire, `billing.manage` pour créer, encaisser, annuler et changer les prix.
- **Composants** : `factures-table`, `formulaire-facture`, `encaisser-dialog`, `prestations-table`, `preferences-facture`.

À savoir :

- « Créer et encaisser » enchaîne trois appels (créer, émettre, payer). Si le paiement échoue, `enregistrer-facture` relit la facture et l'écran reprend à l'encaissement : la facture n'est jamais recréée. Si la relecture échoue aussi, le paiement est « à vérifier », jamais « non payé ».
- L'API ne cherche pas dans les factures : il n'y a pas de champ de recherche.
- Un paiement partiel ou supérieur au reste dû se signale à l'écran, sans bloquer.

## Statistiques et IA

### dashboard

Accueil par métier : `/tableau-de-bord` (médecin et super-utilisateur, ou accueil) et `/ma-journee` (technicien, agent de saisie). Les pages sont composées dans `src/app/tableau-de-bord` et `src/app/ma-journee` ; la feature ne garde que le graphique des examens.

- **API** : `/dashboard/`, et celle de chaque module composé.
- **À savoir** : un chiffre qui n'a pas pu être lu s'affiche « — », jamais zéro.
- **À savoir** : les liens vers les autres écrans n'apparaissent que si le compte peut les ouvrir.

### analytics

Chiffres du dépistage.

- **Écran** : `/analytics`. Onglet et filtres (`site`, `periode`, `public`, `sexe`, `age`) sont dans l'adresse.
- **API** : `/analytics/`, une adresse par thème : `overview`, `timeline`, `sites`, `classes-age`, `symptoms-diagnostics`, `visual-acuity`, `visual-field`, `refraction`, `ocular-tension`, `pachymetry`, `glaucoma`, `biomicroscopy`, `risk-factors`, `pediatric`.
- **Permission** : `analytics:view`.
- **Composants** : un fichier par onglet dans `components/onglets` ; `barre-filtres` ; les graphiques partent de `carte-barres`, `carte-anneau` et `courbe-examens`, posés dans `CarteGraphique`.

À savoir :

- Les calculs et les seuils sont dans GuissAPI. L'interface affiche, elle ne recalcule pas un indicateur clinique.
- Un effectif plus petit que le réglage `min_display_n` s'écrit « < 10 », et la part qui en dépend ne s'affiche pas.
- L'effectif est écrit sur chaque carte. Un calcul fait sur une partie des examens le dit.

### ai-reports

Assistant qui répond sur les données, et rapports rédigés par l'IA.

- **Écrans** : `/assistant-ia`, `/assistant-ia/[conversationId]`, `/rapports-ia`, `/rapports-ia/[id]`.
- **API** : `/ai-reports/` (`generate`, `{id}`, `markdown`, `approve`, `reject`, `deliver`), `/ai-reports/chat/`, `/ai-reports/conversations/`.
- **Permissions** : `ai.chat.access`, `ai-reports:view`, `ai-reports:generate`, `ai-reports:approve`, `ai-reports:deliver`.
- **Composants** : `carnet/` (fiches, périmètre, « Comment j'ai compté »), `rapports/` (liste, demande, relecture et diffusion).

À savoir :

- Le périmètre du carnet (site, période, public) part dans `filters` ; la ligne sous la réponse vient des sources rendues par l'API, pas de ce choix.
- La réponse arrive en flux (`api/chat-stream.ts`) ; en cas d'échec du flux, `api/chat.ts` fait un appel ordinaire.
- Un rapport est approuvé par une personne avant d'être envoyé.
- Son avancement arrive par le [temps réel](ARCHITECTURE.md#temps-réel), avec une interrogation régulière en secours (`use-report-polling`).

### ai-insights

Leçons proposées par l'assistant, à appliquer, rejeter ou mettre de côté.

- **Écran** : `/administration/propositions-ia`.
- **API** : `/ai-reports/insights/proposals/`, puis `{id}/` : `apply`, `reject`, `quarantine`, `retract`.
- **Permission** : `analytics.admin`.
- **À savoir** : l'API ferme cet écran en production (403) ; `src/lib/ecrans-de-chantier.ts` retire alors l'entrée du menu.

### agent-channels

Qui peut écrire à l'assistant par WhatsApp ou par e-mail, et journal des messages.

- **Écran** : `/parametres/canaux-assistant`.
- **API** : `/agent-channels/senders/`, `messages`.
- **Permission** : `admin:agent-channels`.
- **À savoir** : une liaison n'est active qu'une fois le code confirmé par son titulaire. Refaire la demande d'une liaison en attente renvoie un code.

## Comptes et administration

### auth

Formulaires de connexion et de mot de passe oublié.

- **Écrans** : `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`.
- **API** : `/users/password/reset/request/` et `confirm`. La connexion elle-même est dans `src/lib`.
- **Composants** : `login-form`, `connexion-compte-unique` (Keycloak), `auth-shell`.
- **À savoir** : selon `AUTH_MODE`, le formulaire, le bouton Keycloak ou les deux sont affichés. Voir [Connexion et session](ARCHITECTURE.md#connexion-et-session).

### users

Profil de la personne connectée.

- **Écran** : `/profil`.
- **API** : `/users/me/`, `me/permissions`, `password/change`, et `/auth/jwt/logout-all/`.
- **Composants** : `mon-compte`, `deconnexion`, `changer-mot-de-passe`, `mes-droits`.

À savoir :

- C'est le seul endroit où se déconnecter. S'il reste un examen non enregistré sur le poste, la page prévient avant de l'effacer.
- L'identité, l'adresse e-mail et le numéro d'ordre se changent dans la fiche du compte, par un administrateur.
- Changer le mot de passe ferme toutes les sessions, celle en cours comprise.
- Avec Keycloak, le mot de passe et les sessions se gèrent sur la page du compte Keycloak : l'API refuse de le faire ici.

### admin

Gestion des comptes de l'équipe.

- **Écrans** : `/admin/utilisateurs`, `/admin/utilisateurs/depart` (composé dans `src/app`, avec les groupes et les canaux).
- **API** : `/users/`, `admin/create`, `{id}/compte` (et ses actions, et `applications/{application}`), `{id}/sites`, `toggle-active`.
- **Permissions** : `users:view` pour lire la liste (l'accueil aussi), `admin:users` pour agir.
- **Composants** : `users-table`, `ligne-compte`, `create-user-dialog`, `compte/gerer-compte` (identité, sites, accès aux applications, sécurité), `compte/changer-role`.
- **Recherche** : l'API ne cherche que l'adresse exacte. L'écran charge tous les comptes et cherche lui-même, par nom ou adresse.
- **Rang** : `src/lib/comptes.ts` reprend la hiérarchie de l'API pour ne proposer que les gestes et les rôles qu'elle accepte. L'écran ne supprime aucun compte : il désactive.
- **À savoir** : les comptes se gèrent ici, y compris avec Keycloak. Les groupes de droits sont dans le module [administration](#administration).

### administration

Vue d'ensemble, droits et journaux.

- **Écrans** : `/administration`, `/administration/permissions`, `/administration/securite`, `/administration/journal`, `/administration/journal-lectures`.
- **API** : `/analytics/admin-dashboard/`, `/users/capabilities/`, `/users/permission-groups/`, `/users/security-audit/`, `/logs/audit/`, `/logs/reads/`, `/health/`, `/operations/lots/`.
- **Permissions** : `analytics.admin`, `permissions.manage`, `security.audit.view`, `logs.reads.view`.
- **Composants** : `capability-gate`, utilisé par de nombreuses pages ; `droits/*` ; `journaux/*`. Les cartes de la vue d'ensemble sont dans `src/app/administration/vue`, car elles lisent plusieurs modules.

À savoir sur les droits :

- Un groupe ajoute des droits à ceux du rôle, il n'en retire jamais. Les droits du rôle ne sont pas lisibles par l'API pour un autre compte : l'écran le dit.
- Les changements s'empilent dans un brouillon, se vérifient, puis s'enregistrent groupe par groupe (`enregistrer-droits`). Après un échec, le reste est gardé.
- Chaque route remplace une liste entière : les groupes sont relus juste avant.

Trois journaux, trois questions :

| Journal | Répond à |
|---|---|
| Sécurité | Qui s'est connecté, qui a été refusé ? |
| Modifications | Qui a changé quoi ? |
| Lectures | Qui a consulté quel dossier ? |

Un seul champ cherche un nom, une action ou une date : `use-recherche-journal` le traduit en filtres de l'API, et demande de préciser s'il y a plusieurs réponses. Sans la liste des comptes (`use-comptes-journal`), il dit que la recherche par personne est indisponible, jamais qu'il n'y a rien. L'adresse IP, la date exacte et les valeurs avant et après sont derrière « Détails ».

## Réglages

### reglages

Registre des réglages du serveur, modèle de l'assistant par usage (assistant, rapports, tâches planifiées), interrupteur de la dictée vocale et modes des automatisations de la qualité.

- **Écran** : `/parametres`, rubriques « Réglages » et « Assistant IA » ; `/administration/qualite`, onglet « Automatisations ».
- **API** : `/reglages/`, `/reglages/{cle}/`, `/reglages/profils-modele/{usage}/`.
- **Permissions** : `config.manage` ; `ai.models.manage` pour le modèle, la dictée et la passerelle d'IA. Détecteurs de nuit et nettoyage automatique : `quality.arbitrate` en plus.

À savoir :

- Chaque changement exige un motif. La dictée ne s'allume qu'après l'accord de la Pre.
- Valeurs, bornes et types viennent de l'API. `utils/familles.ts` ne tient que le rangement, les noms et les mots des choix. Un réglage inconnu apparaît dans « Autres réglages ».
- L'API ne dit ni qu'un réglage a plusieurs réponses, ni le droit qu'il exige en plus : voir `A_COCHER` et `droitDe`.

### sites

Lieux de dépistage.

- **Écran** : `/sites`. `site-selector` sert à la création d'un patient, d'un conducteur ou d'un examen.
- **API** : `/depistage/sites/`, `active`, `{id}`, `{id}/reactivate`.
- **Permission** : `config.view` ; qui voit l'écran peut aussi y écrire, comme dans l'API.
- **À savoir** : `DELETE` désactive. La liste n'a pas l'adresse : lire la fiche avant de modifier, sinon elle serait effacée.

### clinic

Identité de l'établissement, imprimée sur les ordonnances et les factures.

- **Écran** : rubrique Établissement de `/parametres` (`?tab=clinique`).
- **API** : `/clinic/settings/` et `/clinic/settings/update/`.
- **Permission** : `config.view` pour lire, `config.manage` pour modifier.
- **À savoir** : les âges et seuils rendus avec ces réglages sont une copie du registre ; ils se modifient dans [reglages](#reglages).

### medicaments-admin

Liste locale des médicaments proposés dans les ordonnances.

- **Écran** : rubrique Médicaments de `/parametres`.
- **API** : `/depistage/medicaments/`, `{id}/toggle`.
- **Permission** : `config.manage`.

### notifications

Cloche, centre de notifications, personnes à appeler, règles d'envoi et connexion temps réel.

- **Écrans** : `/notifications`, `/parametres/notifications`, et la cloche de l'en-tête.
- **API** : `/notifications/` : `{id}/read`, `read-all`, `unread-count`, `a-appeler`, `envois`, `regles`, `personnes`, `ws-ticket`.
- **Permissions** : `notifications.appels`, `notifications.reglages`.
- **Composants** : `notification-bell`, `centre/`, `reglages/`.
- **À savoir** : les messages courts en haut de l'écran n'appartiennent pas à ce module. Ils sont dans `src/components/ui/notifications`.

## Code partagé utile

| Besoin | Où |
|---|---|
| Masquer selon un droit | `src/components/ui/can` |
| Dicter un texte | `src/components/ui/dictation`, `src/lib/dictee` |
| Chercher un diagnostic CIM-11 | `src/components/ui/icd-selector` |
| Choisir un médicament | `src/components/medicament-selector` |
| Prévenir avant de quitter une saisie | `src/hooks/use-garde-navigation.ts` |
| Créer un examen | `useOuvrirExamen`, comme dans `src/app/patients/[id]/entete-patient.tsx` |
| Supprimer un examen ou corriger son site | `src/app/delete-exam-dialog.tsx`, `edit-exam-site-dialog.tsx` |
| Lien vers un examen, « Reprendre » ou « Ouvrir » | `src/lib/droits-examen.ts` |
| Âge, type et téléphone d'un patient | `src/utils/fiche-patient.ts` |
