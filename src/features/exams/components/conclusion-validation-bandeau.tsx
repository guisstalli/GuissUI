'use client';

import { ShieldAlert } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { useUser } from '@/lib/auth';

import type { ConclusionApi } from '../types/api-schemas';
import {
  conclusionAViser,
  conclusionARevalider,
  conclusionEstAValider,
  estMedecin,
  LIBELLE_A_REVALIDER,
  LIBELLE_A_VISER,
  LIBELLE_A_VALIDER,
  libelleValidation,
} from '../utils/conclusion-status';

interface ConclusionValidationBandeauProps {
  /** Conclusion telle que renvoyée par l'API. */
  conclusion?: ConclusionApi | null;
}

/**
 * Statut d'une conclusion (PRE-8, D39).
 *
 * Dit à qui regarde l'écran pourquoi rien ne sort pour l'instant : l'examen
 * n'est pas conclu tant qu'un médecin n'a pas validé, donc ni certificat ni
 * aptitude. Au médecin, il rappelle ce qu'il lui reste à faire. Une fois la
 * conclusion validée, il affiche qui l'a validée et quand.
 */
export function ConclusionValidationBandeau({
  conclusion,
}: ConclusionValidationBandeauProps) {
  const { user } = useUser();
  const medecin = estMedecin(user?.role);
  const aValider = conclusionEstAValider(conclusion);
  const aViser = conclusionAViser(conclusion);

  // « À viser » n'est qu'une information pour le médecin : la conclusion est validée, rien n'est bloqué. Pour tout autre
  // compte (et sans conclusion en attente), on affiche seulement qui a validé et quand.
  if (!aValider && !(aViser && medecin)) {
    const validation = libelleValidation(conclusion);
    return validation ? (
      <p className="mb-4 text-sm text-muted-foreground" role="status">
        {validation}
      </p>
    ) : null;
  }

  if (!aValider) {
    return (
      <div
        role="status"
        className="mb-4 flex items-start gap-3 rounded-md border p-3"
      >
        <ShieldAlert
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <Badge variant="secondary">{LIBELLE_A_VISER}</Badge>
          <p className="text-sm text-muted-foreground">
            Cette conclusion a été saisie par un agent de saisie et reste valide
            : vous pouvez la viser pour confirmer qu’un médecin l’a relue.
          </p>
        </div>
      </div>
    );
  }

  const aRevalider = conclusionARevalider(conclusion);
  const titre = aRevalider
    ? LIBELLE_A_REVALIDER
    : medecin
      ? LIBELLE_A_VALIDER
      : 'Enregistré — à valider par un médecin';

  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-3 rounded-md border border-warning bg-warning-subtle p-3"
    >
      <ShieldAlert
        className="mt-0.5 size-4 shrink-0 text-warning"
        aria-hidden="true"
      />
      <div className="space-y-1">
        <Badge variant="secondary">{titre}</Badge>
        <p className="text-sm text-muted-foreground">
          {medecin
            ? aRevalider
              ? 'La conclusion ou une mesure a été modifiée depuis votre validation. Relisez la conclusion, puis validez-la de nouveau.'
              : 'Relisez cette conclusion, corrigez si besoin, puis validez-la : sans votre validation, l’examen n’est pas conclu.'
            : 'L’examen n’est pas conclu : aucun certificat ni aucune aptitude ne sort tant qu’un médecin n’a pas validé cette conclusion.'}
        </p>
      </div>
    </div>
  );
}
