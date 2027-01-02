'use client';

import { Loader2 } from 'lucide-react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { jourEnClair } from '@/utils/fiche-patient';

import { useAntecedent } from '../api/antecedent';
import { lireAntecedents } from '../utils/valeurs-antecedents';

import { ResumeAntecedents } from './resume-antecedents';

interface AntecedentsPatientProps {
  patientId: number;
  estConducteur: boolean;
}

/** Antécédents en lecture : ils se saisissent à la première étape d'un examen. */
export function AntecedentsPatient({
  patientId,
  estConducteur,
}: AntecedentsPatientProps) {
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
      <div className="px-4 py-3 sm:px-5">
        <h2 id="titre-antecedents" className="text-[15px] font-semibold">
          Antécédents
        </h2>
        {antecedent && (
          <p className="text-[13px] tabular-nums text-muted-foreground">
            Notés le {jourEnClair(antecedent.modified)}
          </p>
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
        ) : !antecedent ? (
          <p className="py-4 text-center text-[13px] text-muted-foreground">
            Notés à la première étape du premier examen.
          </p>
        ) : (
          <ResumeAntecedents
            valeurs={lireAntecedents(antecedent)}
            addictions={estConducteur || antecedent.addiction === true}
          />
        )}
      </div>
    </section>
  );
}
