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

## Patients — un conducteur est un patient

Une seule liste. `is_driver` sert à la tuile choisie dans `src/app/patients/page.tsx` : Adultes `is_adult: true, is_driver: false`, Conducteurs `is_driver: true`. Enfants : `is_adult: false` seul. Pendant une recherche, aucun de ces filtres : elle porte sur les trois types.

Un statut retiré laisse `has_driver` vrai : sur la fiche, c'est `useDossierConducteur` qui dit si le dossier est actif ou archivé.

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

## Boutons PDF adulte — guard correct

```tsx
{examId !== 'new' && (   // ✅ correct
{isComplete && (          // ❌ masque les boutons sur examens non finalisés
```

## Liste des examens — fusion de deux listes

L'API a une liste d'adultes et une d'enfants, et celle des enfants ne rend pas `is_completed`. `liste-examens.ts` lit un flux par type et par état, puis les fusionne par date. Si un flux échoue, la page entière est en erreur : jamais de liste partielle.

Après une écriture sur un examen, invalider `['exams']` et `['patient-exams']`. `['exams', 'adult', undefined]` ne touche pas les listes filtrées.

## Accueil du rôle — une seule source

`accueilDuRole(role)` (`src/lib/authorization.ts`). Ne jamais écrire `/tableau-de-bord` ou `/administration` en dur pour un « retour à l'accueil » : l'ADMIN n'ouvre pas le tableau de bord, il serait renvoyé. Le technicien et l'agent de saisie arrivent sur `/ma-journee` ; `/tableau-de-bord` les y renvoie.

## Refus et panne — ne pas les confondre

Une lecture de droits en échec n'est pas un refus : `EtatErreurDroits` (réessayer), jamais `EtatAccesRefuse`. Le refus nomme le droit avec `libelleDuDroit(code)` ; un code inconnu ne s'affiche pas.

## Facture d'un rendez-vous — un seul brouillon

Confirmer un rendez-vous crée dans l'API un brouillon de facture vide. Le compléter par `PATCH /billing/factures/{id}/` (`useEnregistrerFacture`), jamais par un second `POST`. Si le paiement échoue après la création, reprendre à l'encaissement.

## Menu qui ouvre une fenêtre — `modal={false}`

`<DropdownMenu modal={false}>` quand un de ses choix ouvre un `Dialog` : sinon les deux se disputent le focus sans fin et la page se bloque.
