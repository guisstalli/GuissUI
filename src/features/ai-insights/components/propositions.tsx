'use client';

import { Lightbulb } from 'lucide-react';
import { useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Skeleton } from '@/components/ui/skeleton';

import { useProposals } from '../api/get-proposals';

import { CarteProposition } from './carte-proposition';

const TUILES = [
  { etat: 'pending', libelle: 'En attente' },
  { etat: 'applied', libelle: 'Appliquées' },
  { etat: 'rejected', libelle: 'Rejetées' },
  { etat: 'quarantined', libelle: 'Mises de côté' },
] as const;

/** Leçons proposées par l'assistant : quatre états, une carte par leçon. */
export function Propositions() {
  const { data, isPending, isError, isFetching, refetch } = useProposals();
  const [filtre, setFiltre] = useState<string>('pending');

  if (data === null) {
    return (
      <EtatVide icone={Lightbulb}>
        Les propositions de l&apos;assistant ne sont pas ouvertes sur cette
        installation.
      </EtatVide>
    );
  }

  const retenues = (data ?? []).filter(
    ({ status }) => !filtre || status === filtre,
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {TUILES.map(({ etat, libelle }) =>
          isPending ? (
            <Skeleton key={etat} className="h-24 rounded-xl" />
          ) : (
            <Chiffre
              key={etat}
              valeur={data?.filter(({ status }) => status === etat).length}
              libelle={libelle}
              actif={filtre === etat}
              onClick={() => setFiltre(etat)}
            />
          ),
        )}
      </div>

      <section
        aria-labelledby="titre-propositions"
        className="rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        <h2 id="titre-propositions" className="text-base font-semibold">
          Leçons proposées par l&apos;assistant
        </h2>
        <p className="mb-3 text-[13px] text-muted-foreground">
          Une proposition ne change rien tant que vous ne l&apos;appliquez pas
        </p>
        {isError && (
          <Bandeau
            ton="anormal"
            className="mb-3"
            action={
              <Button
                variant="outline"
                size="sm"
                disabled={isFetching}
                onClick={() => refetch()}
              >
                Réessayer
              </Button>
            }
          >
            {data
              ? "Les propositions n'ont pas pu être mises à jour."
              : "Impossible de charger les propositions. Ce n'est pas une liste vide."}
          </Bandeau>
        )}
        {isPending && <Skeleton className="h-48" />}
        <div className="flex flex-col gap-3">
          {retenues.map((proposition) => (
            <CarteProposition key={proposition.id} proposition={proposition} />
          ))}
        </div>
        {data && retenues.length === 0 && (
          <EtatVide
            icone={Lightbulb}
            action={
              filtre && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFiltre('')}
                >
                  Tout afficher
                </Button>
              )
            }
          >
            {filtre
              ? 'Aucune proposition dans cet état.'
              : "Aucune proposition pour l'instant."}
          </EtatVide>
        )}
      </section>
    </div>
  );
}
