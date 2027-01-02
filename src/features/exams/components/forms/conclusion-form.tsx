'use client';

import type { ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { DictableField } from '@/components/ui/dictation/dictable-field';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui/form';
import { ICDSelector } from '@/components/ui/icd-selector';
import {
  MAX_DIAGNOSTICS,
  VISION_APTITUDE,
} from '@/features/exams/types/schemas';

import { LIBELLES_APTITUDE } from '../../utils/aptitude';
import { LigneChamp } from '../conclusion/ligne-champ';

interface ConclusionFormProps {
  namePrefix?: string;
  /**
   * L'aptitude visuelle est un verdict de qualification à la CONDUITE : elle
   * n'a pas de sens pour un patient qui n'est pas conducteur.
   */
  isDriver?: boolean;
  /** Sous le diagnostic : les rappels de l'API. */
  rappels?: ReactNode;
  /** Ligne « Ordonnance », pour qui prescrit. */
  ordonnance?: ReactNode;
}

/** Saisie de la conclusion, une ligne par champ. Aucun champ n'est obligatoire. */
export function ConclusionForm({
  namePrefix = '',
  isDriver = false,
  rappels,
  ordonnance,
}: ConclusionFormProps) {
  const form = useFormContext();
  const prefix = namePrefix ? `${namePrefix}.` : '';

  // Règle d'affichage de l'aptitude visuelle :
  //   conducteur                        → saisissable ;
  //   non-conducteur, champ vide        → masqué (le cas normal désormais) ;
  //   non-conducteur, valeur DÉJÀ saisie → affiché en lecture seule.
  // Le troisième cas n'est pas théorique : 140 conclusions de non-conducteurs
  // portent une aptitude en base. Les masquer effacerait de la vue une donnée
  // clinique enregistrée, sans que personne ne sache qu'elle existe encore.
  const visionValue = form.watch(`${prefix}vision`);
  const showVision = isDriver || Boolean(visionValue);
  const visionReadOnly = !isDriver && Boolean(visionValue);

  const texteLibre = (champ: 'cat' | 'traitement', libelle: string) => (
    <FormField
      control={form.control}
      name={`${prefix}${champ}`}
      render={({ field }) => (
        <FormItem>
          <LigneChamp libelle={<FormLabel>{libelle}</FormLabel>}>
            <FormControl>
              <Textarea
                rows={2}
                {...field}
                value={field.value ?? ''}
                onChange={(e) => field.onChange(e.target.value || null)}
              />
            </FormControl>
            <FormMessage />
          </LigneChamp>
        </FormItem>
      )}
    />
  );

  return (
    <div className="border-t border-border">
      <LigneChamp libelle="Diagnostic">
        <FormField
          control={form.control}
          name={`${prefix}diagnostic_cim_11`}
          render={({ field }) => (
            <FormItem>
              <ICDSelector
                label="Rechercher un diagnostic (CIM-11)"
                value={field.value || []}
                onChange={field.onChange}
                maxItems={MAX_DIAGNOSTICS}
                placeholder="Ex. : cataracte"
              />
              <FormMessage />
            </FormItem>
          )}
        />
        {rappels}
      </LigneChamp>

      {/* Conducteurs uniquement (voir la règle ci-dessus). */}
      {showVision && (
        <FormField
          control={form.control}
          name={`${prefix}vision`}
          render={({ field }) => (
            <FormItem>
              <LigneChamp libelle={<FormLabel>Aptitude visuelle</FormLabel>}>
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    onValueChange={(v) => v && field.onChange(v)}
                    value={field.value ?? ''}
                    disabled={visionReadOnly}
                  >
                    <FormControl>
                      <SelectTrigger className="w-64">
                        <SelectValue placeholder="Choisir…" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {VISION_APTITUDE.map((v) => (
                        <SelectItem key={v} value={v}>
                          {LIBELLES_APTITUDE[v]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {visionValue && !visionReadOnly && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Effacer l'aptitude visuelle"
                      onClick={() => field.onChange(null)}
                    >
                      Effacer
                    </Button>
                  )}
                </div>
                {visionReadOnly && (
                  <p className="text-xs text-muted-foreground">
                    Ce patient n&apos;est pas enregistré comme conducteur. Cette
                    aptitude a été saisie auparavant et reste consultable, mais
                    n&apos;est plus modifiable.
                  </p>
                )}
                <FormMessage />
              </LigneChamp>
            </FormItem>
          )}
        />
      )}

      {texteLibre('cat', 'Conduite à tenir')}
      {texteLibre('traitement', 'Traitement')}

      {ordonnance && <LigneChamp libelle="Ordonnance">{ordonnance}</LigneChamp>}

      <FormField
        control={form.control}
        name={`${prefix}observation`}
        render={({ field }) => (
          <FormItem>
            <LigneChamp libelle={<FormLabel>Observation</FormLabel>}>
              <DictableField champ="conclusion.observation" label="Observation">
                <FormControl>
                  <Textarea
                    rows={3}
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) => field.onChange(e.target.value || null)}
                  />
                </FormControl>
              </DictableField>
              <FormMessage />
            </LigneChamp>
          </FormItem>
        )}
      />
    </div>
  );
}
