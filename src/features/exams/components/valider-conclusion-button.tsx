'use client';

import { CheckCheck, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useUser } from '@/lib/auth';

import {
  type TypeExamen,
  useValiderConclusion,
} from '../api/valider-conclusion';
import type { ConclusionApi } from '../types/api-schemas';
import {
  conclusionAttendValidation,
  estMedecin,
} from '../utils/conclusion-status';

interface ValiderConclusionButtonProps {
  type: TypeExamen;
  examId: number;
  conclusion?: ConclusionApi | null;
  /**
   * La conclusion affichée n'est pas celle du serveur : l'enregistrer la valide
   * (PRE-8). Valider tout court viserait l'ancienne version.
   */
  onEnregistrer?: () => unknown;
  disabled?: boolean;
}

/**
 * Bouton dédié « Valider la conclusion » (PRE-8) : réservé aux médecins et au
 * SUPERUSER, affiché quand la conclusion est « à valider » ou « à viser ».
 * Le serveur reste l'autorité (403 pour tout autre compte).
 */
export function ValiderConclusionButton({
  type,
  examId,
  conclusion,
  onEnregistrer,
  disabled = false,
}: ValiderConclusionButtonProps) {
  const { user } = useUser();
  const { mutate, isPending } = useValiderConclusion();

  if (!estMedecin(user?.role) || !conclusionAttendValidation(conclusion)) {
    return null;
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={disabled || isPending || !(examId > 0)}
      onClick={() =>
        onEnregistrer ? void onEnregistrer() : mutate({ type, id: examId })
      }
    >
      {isPending ? (
        <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
      ) : (
        <CheckCheck className="mr-2 size-4" aria-hidden="true" />
      )}
      Valider la conclusion
    </Button>
  );
}
