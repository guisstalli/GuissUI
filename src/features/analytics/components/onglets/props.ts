import type { ReactNode } from 'react';

import type { FiltresPage } from '../../utils/filtres-page';

export interface PropsOnglet {
  filtres: FiltresPage;
  /** Dernier jour lu, « AAAA-MM-JJ ». */
  fin: string;
  /** Effectif minimal affiché (réglage de la plateforme). */
  plancher: number;
  /** « Voir les examens », si la personne peut ouvrir la liste. */
  lienExamens?: ReactNode;
  lienPatients?: ReactNode;
}
