import type { EventPublic } from '../../types/schemas';
import { lieuComplet, pourQui, quand } from '../../utils/journee';

interface FaitsJourneeProps {
  journee: EventPublic;
}

export function FaitsJournee({ journee }: FaitsJourneeProps) {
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
    </dl>
  );
}
