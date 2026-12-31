import type { ReactNode } from 'react';

import { CENTRE_PUBLIC, type RubriquePublique } from '@/config/site-public';
import type { CouleurDuSite } from '@/lib/couleur-du-site';

import { EntetePublic } from './entete-public';

interface CoquePubliqueProps {
  /** Rubrique du menu à marquer comme ouverte. */
  rubrique?: RubriquePublique;
  couleur?: CouleurDuSite;
  children: ReactNode;
}

/** En-tête, contenu et pied des pages publiques, dans l'identité du site. */
export function CoquePublique({
  rubrique,
  couleur = 'bleu',
  children,
}: CoquePubliqueProps) {
  return (
    <div className="site-public" data-couleur={couleur}>
      <a className="evitement" href="#contenu">
        Aller au contenu
      </a>
      <EntetePublic rubrique={rubrique} />
      <main id="contenu" tabIndex={-1}>
        {children}
      </main>
      <footer className="ft">
        <div className="c">
          <span>
            {CENTRE_PUBLIC.nom}, {CENTRE_PUBLIC.lieu}
          </span>
          <a href={CENTRE_PUBLIC.telephoneHref}>{CENTRE_PUBLIC.telephone}</a>
          <a href={`mailto:${CENTRE_PUBLIC.email}`}>{CENTRE_PUBLIC.email}</a>
        </div>
      </footer>
    </div>
  );
}
