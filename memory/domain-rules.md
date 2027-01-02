# Règles métier critiques — GuissUI

Ces règles ont toutes causé des bugs silencieux ou des régressions. Les vérifier avant toute modification.

## phone_number — toujours optionnel dans les schémas Zod

```typescript
phone_number: z.string().min(8, 'Numéro invalide').optional().or(z.literal('')),
```

Ne jamais mettre `required` sur le label "Téléphone" dans les formulaires conducteur.

## DriverExperience — gérer `null`

Le backend retourne `200 + null` si aucune expérience n'existe encore.
Initialiser le formulaire avec des valeurs vides quand `data === null`.

## Patients — exclure les conducteurs

Toujours passer `is_driver: false` dans les queryParams de `usePatients()` sur la page liste patients.

```typescript
const queryParams = { ..., is_driver: false as const };
```

## Biomicroscopie — champs PRESENCE_LESION optionnels

- `BiomicroscopyAnteriorSchema` et `BiomicroscopyPosteriorSchema` : tous les champs détaillés en `optional().nullable()`
- `RequiredIndicator = () => null` dans les deux formulaires (anterior et posterior)
- Label : "Champs **optionnels** en cas de présence de lésion" (pas "obligatoires")

## Toast z-index — au-dessus des dialogs

Le conteneur toast doit avoir `z-[200]` (les dialogs shadcn utilisent `z-50`).

Fichier : `src/components/ui/notifications/notifications.tsx`

## Erreurs imbriquées DRF

`extractErrorMessage()` dans `src/types/api.ts` utilise `flattenFieldErrors()` récursif.
Il gère les erreurs comme `{patient: {phone_number: ['Ce champ est requis']}}`.
Ne jamais utiliser `String(value)` directement sur un objet d'erreurs.

## Documents PDF — examen terminé seulement

Décision de la maquette v15, qui remplace l'ancienne règle « boutons toujours visibles ». Dossier PDF, Conclusion PDF, ordonnance et partage n'apparaissent qu'une fois l'examen terminé, dans l'étape Conclusion (`documents-examen.tsx`). PDF et partage : capacité `patients.egress`. Conducteur : ni dossier complet ni partage. Une conclusion « à valider » ne sort jamais.

## Conclusion — ce qu'il ne faut pas casser

- L'étape Conclusion est rendue HORS du `<fieldset disabled>` de l'examen : sinon « Rouvrir l'examen » et les PDF ne répondent plus.
- Terminer ne renvoie pas une conclusion que personne n'a touchée, sauf si un médecin termine une conclusion « à valider » : c'est cet enregistrement qui la valide.
- Aucun seuil clinique dans l'écran : l'ambre et les lignes rouges suivent `/analytics/rappels/`.
- Acuité affichée en dixièmes, sauf 0,05 qui se lit 1/20.

## Examen enfant — volet clinique

Ne jamais envoyer `simplified_clinical_exam: false` quand un volet existe : l'API efface plaintes, biomicroscopie et conclusion. Le bouton qui le faisait est retiré, et la conclusion est toujours là.

Le reflet pupillaire se saisit une fois. Les deux champs de l'API se remplissent au clic, jamais à l'affichage : rouvrir un ancien dossier ne doit rien changer.

## Ordonnance — œil

Aucun œil choisi d'avance. « Aucun (traitement général) » part en `oeil: 'NA'` : `null` ou une chaîne vide seraient enregistrés « les deux yeux ».

## Filtre site — examens adulte

`useSites()` vient de `src/features/sites/api/get-sites.ts`.
Afficher `site.libelle` comme label dans le `<Select>`.
Passer `site: Number(siteFilter)` dans queryParams si sélectionné.

## Accueil du rôle — une seule source

`accueilDuRole(role)` (`src/lib/authorization.ts`). Ne jamais écrire `/tableau-de-bord` ou `/administration` en dur pour un « retour à l'accueil » : l'ADMIN n'ouvre pas le tableau de bord, il serait renvoyé.

## Refus et panne — ne pas les confondre

Une lecture de droits en échec n'est pas un refus : `EtatErreurDroits` (réessayer), jamais `EtatAccesRefuse`. Le refus nomme le droit avec `libelleDuDroit(code)` ; un code inconnu ne s'affiche pas.
