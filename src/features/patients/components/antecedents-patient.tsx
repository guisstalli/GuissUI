'use client';

import { Loader2, Pencil } from 'lucide-react';
import { useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can/can';
import { jourEnClair } from '@/utils/fiche-patient';

import { useAntecedent } from '../api/antecedent';
import { FAMILIAL_LABELS, TYPE_ADDICTION_LABELS } from '../types/schemas';
import type { Antecedent } from '../types/types';

import { MedicalHistoryForm } from './medical-history-form';

const NON_RENSEIGNE = 'Non renseigné';

interface Resume {
  question: string;
  reponse: string;
}

/**
 * Les antécédents en quatre tuiles. « Non » n'est écrit que si la personne a
 * répondu n'avoir aucun antécédent : une case non cochée ne dit rien (C25).
 */
export function resumerAntecedents(a: Antecedent): Resume[] {
  const sansReponse = a.has_antecedents === false ? 'Non' : NON_RENSEIGNE;
  const liste = (valeurs: (string | null | undefined)[]) =>
    valeurs.filter(Boolean).join(', ');
  const oui = (present: boolean | undefined, details: string) =>
    details || (present ? 'Oui' : sansReponse);

  const familiaux = liste(
    (a.familial ?? []).map((code) =>
      code === 'OTHER'
        ? a.autre_familial_detail || FAMILIAL_LABELS.OTHER
        : (FAMILIAL_LABELS[code] ?? code),
    ),
  );
  const ecrans =
    a.uses_screen === true
      ? a.screen_time_hours_per_day !== null &&
        a.screen_time_hours_per_day !== undefined
        ? `Écrans : ${a.screen_time_hours_per_day} h par jour`
        : 'Écrans : oui'
      : a.uses_screen === false
        ? 'Écrans : non'
        : '';
  const addictions = (a.type_addiction ?? []).map((code) =>
    code === 'AUTRES'
      ? a.autre_addiction_detail || TYPE_ADDICTION_LABELS.AUTRES
      : code === 'TABAGISME' && a.tabagisme_detail
        ? `${TYPE_ADDICTION_LABELS.TABAGISME} (${a.tabagisme_detail})`
        : TYPE_ADDICTION_LABELS[code],
  );

  return [
    {
      question: 'Médico-chirurgicaux',
      reponse: oui(
        a.has_antecedents_medico_chirurgicaux,
        liste(a.antecedents_medico_chirurgicaux ?? []),
      ),
    },
    {
      question: 'Ophtalmologiques',
      reponse: oui(
        a.has_pathologie_ophtalmologique,
        liste(a.pathologie_ophtalmologique ?? []),
      ),
    },
    { question: 'Familiaux', reponse: familiaux || sansReponse },
    {
      question: 'Mode de vie',
      reponse: liste([ecrans, ...addictions]) || NON_RENSEIGNE,
    },
  ];
}

interface AntecedentsPatientProps {
  patientId: number;
  estConducteur: boolean;
}

export function AntecedentsPatient({
  patientId,
  estConducteur,
}: AntecedentsPatientProps) {
  const [modifie, setModifie] = useState(false);
  const {
    data: antecedent,
    isLoading,
    isError,
    refetch,
  } = useAntecedent({ patientId });

  return (
    <section
      aria-labelledby="titre-antecedents"
      className="rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
        <div>
          <h2 id="titre-antecedents" className="text-[15px] font-semibold">
            Antécédents
          </h2>
          {antecedent && (
            <p className="text-[13px] tabular-nums text-muted-foreground">
              Notés le {jourEnClair(antecedent.modified)}
            </p>
          )}
        </div>
        {!isLoading && !isError && (
          <Can permission="patients:edit">
            <Button variant="outline" onClick={() => setModifie(!modifie)}>
              {!modifie && <Pencil aria-hidden="true" />}
              {modifie ? 'Fermer' : 'Modifier'}
              <span className="sr-only"> les antécédents</span>
            </Button>
          </Can>
        )}
      </div>
      <div className="px-4 pb-4 sm:px-5">
        {isLoading ? (
          <div role="status" className="flex h-20 items-center justify-center">
            <Loader2
              className="size-5 animate-spin text-muted-foreground"
              aria-hidden="true"
            />
            <span className="sr-only">Chargement des antécédents</span>
          </div>
        ) : isError && antecedent === undefined ? (
          <Bandeau
            ton="anormal"
            action={
              <Button variant="outline" onClick={() => void refetch()}>
                Réessayer
              </Button>
            }
          >
            Impossible de charger les antécédents. Cela ne signifie pas
            qu&apos;il n&apos;y en a pas.
          </Bandeau>
        ) : modifie ? (
          <MedicalHistoryForm patientId={patientId} hasDriver={estConducteur} />
        ) : !antecedent ? (
          <p className="py-4 text-center text-[13px] text-muted-foreground">
            Notés à la première étape du premier examen.
          </p>
        ) : (
          <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {resumerAntecedents(antecedent).map(({ question, reponse }) => (
              <div
                key={question}
                className="rounded-[10px] bg-surface-muted px-3 py-2.5"
              >
                <dt className="text-xs text-muted-foreground">{question}</dt>
                <dd className="mt-0.5 break-words text-sm font-medium">
                  {reponse}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
