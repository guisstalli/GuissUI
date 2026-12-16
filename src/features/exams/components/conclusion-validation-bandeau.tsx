'use client';

import { ShieldAlert } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { useUser } from '@/lib/auth';

import { LIBELLE_A_VALIDER } from '../utils/conclusion-status';

interface ConclusionValidationBandeauProps {
  /** Vrai quand la conclusion est préparée et attend un médecin. */
  aValider: boolean;
}

/**
 * Statut d'une conclusion préparée par l'agent de saisie (PRE-8).
 *
 * Dit à qui regarde l'écran pourquoi rien ne sort pour l'instant : l'examen
 * n'est pas conclu tant qu'un médecin n'a pas validé, donc ni certificat ni
 * aptitude. Au médecin, il rappelle ce qu'il lui reste à faire.
 */
export function ConclusionValidationBandeau({
  aValider,
}: ConclusionValidationBandeauProps) {
  const { user } = useUser();
  if (!aValider) return null;

  const medecin = user?.role === 'DOCTEUR' || user?.role === 'SUPERUSER';

  return (
    <div
      role="status"
      className="border-warning/40 bg-warning/10 mb-4 flex items-start gap-3 rounded-md border p-3"
    >
      <ShieldAlert
        className="mt-0.5 size-4 shrink-0 text-warning"
        aria-hidden="true"
      />
      <div className="space-y-1">
        <Badge variant="secondary">{LIBELLE_A_VALIDER}</Badge>
        <p className="text-sm text-muted-foreground">
          {medecin
            ? 'Cette conclusion a été préparée par la saisie. Relisez-la, corrigez si besoin, puis validez-la : sans votre validation, l’examen n’est pas conclu.'
            : 'L’examen n’est pas conclu : aucun certificat ni aucune aptitude ne sort tant qu’un médecin n’a pas validé cette conclusion.'}
        </p>
      </div>
    </div>
  );
}
