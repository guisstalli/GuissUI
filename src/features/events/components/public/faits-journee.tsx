import type { EventPublic } from '../../types/schemas';
import {
  etatJournee,
  lieuComplet,
  places,
  pourQui,
  quand,
} from '../../utils/journee';

interface FaitsJourneeProps {
  journee: EventPublic;
  /** Ajoute la ligne « Places ». */
  avecPlaces?: boolean;
}

export function FaitsJournee({ journee, avecPlaces }: FaitsJourneeProps) {
  const compte = places(journee);
  const ouverte = etatJournee(journee) === 'ouverte';
  return (
    <dl className="fa w-full">
      <div>
        <dt>Quand</dt>
        <dd>{quand(journee)}</dd>
      </div>
      <div>
        <dt>Où</dt>
        <dd>{lieuComplet(journee)}</dd>
      </div>
      <div>
        <dt>Pour qui</dt>
        <dd>
          {pourQui(journee)}
          {journee.gratuit ? '. C’est gratuit.' : ''}
        </dd>
      </div>
      {avecPlaces && ouverte && compte ? (
        <div>
          <dt>Places</dt>
          <dd>
            <strong>{compte.libres}</strong> {compte.total}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}
