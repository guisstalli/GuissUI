import { cn } from '@/lib/utils';

import type { EventPublic } from '../../types/schemas';
import { etatJournee, places } from '../../utils/journee';

interface JaugePlacesProps {
  journee: EventPublic;
  className?: string;
}

/** La part de places prises, en trait. Le nombre est toujours écrit à côté. */
export function JaugePlaces({ journee, className }: JaugePlacesProps) {
  const compte = places(journee);
  const etat = etatJournee(journee);
  if (compte?.pourcent == null || etat === 'passee' || etat === 'annulee')
    return null;
  return (
    <div className={cn('jg', className)} aria-hidden="true">
      <i style={{ width: `${compte.pourcent}%` }} />
    </div>
  );
}
