import { cn } from '@/lib/utils';

import type { UniteAcuite } from '../../types/types';

type UniteAcuiteSelectorProps = {
  value: UniteAcuite;
  onChange: (unite: UniteAcuite) => void;
};

const CHOIX: { value: UniteAcuite; label: string }[] = [
  { value: 'patient', label: 'Par patient' },
  { value: 'examen', label: 'Par examen' },
];

/**
 * Unité de comptage de l'acuité au meilleur œil (C20, décision 38) :
 * « Par patient » = le dernier examen de chaque patient (défaut),
 * « Par examen » = chaque examen compte. Groupe de boutons radio natifs :
 * flèches du clavier, lecteur d'écran et focus visibles sans code en plus.
 */
export const UniteAcuiteSelector = ({
  value,
  onChange,
}: UniteAcuiteSelectorProps) => (
  <fieldset className="mt-2 inline-flex rounded-md border border-input p-0.5">
    <legend className="sr-only">Unité de comptage de l’acuité</legend>
    {CHOIX.map((choix) => (
      <label
        key={choix.value}
        className={cn(
          'cursor-pointer rounded px-2.5 py-1 text-xs font-medium text-muted-foreground',
          'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
          value === choix.value && 'bg-primary text-primary-foreground',
        )}
      >
        <input
          type="radio"
          name="unite-acuite"
          value={choix.value}
          checked={value === choix.value}
          onChange={() => onChange(choix.value)}
          className="sr-only"
        />
        {choix.label}
      </label>
    ))}
  </fieldset>
);
