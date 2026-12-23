import type { PublicVise } from '../../utils/journee';

export type ChoixPublic = PublicVise | 'tous';

const CHOIX: readonly { valeur: ChoixPublic; libelle: string }[] = [
  { valeur: 'tous', libelle: 'Tous' },
  { valeur: 'conducteurs', libelle: 'Conducteurs' },
  { valeur: 'enfants', libelle: 'Enfants' },
  { valeur: 'adultes', libelle: 'Adultes' },
];

interface FiltrePublicsProps {
  choix: ChoixPublic;
  onChoix: (choix: ChoixPublic) => void;
}

export function FiltrePublics({ choix, onChoix }: FiltrePublicsProps) {
  return (
    <div role="group" aria-label="Pour qui" className="flex flex-wrap gap-2">
      {CHOIX.map(({ valeur, libelle }) => (
        <button
          key={valeur}
          type="button"
          className="pi"
          aria-pressed={choix === valeur}
          onClick={() => onChoix(valeur)}
        >
          {libelle}
        </button>
      ))}
    </div>
  );
}
