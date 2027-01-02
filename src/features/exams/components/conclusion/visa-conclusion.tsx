import { Badge } from '@/components/ui/badge';

import type { ConclusionApi } from '../../types/api-schemas';
import {
  conclusionEstAValider,
  hasFilledConclusion,
} from '../../utils/conclusion-status';

const ecrireQuand = (date: string): string => {
  const quand = new Date(date);
  const jour = quand.toLocaleDateString('fr-FR');
  const heure = quand.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${jour} · ${heure.replace(':', ' h ')}`;
};

/**
 * Tampon « Vu · conclu » d'un examen terminé. Il ne nomme que le médecin qui a
 * VALIDÉ la conclusion (PRE-8), jamais l'agent qui l'a écrite.
 */
export function VisaConclusion({
  conclusion,
}: {
  conclusion: ConclusionApi | null | undefined;
}) {
  const medecin = conclusion?.valide_par?.nom_affiche.trim();
  const quand = conclusion?.valide_le ? ecrireQuand(conclusion.valide_le) : '';
  if (!medecin || conclusionEstAValider(conclusion)) {
    return (
      <Badge variant="neutre">
        {hasFilledConclusion(conclusion)
          ? 'Terminé · médecin validant non enregistré'
          : 'Terminé sans conclusion'}
      </Badge>
    );
  }
  return (
    <div
      role="img"
      aria-label={`Visa : conclusion validée par ${medecin}${quand && `, le ${quand}`}`}
      className="inline-flex -rotate-2 flex-col items-start gap-px border-2 border-primary bg-primary-subtle px-3.5 py-2 leading-tight text-primary outline outline-1 outline-offset-2 outline-primary"
    >
      <span className="text-[11px] font-bold uppercase tracking-[.22em]">
        Vu · conclu
      </span>
      <span className="text-[19px] font-bold">{medecin}</span>
      {quand && (
        <span className="text-[11px] font-semibold tabular-nums tracking-[.04em]">
          {quand}
        </span>
      )}
    </div>
  );
}
