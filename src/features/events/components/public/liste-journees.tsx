'use client';

import Link from 'next/link';
import { useState } from 'react';

import { paths } from '@/config/paths';

import type { EventPublic } from '../../types/schemas';
import { estPour } from '../../utils/journee';

import { CarteJournee } from './carte-journee';
import { type ChoixPublic, FiltrePublics } from './filtre-publics';

interface ListeJourneesProps {
  journees: EventPublic[];
  passees?: boolean;
  /** Présent quand il reste des journées à charger. */
  onPlus?: () => void;
  enCharge?: boolean;
}

function annonce(nombre: number): string {
  if (nombre === 0) return 'Aucune journée affichée';
  return nombre === 1 ? '1 journée affichée' : `${nombre} journées affichées`;
}

export function ListeJournees({
  journees,
  passees = false,
  onPlus,
  enCharge,
}: ListeJourneesProps) {
  const [choix, setChoix] = useState<ChoixPublic>('tous');
  const visibles = journees.filter(
    (journee) => choix === 'tous' || estPour(journee, choix),
  );
  return (
    <section
      id="liste"
      aria-labelledby="titre-liste"
      className={passees ? 'pt-10' : 'pt-24'}
    >
      <div className="filet mb-9 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h2 className="se h2" id="titre-liste">
            {passees ? 'Ce qui a déjà eu lieu' : 'Les journées suivantes'}
          </h2>
          <p className="cap" style={{ paddingTop: 8 }}>
            {passees ? (
              <Link href={paths.events.publicList.getHref()}>
                Voir les prochaines journées
              </Link>
            ) : (
              <Link href={paths.events.publicPast.getHref()}>
                Voir les journées passées
              </Link>
            )}
          </p>
        </div>
        {journees.length > 0 ? (
          <FiltrePublics choix={choix} onChoix={setChoix} />
        ) : null}
      </div>
      {visibles.length > 0 ? (
        <div className="g3">
          {visibles.map((journee) => (
            <CarteJournee key={journee.slug} journee={journee} />
          ))}
        </div>
      ) : (
        <p className="mu">
          {choix === 'tous'
            ? passees
              ? 'Aucune journée passée pour le moment.'
              : 'Pas d’autre journée annoncée pour le moment.'
            : 'Aucune journée pour ce public dans cette liste.'}
        </p>
      )}
      {onPlus ? (
        <button
          type="button"
          className="bt s mt-10"
          onClick={onPlus}
          disabled={enCharge}
        >
          {enCharge ? 'Chargement…' : 'Afficher plus de journées'}
        </button>
      ) : null}
      <p className="sr-only" role="status">
        {annonce(visibles.length)}
      </p>
    </section>
  );
}
