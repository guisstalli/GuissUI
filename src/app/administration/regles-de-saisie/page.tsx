'use client';

import { AppShell as Shell } from '@/app/_shell';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button/button';
import { EtatFerme, estFerme } from '@/components/ui/etat-ferme/etat-ferme';
import { Skeleton } from '@/components/ui/skeleton';
import { useReglesSaisie } from '@/features/regles-saisie/api/get-regles';
import { RegistreRegles } from '@/features/regles-saisie/components/registre-regles';

/** Registre des règles qui imposent ou refusent une saisie, et leur source. */
export default function ReglesDeSaisiePage() {
  const registre = useReglesSaisie();

  return (
    <Shell title="Règles de saisie">
      {registre.isPending ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : estFerme(registre.error) ? (
        <EtatFerme />
      ) : registre.data ? (
        <RegistreRegles regles={registre.data.regles} />
      ) : (
        <Bandeau
          ton="anormal"
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => void registre.refetch()}
            >
              Réessayer
            </Button>
          }
        >
          Les règles n&apos;ont pas pu être chargées.
        </Bandeau>
      )}
    </Shell>
  );
}
