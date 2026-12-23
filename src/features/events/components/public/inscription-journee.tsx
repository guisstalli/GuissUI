import { CalendarPlus } from 'lucide-react';
import Link from 'next/link';

import { paths } from '@/config/paths';
import { telechargerAgenda } from '@/utils/agenda';

import type { EventPublic } from '../../types/schemas';
import { entreeAgenda, etatJournee, places } from '../../utils/journee';

import { FaitsJournee } from './faits-journee';
import { JaugePlaces } from './jauge-places';
import { LienInscription } from './lien-inscription';

const FERMETURE = {
  complete: 'Cette journée est complète.',
  passee: 'Cette journée a déjà eu lieu.',
  annulee: 'Cette journée est annulée.',
} as const;

/** Le cadre de la fiche : les faits, les places et l'inscription. */
export function InscriptionJournee({ journee }: { journee: EventPublic }) {
  const etat = etatJournee(journee);
  const compte = places(journee);
  return (
    <div className="cadre">
      <FaitsJournee journee={journee} />
      <div className="grid gap-2">
        <JaugePlaces journee={journee} />
        {etat !== 'ouverte' ? (
          <p>
            <strong>{FERMETURE[etat]}</strong>
          </p>
        ) : compte ? (
          <p className="sm">
            <strong>{compte.libres}</strong> {compte.total}
          </p>
        ) : null}
      </div>
      <div className="actions hors-impression">
        {etat === 'ouverte' ? (
          <>
            <LienInscription journee={journee} className="bt">
              S’inscrire
            </LienInscription>
            <button
              type="button"
              className="bt s"
              onClick={() => telechargerAgenda(entreeAgenda(journee))}
            >
              <CalendarPlus size={18} aria-hidden="true" />
              Ajouter à mon agenda
            </button>
          </>
        ) : (
          <Link className="bt s" href={paths.events.publicList.getHref()}>
            Voir les autres dates
          </Link>
        )}
      </div>
    </div>
  );
}
