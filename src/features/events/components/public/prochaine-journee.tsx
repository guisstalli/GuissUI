import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { Affiche } from '@/components/ui/affiche/affiche';
import { paths } from '@/config/paths';
import { dateLongue } from '@/utils/dates-fr';

import type { EventPublic } from '../../types/schemas';
import { afficheDe, etatJournee } from '../../utils/journee';

import { FaitsJournee } from './faits-journee';
import { LienInscription } from './lien-inscription';

/** Tête de la page : la prochaine journée, son affiche et l'inscription. */
export function ProchaineJournee({ journee }: { journee: EventPublic }) {
  const fiche = paths.events.publicDetail.getHref(journee.slug);
  const complete = etatJournee(journee) === 'complete';
  const date = dateLongue(journee.date_event);
  return (
    <div className="colonnes" style={{ alignItems: 'center' }}>
      <div className="pile" style={{ flex: '1 1 420px' }}>
        <h1 className="se d">Journées de dépistage</h1>
        <p className="le" style={{ maxWidth: '32ch' }}>
          La prochaine a lieu {journee.ville ? `à ${journee.ville}, ` : ''}le{' '}
          {date}.{complete ? ' Elle est complète.' : ''}
        </p>
        <div className="w-full max-w-[520px]">
          <FaitsJournee journee={journee} avecPlaces />
        </div>
        <div className="actions" style={{ columnGap: 24 }}>
          {complete ? null : (
            <LienInscription journee={journee} className="bt">
              S’inscrire à cette journée
            </LienInscription>
          )}
          <Link className="ln" href={fiche}>
            Tout savoir
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <Link
        href={fiche}
        className="affiche-lien no-underline"
        style={{ flex: '0 1 480px', minWidth: 'min(100%, 300px)' }}
      >
        <Affiche {...afficheDe(journee)} />
      </Link>
    </div>
  );
}
