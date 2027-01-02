# Règles métier critiques — GuissUI

Ces règles ont toutes causé des bugs silencieux ou des régressions. Les vérifier avant toute modification.

## phone_number — toujours optionnel dans les schémas Zod

```typescript
phone_number: z.string().min(8, 'Numéro invalide').optional().or(z.literal('')),
```

Ne jamais mettre `required` sur le label "Téléphone" dans les formulaires conducteur.

Une exception : la création d'un compte du **personnel** (`CreateUserSchema`) exige le téléphone, comme la maquette v15.

## DriverExperience — gérer `null`

Le backend retourne `200 + null` si aucune expérience n'existe encore.
Initialiser le formulaire avec des valeurs vides quand `data === null`, date de visite comprise : pour l'API, un seul champ rempli vaut « conduite faite ». Seuls les champs touchés partent.

## Patients — un conducteur est un patient

Une seule liste. `is_driver` sert à la tuile choisie dans `src/app/patients/page.tsx` : Adultes `is_adult: true, is_driver: false`, Conducteurs `is_driver: true`. Enfants : `is_adult: false` seul. Pendant une recherche, aucun de ces filtres : elle porte sur les trois types.

Un statut retiré laisse `has_driver` vrai : sur la fiche, c'est `useDossierConducteur` qui dit si le dossier est actif ou archivé.

## Biomicroscopie — champs PRESENCE_LESION optionnels

- `BiomicroscopyAnteriorSchema` et `BiomicroscopyPosteriorSchema` : tous les champs détaillés en `optional().nullable()`
- Aucun astérisque sur les structures (`forms/biomicroscopie-oeil.tsx`), et aucun avis si rien n'est précisé
- Retoucher l'état choisi le retire : pour l'API, un état suffit à dire l'œil examiné
- « Normal » vide les structures au clic, jamais à l'ouverture d'un dossier

## Saisie d'examen — rouvrir ne change rien

- Une valeur non mesurée reste `null` ; aucune réponse n'est choisie d'avance
- Vider un champ dépendant se fait dans le `onChange` de la question, jamais dans un `useEffect` : un effet modifie un dossier ancien dès son ouverture
- Une question jamais posée s'enregistre `null`, jamais « non » : plaintes précisées, correction, cycloplégie, lunettes, antécédents. Seul « Aucune » répond « non » aux quatre plaintes suivies à part
- Une mesure n'est jamais recopiée dans une prescription. L'ordonnance de lunettes reprend la correction prescrite seule ; sans prescription, l'écran dit que les valeurs sont mesurées
- L'ordonnance ouverte suit la réfraction **enregistrée** (`use-suivi-refraction.ts`) : jamais d'ancienne valeur envoyée en silence
- L'écran juge une valeur comme l'API l'enregistre (C/D au dixième, sphère au quart) et dit ce qui sera enregistré
- Un champ à préciser se juge avec sa question : l'ajouter aux `GROUPES` de `valider-section.ts`, sinon l'erreur est ignorée
- Un bouton qui ouvre un bloc reste hors du `<fieldset disabled>` : sinon un examen terminé ne se lit plus
- Chaque écran a son test d'aller-retour (`rouvrir puis enregistrer sans rien changer`)

## Toast z-index — au-dessus des dialogs

Le conteneur toast doit avoir `z-[200]` (les dialogs shadcn utilisent `z-50`).

Fichier : `src/components/ui/notifications/notifications.tsx`

## Erreurs imbriquées DRF

`extractErrorMessage()` dans `src/types/api.ts` utilise `flattenFieldErrors()` récursif.
Il gère les erreurs comme `{patient: {phone_number: ['Ce champ est requis']}}`.
Ne jamais utiliser `String(value)` directement sur un objet d'erreurs.

## Documents PDF — examen terminé seulement

Règle en vigueur, décision de la maquette v15 : pas de PDF tant que l'examen n'est pas terminé. L'ancienne règle « boutons toujours visibles » ne vaut plus. Dossier PDF, Conclusion PDF, ordonnance et partage n'apparaissent qu'une fois l'examen terminé, dans l'étape Conclusion (`documents-examen.tsx`). PDF et partage : capacité `patients.egress`. Conducteur : ni dossier complet ni partage. Une conclusion « à valider » ne sort jamais.

## Conclusion — ce qu'il ne faut pas casser

- L'étape Conclusion est rendue HORS du `<fieldset disabled>` de l'examen : sinon « Rouvrir l'examen » et les PDF ne répondent plus.
- La conclusion ne part que de son étape : un médecin la signe en l'enregistrant, elle ne doit pas suivre une plainte ou une biomicroscopie.
- Terminer ne renvoie pas une conclusion que personne n'a touchée, sauf si un médecin termine une conclusion « à valider » : c'est cet enregistrement qui la valide.
- Lignes rouges : médecin et agent de saisie seulement. Ce que voient l'accueil et le technicien attend une décision (Q-4).
- Aucun seuil clinique dans l'écran : l'ambre et les lignes rouges suivent `/analytics/rappels/`.
- Acuité affichée en dixièmes, sauf 0,05 qui se lit 1/20. Une valeur entre deux lignes (0,5 ; 7,5) se tape et se garde.

## Examen enfant — volet clinique

Ne jamais envoyer `simplified_clinical_exam: false` quand un volet existe : l'API efface plaintes, biomicroscopie et conclusion. Le bouton qui le faisait est retiré, et la conclusion est toujours là.

Le reflet pupillaire se saisit une fois. Les deux champs de l'API se remplissent au clic, jamais à l'affichage : rouvrir un ancien dossier ne doit rien changer.

## Ordonnance — œil

Trois choix (OD, OG, ODG). Collyre ou pommade : l'œil se choisit, rien n'est rempli d'avance. Autre forme : « les deux yeux » par défaut. Les anciens `OU` et `NA` deviennent ODG dans le formulaire ; en lecture, `NA` n'affiche aucun œil.

## Liste des examens — fusion de deux listes

L'API a une liste d'adultes et une d'enfants, et celle des enfants ne rend pas `is_completed`. `liste-examens.ts` lit un flux par type et par état, puis les fusionne par date. Si un flux échoue, la page entière est en erreur : jamais de liste partielle.

Après une écriture sur un examen, invalider `['exams']` et `['patient-exams']`. `['exams', 'adult', undefined]` ne touche pas les listes filtrées.

## Accueil du rôle — une seule source

`accueilDuRole(role)` (`src/lib/authorization.ts`). Ne jamais écrire `/tableau-de-bord` ou `/administration` en dur pour un « retour à l'accueil » : l'ADMIN n'ouvre pas le tableau de bord, il serait renvoyé. Le technicien et l'agent de saisie arrivent sur `/ma-journee` ; `/tableau-de-bord` les y renvoie.

## Refus et panne — ne pas les confondre

Une lecture de droits en échec n'est pas un refus : `EtatErreurDroits` (réessayer), jamais `EtatAccesRefuse`. Le refus nomme le droit avec `libelleDuDroit(code)` ; un code inconnu ne s'affiche pas. `PageGardee` et `CapabilityGate` font déjà cette différence.

Un écran permis au rôle peut aussi répondre 403 : c'est `EtatFerme`, pas une erreur ni un droit qui manque.

## Comptes — un droit ne s'élargit jamais d'un seul geste

Réactiver un compte, changer un rôle, donner l'accès à une autre application ou ajouter un droit à un groupe passe toujours par une question qui dit ce qui change. Le rang (`src/lib/comptes.ts`) est un miroir de l'API, pour ne pas proposer un geste inutile ; seule l'API décide.

## Analytiques et qualité — ce qu'un chiffre doit dire

L'effectif est toujours affiché. Sous `min_display_n` (réglage clinique, 10 par défaut), écrire « < 10 » et taire la part. Un calcul sur une partie des examens le dit sur la carte.

L'acuité se demande par examen (`unite=examen`), jamais par œil. Couleurs fixes : adulte, enfant, conducteur (`COULEUR_SERIE`).

Qualité et arbitrages n'écrivent jamais le nom du patient. Seule la décision `remplacee` modifie le dossier, et le serveur refuse d'y revenir (409).

## Facture d'un rendez-vous — un seul brouillon

Confirmer un rendez-vous crée dans l'API un brouillon de facture vide. Le compléter par `PATCH /billing/factures/{id}/` (`useEnregistrerFacture`), jamais par un second `POST`. Si le paiement échoue après la création, reprendre à l'encaissement.

## Menu qui ouvre une fenêtre — `modal={false}`

`<DropdownMenu modal={false}>` quand un de ses choix ouvre un `Dialog` : sinon les deux se disputent le focus sans fin et la page se bloque.
