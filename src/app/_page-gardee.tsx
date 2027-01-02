/* eslint-disable check-file/filename-naming-convention */
'use client';

import type { ReactNode } from 'react';

import { AppShell as Shell } from '@/app/_shell';
import { Can, type CanProps } from '@/components/ui/can/can';
import {
  EtatAccesRefuse,
  EtatErreurDroits,
  EtatVerificationDroits,
} from '@/components/ui/can/etats-droits';
import { useUser } from '@/lib/auth';
import { useMyCapabilities } from '@/lib/capabilities';
import { isCapabilityBacked } from '@/lib/permission-capability-map';

interface PageGardeeProps extends Pick<CanProps, 'permission' | 'capability'> {
  /** Titre de la page, gardé pendant la vérification et en cas de refus. */
  titre: string;
  /** Code du droit qui manque, nommé à la personne. */
  droit: string;
  children: ReactNode;
}

/**
 * Page entière sous un droit : au lieu d'une page blanche, dit que le droit se
 * vérifie, lequel manque, ou que le serveur n'a pas pu répondre. `children`
 * porte son propre cadre.
 */
export function PageGardee({
  titre,
  droit,
  children,
  ...garde
}: PageGardeeProps) {
  const { user } = useUser();
  const { data, errorUpdateCount, refetch } = useMyCapabilities({
    enabled: !!user,
  });
  const leServeurDecide =
    garde.capability !== undefined ||
    (garde.permission !== undefined && isCapabilityBacked(garde.permission));
  const panne = leServeurDecide && !data && errorUpdateCount > 0;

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
          {panne ? (
            <EtatErreurDroits onReessayer={refetch} />
          ) : (
            <EtatAccesRefuse droit={droit} />
          )}
        </Shell>
      }
    >
      {children}
    </Can>
  );
}
