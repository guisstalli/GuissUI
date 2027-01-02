/* eslint-disable check-file/filename-naming-convention */
'use client';

import type { ReactNode } from 'react';

import { AppShell as Shell } from '@/app/_shell';
import { Can, type CanProps } from '@/components/ui/can/can';
import {
  EtatAccesRefuse,
  EtatVerificationDroits,
} from '@/components/ui/can/etats-droits';

interface PageGardeeProps extends Pick<CanProps, 'permission' | 'capability'> {
  /** Titre de la page, gardé pendant la vérification et en cas de refus. */
  titre: string;
  /** Code du droit qui manque, nommé à la personne. */
  droit: string;
  children: ReactNode;
}

/**
 * Page entière sous un droit : au lieu d'une page blanche, dit que le droit se
 * vérifie ou lequel manque. `children` porte son propre cadre.
 */
export function PageGardee({
  titre,
  droit,
  children,
  ...garde
}: PageGardeeProps) {
  return (
    <Can
      {...garde}
      attente={
        <Shell title={titre}>
          <EtatVerificationDroits />
        </Shell>
      }
      fallback={
        <Shell title={titre}>
          <EtatAccesRefuse droit={droit} />
        </Shell>
      }
    >
      {children}
    </Can>
  );
}
