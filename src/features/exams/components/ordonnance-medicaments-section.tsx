import { Plus, Trash2 } from 'lucide-react';
import type { UseFormReturn, UseFieldArrayReturn } from 'react-hook-form';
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
  LigneMedicament,
  OrdonnanceFormValues,
} from '@/features/exams/utils/ordonnance-schema';

interface OrdonnanceMedicamentsSectionProps {
  form: UseFormReturn<OrdonnanceFormValues>;
  fields: UseFieldArrayReturn<OrdonnanceFormValues, 'medicaments'>['fields'];
  append: UseFieldArrayReturn<OrdonnanceFormValues, 'medicaments'>['append'];
  remove: UseFieldArrayReturn<OrdonnanceFormValues, 'medicaments'>['remove'];
}

export function OrdonnanceMedicamentsSection({
  form,
  fields,
  append,
  remove,
}: OrdonnanceMedicamentsSectionProps) {
  return (
    <div className="rounded-md border border-border p-4">
      <h3 className="mb-3 text-sm font-semibold">
        Prescriptions médicamenteuses
      </h3>

      <div className="space-y-4">
        {fields.length === 0 && (
          <p className="text-xs italic text-muted-foreground">
            Aucun médicament prescrit. Cliquez sur « Ajouter » pour rechercher
            dans le référentiel.
          </p>
        )}
        {fields.map((fieldItem, index) => (
          <div
            key={fieldItem.id}
            className="border-border/70 bg-muted/30 rounded-md border p-3"
          >
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                #{index + 1}
              </span>
              <span className="flex-1 text-xs text-muted-foreground">
                Tapez ≥ 3 caractères pour rechercher (BDPM + référentiel local)
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => remove(index)}
                className="text-destructive hover:text-destructive"
                aria-label="Supprimer la ligne"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>

            <div className="grid gap-2 md:grid-cols-[2fr_1fr_1fr]">
              <Controller
                control={form.control}
                name={`medicaments.${index}.nom_prescrit`}
                render={({ field }) => (
                  <MedicamentSelector
                    value={field.value ?? ''}
                    onTextChange={field.onChange}
                    onSelect={(m) => {
                      form.setValue(
                        `medicaments.${index}.medicament_id`,
                        m.id,
                        { shouldDirty: true },
                      );
                      form.setValue(
                        `medicaments.${index}.nom_prescrit`,
                        m.nom_affiche || m.nom_commercial || m.dci,
                        { shouldDirty: true, shouldValidate: true },
                      );
                      form.setValue(
                        `medicaments.${index}.forme_galenique`,
                        m.forme_galenique,
                        { shouldDirty: true },
                      );
                      form.setValue(
                        `medicaments.${index}.dosage`,
                        m.dosage ?? '',
                        { shouldDirty: true },
                      );
                      form.setValue(
                        `medicaments.${index}.posologie`,
                        m.posologie_defaut ?? '',
                        { shouldDirty: true, shouldValidate: true },
                      );
                      form.setValue(
                        `medicaments.${index}.duree_jours`,
                        m.duree_defaut_jours ?? null,
                        { shouldDirty: true },
                      );
                    }}
                  />
                )}
              />

              <Controller
                control={form.control}
                name={`medicaments.${index}.forme_galenique`}
                render={({ field }) => (
                  <Select
                    value={field.value ?? 'AUTRE'}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Forme" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="COLLYRE">Collyre</SelectItem>
                      <SelectItem value="POMMADE">Pommade</SelectItem>
                      <SelectItem value="COMPRIMES">Comprimés</SelectItem>
                      <SelectItem value="INJECTION">Injection</SelectItem>
                      <SelectItem value="GEL">Gel</SelectItem>
                      <SelectItem value="SOLUTION">Solution</SelectItem>
                      <SelectItem value="AUTRE">Autre</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />

              <Input
                placeholder="Dosage (ex: 0.5%)"
                {...form.register(`medicaments.${index}.dosage`)}
              />
            </div>

            <div className="mt-2 grid gap-2 md:grid-cols-[2fr_auto_auto_1fr]">
              <Input
                placeholder="Posologie (ex: 1 goutte 3 fois par jour)"
                {...form.register(`medicaments.${index}.posologie`)}
              />
              {/* -------------------------------------------------- */}
              {/* Sélecteur d'œil — OD / OG / ODG (Les deux yeux)    */}
              {/* Valeur par défaut : ODG.                            */}
              {/* Les valeurs héritées OU/NA sont normalisées lors du */}
              {/* chargement de initialData (voir normalizeMedicaments) */}
              {/* -------------------------------------------------- */}
              <Controller
                control={form.control}
                name={`medicaments.${index}.oeil`}
                render={({ field }) => (
                  <Select
                    value={field.value ?? 'ODG'}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Œil concerné" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OD">Œil droit</SelectItem>
                      <SelectItem value="OG">Œil gauche</SelectItem>
                      <SelectItem value="ODG">Les deux yeux</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              <Input
                type="number"
                min="1"
                placeholder="Jours"
                className="w-20"
                {...form.register(`medicaments.${index}.duree_jours`)}
              />
              <Input
                placeholder="Quantité (ex: 1 flacon)"
                {...form.register(`medicaments.${index}.quantite`)}
              />
            </div>

            <Input
              placeholder="Instructions particulières (optionnel)"
              className="mt-2"
              {...form.register(`medicaments.${index}.instructions`)}
            />
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-3"
        onClick={() =>
          append({
            medicament_id: null,
            nom_prescrit: '',
            forme_galenique: 'AUTRE',
            dosage: '',
            oeil: 'ODG',
            posologie: '',
            duree_jours: null,
            quantite: '',
            instructions: '',
          } satisfies LigneMedicament)
        }
      >
        <Plus className="mr-1 size-4" />
        Ajouter un médicament
      </Button>

      {/* ----- Pied de bloc : notes générales + prochain RDV ----- */}
      <div className="mt-6 space-y-3 border-t border-border pt-4">
        <div>
          <Label
            htmlFor="notes_generales"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Instructions générales
          </Label>
          <DictableField
            champ="ordonnance.notes_generales"
            label="Instructions générales"
          >
            <Input
              id="notes_generales"
              placeholder="ex : ne pas arrêter brutalement le traitement"
              {...form.register('notes_generales')}
            />
          </DictableField>
        </div>
        <div>
          <Label
            htmlFor="prochain_rdv"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Prochain RDV
          </Label>
          <Input
            id="prochain_rdv"
            placeholder="ex : Dans 3 mois — ou 15/06/2026"
            {...form.register('prochain_rdv')}
          />
        </div>
      </div>
    </div>
  );
}
