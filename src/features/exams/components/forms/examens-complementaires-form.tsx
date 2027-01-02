'use client';

import { useFormContext, useWatch } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';

import { compterExamens } from '../../utils/examens-complementaires';

import { ExamensAdditionelsSection } from './examens-additionnels-section';
import { PerimetryForm } from './perimetry-form';

interface ExamensComplementairesFormProps {
  namePrefix: string;
  conducteur: boolean;
  lectureSeule: boolean;
}

/** Écran « Examens complémentaires » de l'adulte. */
export function ExamensComplementairesForm({
  namePrefix,
  conducteur,
  lectureSeule,
}: ExamensComplementairesFormProps) {
  const { control } = useFormContext();
  const nombre = compterExamens(useWatch({ control, name: namePrefix }) ?? {});
  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Examens complémentaires
          </h2>
          <p className="text-sm text-muted-foreground">
            Ouvrez seulement l’examen qui a été fait
          </p>
        </div>
        <Badge variant="neutre" className="tabular-nums">
          {nombre === 0
            ? 'Aucun renseigné'
            : `${nombre} renseigné${nombre > 1 ? 's' : ''}`}
        </Badge>
      </div>
      <div className="space-y-2.5">
        <PerimetryForm
          namePrefix={namePrefix}
          conducteur={conducteur}
          lectureSeule={lectureSeule}
        />
        <ExamensAdditionelsSection
          namePrefix={namePrefix}
          lectureSeule={lectureSeule}
        />
      </div>
    </section>
  );
}
