import { Plus, Trash2 } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import type { UseFieldArrayReturn, UseFormReturn } from 'react-hook-form';
import { Controller } from 'react-hook-form';

import { MedicamentSelector } from '@/components/medicament-selector/medicament-selector';
import { Button } from '@/components/ui/button';
import { DictableField } from '@/components/ui/dictation/dictable-field';
import { Input } from '@/components/ui/form/input';
import { Label } from '@/components/ui/form/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/form/select';
import {
  type LigneMedicament,
  nombreOuVide,
  OEIL_LABELS,
  oeilAChoisir,
  type OeilConcerne,
  type OrdonnanceFormValues,
} from '@/features/exams/utils/ordonnance-schema';

const FORMES: [LigneMedicament['forme_galenique'], string][] = [
  ['COLLYRE', 'Collyre'],
  ['POMMADE', 'Pommade'],
  ['COMPRIMES', 'Comprimés'],
  ['INJECTION', 'Injection'],
  ['GEL', 'Gel'],
  ['SOLUTION', 'Solution'],
  ['AUTRE', 'Autre'],
];

const LIGNE_VIDE: LigneMedicament = {
  medicament_id: null,
  nom_prescrit: '',
  forme_galenique: 'AUTRE',
  dosage: '',
  oeil: null,
  posologie: '',
  duree_jours: null,
  quantite: '',
  instructions: '',
};

interface OrdonnanceMedicamentsSectionProps {
  form: UseFormReturn<OrdonnanceFormValues>;
  medicaments: UseFieldArrayReturn<OrdonnanceFormValues, 'medicaments'>;
}

function Champ({
  libelle,
  id,
  obligatoire = false,
  erreur,
  children,
}: {
  libelle: string;
  id?: string;
  obligatoire?: boolean;
  erreur?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>
        {libelle}
        {obligatoire && (
          <>
            <span className="text-danger" aria-hidden="true">
              {' '}
              *
            </span>
            <span className="sr-only"> obligatoire</span>
          </>
        )}
      </Label>
      {children}
      {erreur && (
        <p role="alert" className="text-xs text-danger">
          {erreur}
        </p>
      )}
    </div>
  );
}

function Ligne({
  form,
  index,
  onRetirer,
}: {
  form: UseFormReturn<OrdonnanceFormValues>;
  index: number;
  onRetirer: () => void;
}) {
  const id = useId();
  const nom = `medicaments.${index}` as const;
  const erreurs = form.formState.errors.medicaments?.[index];
  const aChoisir = oeilAChoisir(form.watch(`${nom}.forme_galenique`));
  const poser = (champ: keyof LigneMedicament, valeur: unknown) =>
    form.setValue(`${nom}.${champ}`, valeur as never, {
      shouldDirty: true,
      shouldValidate: form.formState.isSubmitted,
    });

  return (
    <li className="space-y-3 rounded-lg border border-border bg-card p-3">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Champ
            libelle={`Médicament ${index + 1}`}
            obligatoire
            erreur={erreurs?.nom_prescrit?.message}
          >
            <Controller
              control={form.control}
              name={`${nom}.nom_prescrit`}
              render={({ field }) => (
                <MedicamentSelector
                  value={field.value ?? ''}
                  onTextChange={field.onChange}
                  onSelect={(m) => {
                    poser('medicament_id', m.id);
                    poser(
                      'nom_prescrit',
                      m.nom_affiche || m.nom_commercial || m.dci,
                    );
                    poser('forme_galenique', m.forme_galenique);
                    poser('dosage', m.dosage ?? '');
                    poser('posologie', m.posologie_defaut ?? '');
                    poser('duree_jours', m.duree_defaut_jours ?? null);
                  }}
                />
              )}
            />
          </Champ>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRetirer}
          aria-label={`Retirer le médicament ${index + 1}`}
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1.4fr]">
        <Champ
          libelle="Posologie"
          id={`${id}-posologie`}
          obligatoire
          erreur={erreurs?.posologie?.message}
        >
          <Input
            id={`${id}-posologie`}
            placeholder="Ex. : 1 goutte 3 fois par jour"
            {...form.register(`${nom}.posologie`)}
          />
        </Champ>
        <Champ
          libelle="Durée (jours)"
          id={`${id}-duree`}
          erreur={erreurs?.duree_jours && 'Durée en jours entiers'}
        >
          <Input
            id={`${id}-duree`}
            type="number"
            min="1"
            {...form.register(`${nom}.duree_jours`, {
              setValueAs: nombreOuVide,
            })}
          />
        </Champ>
        <Champ
          libelle="Œil"
          id={`${id}-oeil`}
          obligatoire={aChoisir}
          erreur={erreurs?.oeil?.message}
        >
          <Controller
            control={form.control}
            name={`${nom}.oeil`}
            render={({ field }) => (
              <Select
                value={field.value ?? (aChoisir ? '' : 'ODG')}
                // Radix rend une chaîne vide quand la ligne se recharge.
                onValueChange={(v) => v && field.onChange(v)}
              >
                <SelectTrigger id={`${id}-oeil`}>
                  <SelectValue placeholder="Choisir l'œil" />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(OEIL_LABELS) as OeilConcerne[]).map((code) => (
                    <SelectItem key={code} value={code}>
                      {OEIL_LABELS[code]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Champ>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Champ libelle="Forme" id={`${id}-forme`}>
          <Controller
            control={form.control}
            name={`${nom}.forme_galenique`}
            render={({ field }) => (
              <Select
                value={field.value ?? 'AUTRE'}
                onValueChange={(v) => v && field.onChange(v)}
              >
                <SelectTrigger id={`${id}-forme`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FORMES.map(([code, libelle]) => (
                    <SelectItem key={code} value={code}>
                      {libelle}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Champ>
        <Champ libelle="Dosage" id={`${id}-dosage`}>
          <Input
            id={`${id}-dosage`}
            placeholder="Ex. : 0,5 %"
            {...form.register(`${nom}.dosage`)}
          />
        </Champ>
        <Champ libelle="Quantité" id={`${id}-quantite`}>
          <Input
            id={`${id}-quantite`}
            placeholder="Ex. : 1 flacon"
            {...form.register(`${nom}.quantite`)}
          />
        </Champ>
      </div>

      <Champ libelle="Instructions" id={`${id}-instructions`}>
        <Input
          id={`${id}-instructions`}
          {...form.register(`${nom}.instructions`)}
        />
      </Champ>
    </li>
  );
}

export function OrdonnanceMedicamentsSection({
  form,
  medicaments: { fields, append, remove },
}: OrdonnanceMedicamentsSectionProps) {
  return (
    <div className="space-y-4">
      {fields.length > 0 && (
        <ol className="space-y-3">
          {fields.map((ligne, index) => (
            <Ligne
              key={ligne.id}
              form={form}
              index={index}
              onRetirer={() => remove(index)}
            />
          ))}
        </ol>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => append({ ...LIGNE_VIDE })}
      >
        <Plus className="size-4" aria-hidden="true" />
        Ajouter un médicament
      </Button>

      <div className="grid gap-3 sm:grid-cols-2">
        <Champ libelle="Instructions générales" id="ordonnance-notes">
          <DictableField
            champ="ordonnance.notes_generales"
            label="Instructions générales"
          >
            <Input
              id="ordonnance-notes"
              {...form.register('notes_generales')}
            />
          </DictableField>
        </Champ>
        <Champ libelle="Prochain RDV" id="ordonnance-rdv">
          <Input
            id="ordonnance-rdv"
            placeholder="Ex. : dans 3 mois"
            {...form.register('prochain_rdv')}
          />
        </Champ>
      </div>
    </div>
  );
}
