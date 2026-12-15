'use client';

import dayjs from 'dayjs';
import { CheckCircle2, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
  useAccidentsConfirmation,
  useConfirmAccidents,
} from '../api/adult/accidents-confirmation';

const DOMMAGE_CORPOREL: Record<string, string> = {
  'itt 1 semaine': '1 semaine',
  'itt 2 à 3 semaines': '2 à 3 semaines',
  'itt supérieur à 3 semaines': 'supérieur à 3 semaines',
};
const DOMMAGE_MATERIEL: Record<string, string> = {
  LEGER: 'léger',
  MODERE: 'modéré',
  IMPORTANT: 'important',
};

function etat(value: boolean | null | undefined, precision?: string | null) {
  if (value === true) return precision ? `Oui (${precision})` : 'Oui';
  if (value === false) return 'Non';
  return 'Non renseigné';
}

/**
 * Accidents de la fiche, relus à l'examen. Aucune saisie : si rien n'a changé
 * depuis la dernière visite, un clic le consigne (horodaté) ; sinon, on
 * corrige la fiche du conducteur, qui est l'unique source.
 */
export function AccidentsRecall({ examId }: { examId: number }) {
  const { data, isLoading, isError } = useAccidentsConfirmation(examId);
  const { mutate: confirmer, isPending } = useConfirmAccidents();

  if (isLoading) return null;

  return (
    <section className="space-y-3" aria-labelledby="accidents-recall-title">
      <div className="border-b border-border pb-2">
        <h3
          id="accidents-recall-title"
          className="text-sm font-semibold text-foreground"
        >
          Accidents
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Repris de la fiche du conducteur. Pour les modifier, ouvrez sa fiche.
        </p>
      </div>

      {isError || !data ? (
        <p className="text-sm text-muted-foreground">
          Les accidents de la fiche ne sont pas disponibles pour cet examen.
        </p>
      ) : (
        <>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Nombre d&apos;accidents</dt>
              <dd className="font-medium">
                {data.accidents.nombre_accidents ?? 'Non renseigné'}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Dernier accident</dt>
              <dd className="font-medium">
                {data.accidents.date_dernier_accident
                  ? dayjs(data.accidents.date_dernier_accident).format(
                      'DD/MM/YYYY',
                    )
                  : 'Non renseigné'}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Dommage corporel</dt>
              <dd className="font-medium">
                {etat(
                  data.accidents.corporel_dommage,
                  data.accidents.corporel_dommage_type
                    ? (DOMMAGE_CORPOREL[data.accidents.corporel_dommage_type] ??
                        data.accidents.corporel_dommage_type)
                    : null,
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Dommage matériel</dt>
              <dd className="font-medium">
                {etat(
                  data.accidents.materiel_dommage,
                  data.accidents.materiel_dommage_type
                    ? (DOMMAGE_MATERIEL[data.accidents.materiel_dommage_type] ??
                        data.accidents.materiel_dommage_type)
                    : null,
                )}
              </dd>
            </div>
          </dl>

          {data.confirme_a_cet_examen ? (
            <p className="flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Confirmés à cet examen
              {data.confirme_le &&
                ` le ${dayjs(data.confirme_le).format('DD/MM/YYYY à HH:mm')}`}
            </p>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => confirmer(examId)}
            >
              {isPending && <Loader2 className="mr-1.5 size-4 animate-spin" />}
              Rien n&apos;a changé
            </Button>
          )}
        </>
      )}
    </section>
  );
}
