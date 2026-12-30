import { type ReactNode, useId } from 'react';
import { useFormContext } from 'react-hook-form';

import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@/components/ui/form';

export type RenduSelecteurSite = (
  valeur: number | null,
  changer: (site: number | null) => void,
) => ReactNode;

interface ChampSitePatientProps {
  /** Chemin du patient dans le formulaire, vide s'il est à la racine. */
  prefixe?: 'patient.' | '';
  /**
   * Sélecteur de site, fourni par la page : il vit dans `features/sites` et un
   * import inter-features est interdit.
   */
  selecteur: RenduSelecteurSite;
}

/** Site du patient, ou la raison pour laquelle il est inconnu. */
export function ChampSitePatient({
  prefixe = '',
  selecteur,
}: ChampSitePatientProps) {
  const { control, setValue, clearErrors, watch } = useFormContext();
  const champSite = `${prefixe}site`;
  const champMotif = `${prefixe}site_inconnu_motif`;
  const estInconnu = typeof watch(champMotif) === 'string';
  const idTitre = useId();
  const idCase = useId();

  const basculer = (inconnu: boolean) => {
    setValue(champSite, null);
    setValue(champMotif, inconnu ? '' : null);
    clearErrors([champSite, champMotif]);
  };

  return (
    <div className="space-y-3">
      {estInconnu ? (
        <FormField
          control={control}
          name={champMotif}
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Pourquoi le site est-il inconnu ?{' '}
                <span className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input
                  placeholder="Ex. : ancienne fiche papier sans lieu"
                  maxLength={255}
                  {...field}
                  value={field.value ?? ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      ) : (
        <FormField
          control={control}
          name={champSite}
          render={({ field }) => (
            <FormItem>
              <p id={idTitre} className="text-sm font-medium leading-none">
                Site <span className="text-destructive">*</span>
              </p>
              <div role="group" aria-labelledby={idTitre}>
                {selecteur(field.value ?? null, (site) => {
                  field.onChange(site);
                  if (site) clearErrors(champSite);
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
      <div className="flex items-center gap-2">
        <Checkbox
          id={idCase}
          checked={estInconnu}
          onCheckedChange={(coche) => basculer(coche === true)}
        />
        <label htmlFor={idCase} className="text-sm text-muted-foreground">
          Site inconnu
        </label>
      </div>
    </div>
  );
}
