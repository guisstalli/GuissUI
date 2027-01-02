import { type ReactNode, useId } from 'react';

import { classeChamp, Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface OptionChamp {
  valeur: string;
  libelle: string;
}

interface ChampSaisieProps {
  libelle: string;
  valeur: string;
  onChange: (valeur: string) => void;
  onBlur?: () => void;
  /** Avec des options, une liste ; sans, un champ de texte ou de date. */
  options?: ReadonlyArray<OptionChamp>;
  type?: 'text' | 'date' | 'number';
  /** `ligne` : libellé à gauche, champ à droite (fiche). `pile` : formulaire. */
  disposition?: 'ligne' | 'pile';
  obligatoire?: boolean;
  indice?: string;
  maxLength?: number;
  max?: string;
  /** Refus : bloque l'enregistrement. */
  erreur?: string;
  /** Avis : signale sans bloquer. */
  avis?: string;
  /** Sous le champ : doublon trouvé, lien vers une fiche… */
  children?: ReactNode;
  /** Remplace le champ ; reçoit les attributs qui le relient à son libellé. */
  rendre?: (attributs: {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby': string;
  }) => ReactNode;
}

/** Un champ, son libellé et ses messages, en lecture comme en saisie. */
export function ChampSaisie({
  libelle,
  valeur,
  onChange,
  onBlur,
  options,
  type = 'text',
  disposition = 'pile',
  obligatoire = false,
  indice,
  maxLength,
  max,
  erreur,
  avis,
  children,
  rendre,
}: ChampSaisieProps) {
  const id = useId();
  const idMessage = `${id}-message`;
  const ligne = disposition === 'ligne';
  const attributs = {
    id,
    'aria-invalid': Boolean(erreur),
    'aria-describedby': idMessage,
  };
  const communs = {
    ...attributs,
    'aria-required': obligatoire || undefined,
    value: valeur,
    onBlur,
  };

  return (
    <div
      className={cn(
        ligne
          ? 'border-t border-border py-1.5 first:border-t-0'
          : 'flex min-w-0 flex-col gap-1.5',
      )}
    >
      <div
        className={cn(
          ligne
            ? 'flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4'
            : 'contents',
        )}
      >
        <label
          htmlFor={id}
          className={cn(
            'text-sm',
            ligne ? 'text-muted-foreground' : 'font-medium text-foreground',
          )}
        >
          {libelle}
          {obligatoire && <span className="sr-only"> (obligatoire)</span>}
        </label>
        <div className={cn(ligne && 'w-full sm:w-60')}>
          {rendre ? (
            rendre(attributs)
          ) : options ? (
            <select
              {...communs}
              onChange={(e) => onChange(e.target.value)}
              className={classeChamp}
            >
              <option value="">Choisir…</option>
              {options.map((option) => (
                <option key={option.valeur} value={option.valeur}>
                  {option.libelle}
                </option>
              ))}
            </select>
          ) : (
            <Input
              {...communs}
              type={type}
              min={type === 'number' ? 0 : undefined}
              max={max}
              placeholder={indice}
              maxLength={maxLength}
              onChange={(e) => onChange(e.target.value)}
            />
          )}
        </div>
      </div>
      <div
        id={idMessage}
        role={erreur ? 'alert' : undefined}
        className={cn(
          'text-xs empty:hidden',
          ligne && 'mt-1 sm:text-right',
          erreur ? 'text-danger' : 'text-warning',
        )}
      >
        {erreur || avis}
      </div>
      {children}
    </div>
  );
}

/** La même ligne, en lecture. À placer dans une `<dl>`. */
export function LigneLue({
  libelle,
  children,
  avis,
}: {
  libelle: string;
  children?: ReactNode;
  avis?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-border py-2 text-sm first:border-t-0">
      <dt className="text-muted-foreground">{libelle}</dt>
      <dd className="min-w-0 break-words text-right font-medium">
        {children || (
          <span className="font-normal text-muted-foreground">
            Non renseigné
          </span>
        )}
        {avis && (
          <span className="block text-xs font-normal text-warning">{avis}</span>
        )}
      </dd>
    </div>
  );
}
