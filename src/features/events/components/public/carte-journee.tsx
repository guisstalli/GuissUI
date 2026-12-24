import { ArrowRight, MapPin, Users } from 'lucide-react';
import Link from 'next/link';

import { Affiche } from '@/components/ui/affiche/affiche';
import { paths } from '@/config/paths';

import type { EventPublic } from '../../types/schemas';
import {
  afficheDe,
  etatJournee,
  lieuComplet,
  places,
  pourQui,
} from '../../utils/journee';

import { JaugePlaces } from './jauge-places';
import { LienInscription } from './lien-inscription';

function resume(journee: EventPublic): string {
  const etat = etatJournee(journee);
  if (etat === 'complete') return 'Complet';
  if (etat === 'annulee') return 'Journée annulée';
  if (etat === 'passee') return 'Journée passée';
  const compte = places(journee);
  return compte
    ? `${compte.libres} ${compte.total}`.trim()
    : 'Places sans limite';
}

export function CarteJournee({ journee }: { journee: EventPublic }) {
  const fiche = paths.events.publicDetail.getHref(journee.slug);
  return (
    <article className="flex flex-col gap-[18px]">
      <Link href={fiche} className="affiche-lien block no-underline">
        <Affiche {...afficheDe(journee)} />
      </Link>
      <div className="grid gap-2.5">
        <p className="rang sm">
          <MapPin size={18} aria-hidden="true" />
          <span>{lieuComplet(journee)}</span>
        </p>
        <p className="rang sm">
          <Users size={18} aria-hidden="true" />
          <span>
            {pourQui(journee)}
            {journee.gratuit ? ', gratuit' : ''}
          </span>
        </p>
        <JaugePlaces journee={journee} />
        <div className="flex items-center justify-between gap-3">
          <strong className="sm font-semibold">{resume(journee)}</strong>
          {etatJournee(journee) === 'ouverte' ? (
            <LienInscription journee={journee} className="ln">
              S’inscrire
              <span className="sr-only"> : {journee.titre}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </LienInscription>
          ) : (
            <Link href={fiche} className="ln">
              Voir la journée
              <span className="sr-only"> : {journee.titre}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
