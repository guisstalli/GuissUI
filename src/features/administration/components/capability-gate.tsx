'use client';

import type { ReactNode } from 'react';

import {
  EtatAccesRefuse,
  EtatErreurDroits,
  EtatVerificationDroits,
} from '@/components/ui/can/etats-droits';
import {
  type CapabilityCode,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';

type CapabilityGateProps = {
  capability: CapabilityCode;
  children: ReactNode;
};

/**
 * Enveloppe une page sur une capacité serveur. Quatre états : vérification,
 * autorisé, refusé (le droit manquant est nommé), et panne. Une panne n'est
 * jamais présentée comme un refus.
 */
export function CapabilityGate({ capability, children }: CapabilityGateProps) {
  const { data, isPending, refetch } = useMyCapabilities();

  if (data) {
    return hasCapability(data, capability) ? (
      <>{children}</>
    ) : (
      <EtatAccesRefuse droit={capability} />
    );
  }
  return isPending ? (
    <EtatVerificationDroits />
  ) : (
    <EtatErreurDroits onReessayer={refetch} />
  );
}
