'use client';

import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import type { ReactNode } from 'react';

import {
  classeCadreSegments,
  classeSegment,
  classeSegmentActif,
} from '@/components/ui/tabs/tabs';
import { cn } from '@/lib/utils';

interface OptionSegment<T extends string> {
  valeur: T;
  libelle: ReactNode;
  /** Effectif écrit après le libellé. Absent tant qu'il n'est pas connu. */
  compte?: number;
  disabled?: boolean;
}

interface SegmentsProps<T extends string> {
  /** Nom accessible du groupe : « Filtrer par état », « Sous cycloplégie ? ». */
  libelle: string;
  options: ReadonlyArray<OptionSegment<T>>;
  /** `null` ou `undefined` : aucune réponse choisie (formulaire clinique). */
  valeur: T | null | undefined;
  onChange: (valeur: T) => void;
  /**
   * `filtre` change ce que montre la page (boutons enfoncés) ; `reponse`
   * répond à une question (boutons radio, flèches du clavier).
   */
  usage?: 'filtre' | 'reponse';
  disabled?: boolean;
  /** Les segments se partagent toute la largeur. */
  pleineLargeur?: boolean;
  className?: string;
}

/**
 * Choix court dans un cadre gris. Pour de vrais onglets, qui changent de
 * panneau, prendre `Tabs`.
 */
export function Segments<T extends string>({
  libelle,
  options,
  valeur,
  onChange,
  usage = 'filtre',
  disabled = false,
  pleineLargeur = false,
  className,
}: SegmentsProps<T>) {
  const classeCadre = cn(
    classeCadreSegments,
    pleineLargeur && 'flex w-full',
    className,
  );
  const classeBouton = (actif: boolean) =>
    cn(classeSegment, pleineLargeur && 'flex-1', actif && classeSegmentActif);
  const contenu = ({ libelle: texte, compte }: OptionSegment<T>) => (
    <>
      {texte}
      {compte !== undefined && (
        <span className="tabular-nums text-muted-foreground"> {compte}</span>
      )}
    </>
  );

  if (usage === 'reponse') {
    return (
      <RadioGroupPrimitive.Root
        aria-label={libelle}
        // Chaîne vide et non `undefined` : le groupe reste contrôlé, sans choix.
        value={valeur ?? ''}
        onValueChange={(v) => onChange(v as T)}
        disabled={disabled}
        orientation="horizontal"
        className={classeCadre}
      >
        {options.map((option) => (
          <RadioGroupPrimitive.Item
            key={option.valeur}
            value={option.valeur}
            disabled={option.disabled}
            className={classeBouton(option.valeur === valeur)}
          >
            {contenu(option)}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
    );
  }

  return (
    <div role="group" aria-label={libelle} className={classeCadre}>
      {options.map((option) => (
        <button
          key={option.valeur}
          type="button"
          aria-pressed={option.valeur === valeur}
          disabled={disabled || option.disabled}
          onClick={() => onChange(option.valeur)}
          className={classeBouton(option.valeur === valeur)}
        >
          {contenu(option)}
        </button>
      ))}
    </div>
  );
}
