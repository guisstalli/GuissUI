'use client';

import { useId } from 'react';
import { useFormContext } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { ChampNombre } from '@/components/ui/champ-nombre/champ-nombre';
import { FormField } from '@/components/ui/form';
import { cn } from '@/lib/utils';

interface MesureChampProps {
  name: string;
  /** Nom complet, dit aux lecteurs d'écran : « Œil droit (OD), sphère ». */
  nom: string;
  /** Libellé écrit au-dessus du champ. */
  libelle: string;
  /** Le libellé est déjà en tête de colonne sur un écran large. */
  enTete?: boolean;
  unite?: string;
  /** La mesure peut être négative : un bouton change son signe. */
  signe?: boolean;
  /** Avis non bloquant. */
  avis?: string | null;
  /** Précision sur ce qui sera enregistré. */
  note?: string | null;
  onChanger?: (valeur: number | null) => void;
  className?: string;
}

/** Une mesure chiffrée du formulaire, avec son erreur, son avis ou sa note. */
export function MesureChamp({
  name,
  nom,
  libelle,
  enTete = false,
  unite,
  signe = false,
  avis,
  note,
  onChanger,
  className,
}: MesureChampProps) {
  const form = useFormContext();
  const id = useId();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field: { value, onChange, onBlur, ref }, fieldState }) => (
        <div className={cn('min-w-0', className)}>
          <label
            htmlFor={id}
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            <span aria-hidden="true" className={cn(enTete && 'lg:hidden')}>
              {libelle}
            </span>
            <span className="sr-only">{nom}</span>
          </label>
          <div className="flex gap-1.5">
            {signe && (
              <Button
                type="button"
                variant="outline"
                className="w-12 shrink-0 px-0 text-[13px] font-semibold"
                aria-label={`Changer le signe, ${nom}`}
                disabled={!value}
                onClick={() => onChange(-value)}
              >
                − / +
              </Button>
            )}
            <ChampNombre
              ref={ref}
              id={id}
              valeur={value}
              onChange={(lue) => {
                onChange(lue);
                onChanger?.(lue);
              }}
              onBlur={onBlur}
              signe={signe}
              unite={unite}
              classeCadre="min-w-0 flex-1"
              aria-invalid={!!fieldState.error}
              aria-describedby={`${id}-message`}
            />
          </div>
          <div id={`${id}-message`} aria-live="polite">
            {fieldState.error ? (
              <p role="alert" className="mt-1 text-xs font-medium text-danger">
                {fieldState.error.message}
              </p>
            ) : avis ? (
              <p className="mt-1 text-xs font-medium text-warning">{avis}</p>
            ) : (
              note && (
                <p className="mt-1 text-xs text-muted-foreground">{note}</p>
              )
            )}
          </div>
        </div>
      )}
    />
  );
}
