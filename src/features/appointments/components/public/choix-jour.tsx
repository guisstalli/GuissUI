import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useRef } from 'react';

import { heureCourte } from '@/components/ui/affiche/affiche';
import { dateLongue, libelleSemaine, plusJours } from '@/utils/dates-fr';

import type { useCreneaux } from '../../hooks/use-creneaux';
import { formatSlot } from '../../utils/format';

import { BoutonJour } from './bouton-jour';

const JOURS_OUVRES = 5;

interface ChoixJourProps {
  creneaux: ReturnType<typeof useCreneaux>;
  date: string;
  /** Vrai tant qu'aucune heure n'est choisie. */
  proposerPremiere: boolean;
  onJour: (date: string) => void;
  onPremiere: (date: string, heure: string) => void;
}

export function ChoixJour({
  creneaux,
  date,
  proposerPremiere,
  onJour,
  onPremiere,
}: ChoixJourProps) {
  const titre = useRef<HTMLHeadingElement>(null);
  const { debut, semaine } = creneaux;
  // Le week-end ne prend de la place que si le centre y ouvre.
  const jours = semaine.data?.jours.filter(
    (jour, rang) => rang < JOURS_OUVRES || !jour.ferme,
  );
  const fin = jours?.at(-1)?.date ?? plusJours(debut, JOURS_OUVRES - 1);
  const premiere = semaine.data?.premiere_libre;
  const colonnes = jours?.length ?? JOURS_OUVRES;

  return (
    <section aria-labelledby="question-jour" className="grid gap-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 ref={titre} tabIndex={-1} className="se h2" id="question-jour">
          Quel jour ?
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="ln carre"
            aria-label="Semaine précédente"
            disabled={creneaux.estPremiereSemaine}
            onClick={creneaux.precedente}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <span
            className="sm min-w-[150px] text-center font-semibold"
            aria-live="polite"
          >
            {libelleSemaine(debut, fin)}
          </span>
          <button
            type="button"
            className="ln carre"
            aria-label="Semaine suivante"
            onClick={creneaux.suivante}
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
      {semaine.isError ? (
        <div className="pile" role="alert" style={{ gap: 14 }}>
          <p className="alerte">Les jours libres n’ont pas pu être chargés.</p>
          <button
            type="button"
            className="bt s m"
            onClick={() => void semaine.refetch()}
          >
            Réessayer
          </button>
        </div>
      ) : (
        <div
          role="group"
          aria-labelledby="question-jour"
          aria-busy={semaine.isPending}
          className="grid gap-[clamp(5px,0.6vw,8px)]"
          style={{
            gridTemplateColumns: `repeat(${colonnes}, minmax(0, 1fr))`,
          }}
        >
          {jours
            ? jours.map((jour) => (
                <BoutonJour
                  key={jour.date}
                  jour={jour}
                  choisi={jour.date === date}
                  onChoix={() => onJour(jour.date)}
                />
              ))
            : Array.from({ length: JOURS_OUVRES }, (_, rang) => (
                <div key={rang} className="attente h-[130px]" />
              ))}
        </div>
      )}
      {proposerPremiere && premiere ? (
        <button
          type="button"
          className="ln justify-self-start text-left"
          onClick={() => {
            onPremiere(premiere.date, formatSlot(premiere.heure_debut));
            // Ce bouton va disparaître : le focus reste dans la section.
            titre.current?.focus({ preventScroll: true });
          }}
        >
          <Clock size={18} aria-hidden="true" className="flex-none" />
          <span>
            Prendre la première heure libre : {dateLongue(premiere.date)},{' '}
            {heureCourte(premiere.heure_debut)}
          </span>
        </button>
      ) : null}
      {semaine.data && !premiere ? (
        <p className="mu">
          Aucune heure n’est libre pour le moment. Appelez le centre.
        </p>
      ) : null}
    </section>
  );
}
