import { aujourdhui, dateLongue, jourCourt } from '@/utils/dates-fr';

import type { JourDisponible } from '../../types/schemas';

interface BoutonJourProps {
  jour: JourDisponible;
  choisi: boolean;
  onChoix: () => void;
}

function etatDuJour({ date, ferme, heures_libres: libres }: JourDisponible) {
  if (libres > 0) return `${libres} libre${libres > 1 ? 's' : ''}`;
  if (date < aujourdhui()) return 'Passé';
  return ferme ? 'Fermé' : 'Complet';
}

export function BoutonJour({ jour, choisi, onChoix }: BoutonJourProps) {
  const { nom, numero } = jourCourt(jour.date);
  const etat = etatDuJour(jour);
  return (
    <button
      type="button"
      className="jour"
      aria-pressed={choisi}
      aria-label={`${dateLongue(jour.date)}, ${etat.toLowerCase()}`}
      disabled={jour.heures_libres === 0}
      onClick={onChoix}
    >
      <span className="nom">{nom}</span>
      <span className="se">{numero}</span>
      <span>{etat}</span>
    </button>
  );
}
