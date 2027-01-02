import type { ReactNode } from 'react';

import { classeLibelleSection } from './styles';

/** Une ligne de la conclusion : libellé à gauche, champ à droite. */
export function LigneChamp({
  libelle,
  children,
}: {
  libelle: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2 border-t border-border py-4 first:border-t-0 md:grid-cols-[200px_minmax(0,1fr)] md:gap-6">
      <div className={classeLibelleSection}>{libelle}</div>
      <div className="min-w-0 space-y-3">{children}</div>
    </div>
  );
}
