'use client';

import dayjs from 'dayjs';
import { CheckCircle2, Pencil } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button/button';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';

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

interface AccidentsRecallProps {
  examId: number;
  lectureSeule?: boolean;
  /** Formulaire des accidents de la fiche, seule source de ces valeurs. */
  saisie?: (options: { onDone: (enregistre: boolean) => void }) => ReactNode;
  ouverte?: boolean;
  onOuvrir?: (ouverte: boolean) => void;
}

/**
 * Accidents de la fiche, relus à l'examen. Si rien n'a changé depuis la
 * dernière visite, un clic le consigne (horodaté). Sinon la fiche se corrige
 * sur place, ce qui vaut confirmation pour cet examen.
 */
export function AccidentsRecall({
  examId,
  lectureSeule = false,
  saisie,
  ouverte = false,
  onOuvrir,
}: AccidentsRecallProps) {
  const { data, isLoading, isError } = useAccidentsConfirmation(examId);
  const { mutate: confirmer, isPending } = useConfirmAccidents();

  if (isLoading) return null;

  return (
    <section
      className="space-y-3 border-t border-border pt-4"
      aria-labelledby="accidents-recall-title"
    >
      <LibelleSection id="accidents-recall-title">
        Accidents · fiche du conducteur
      </LibelleSection>

      {isError || !data ? (
        <p className="text-sm text-muted-foreground">
          Les accidents de la fiche ne sont pas disponibles pour cet examen.
        </p>
      ) : ouverte && saisie ? (
        saisie({
          onDone: (enregistre) => {
            onOuvrir?.(false);
            if (enregistre) confirmer(examId);
          },
        })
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
            <p className="flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Confirmés à cet examen
              {data.confirme_le &&
                ` le ${dayjs(data.confirme_le).format('DD/MM/YYYY à HH:mm')}`}
            </p>
          ) : (
            !lectureSeule && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mr-2"
                isLoading={isPending}
                onClick={() => confirmer(examId)}
              >
                Rien n&apos;a changé
              </Button>
            )
          )}
          {!lectureSeule && saisie && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOuvrir?.(true)}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Modifier les accidents
            </Button>
          )}
        </>
      )}
    </section>
  );
}
