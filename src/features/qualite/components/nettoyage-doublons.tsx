'use client';

import { useId, useState } from 'react';

import { Badge } from '@/components/ui/badge/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button/button';
import { ConfirmationDialog } from '@/components/ui/dialog/confirmation-dialog/confirmation-dialog';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { classeChamp } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { useDoublons } from '../api/get-doublons';
import { useAppliquerNettoyage, useSimulerNettoyage } from '../api/nettoyage';
import type { PlanNettoyage } from '../types/types';

import { EchecChargement } from './echec-chargement';

const enFrancais = (jour: string) => jour.split('-').reverse().join('/');
const accorder = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

/**
 * Nettoyer une journée, en deux temps : la simulation dit ce qui sera fusionné,
 * supprimé et mis en arbitrage ; rien ne s'écrit avant la confirmation.
 */
export function NettoyageDoublons() {
  const id = useId();
  const doublons = useDoublons();
  const [choisi, setChoisi] = useState<string | null>(null);
  const [plan, setPlan] = useState<PlanNettoyage | null>(null);
  const simuler = useSimulerNettoyage();
  const appliquer = useAppliquerNettoyage({ onSuccess: () => setPlan(null) });
  const enCours = simuler.isPending || appliquer.isPending;

  const jours = [...new Set(doublons.data?.map(({ jour }) => jour))]
    .sort()
    .reverse();
  const jour = choisi && jours.includes(choisi) ? choisi : jours[0];

  return (
    <section
      aria-labelledby={`${id}-titre`}
      className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm"
    >
      <div>
        <h2 id={`${id}-titre`} className="text-sm font-semibold">
          Doublons d&apos;examens
        </h2>
        <p className="text-xs text-muted-foreground">
          Plusieurs examens adultes d&apos;un patient le même jour
        </p>
      </div>
      {doublons.isPending ? (
        <Skeleton className="h-16" />
      ) : !doublons.data ? (
        <EchecChargement
          quoi="Les doublons n'ont pas pu être chargés."
          onReessayer={doublons.refetch}
        />
      ) : !jour ? (
        <EtatVide>Aucun doublon à nettoyer.</EtatVide>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-jour`} className="text-sm font-medium">
                Journée
              </label>
              <select
                id={`${id}-jour`}
                value={jour}
                disabled={enCours}
                className={cn(classeChamp, 'w-auto')}
                onChange={(event) => {
                  setChoisi(event.target.value);
                  setPlan(null);
                }}
              >
                {jours.map((valeur) => (
                  <option key={valeur} value={valeur}>
                    {enFrancais(valeur)}
                  </option>
                ))}
              </select>
            </div>
            <Button
              variant="outline"
              disabled={enCours}
              onClick={() =>
                simuler.mutate(
                  { jour, operation: 'doublons' },
                  { onSuccess: setPlan },
                )
              }
            >
              Simuler
            </Button>
          </div>
          {plan && (
            <div role="status" className="space-y-3 border-t pt-4 text-sm">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                <Badge variant="info">Simulation</Badge>
                {plan.supprimes === 0
                  ? 'Rien à nettoyer ce jour-là.'
                  : `${accorder(plan.supprimes, 'examen')} en trop, rien n'est encore écrit`}
              </p>
              {plan.alertes?.map((alerte) => (
                <Bandeau key={alerte}>{alerte}</Bandeau>
              ))}
              {plan.supprimes > 0 && (
                <>
                  <ul className="list-disc space-y-1 pl-5 text-text-secondary">
                    <li>
                      {accorder(plan.fusions ?? 0, 'champ')} à recopier sur
                      l&apos;examen gardé
                    </li>
                    <li>
                      {accorder(plan.conflits ?? 0, 'valeur')} à arbitrer : le
                      médecin tranche, jamais l&apos;outil
                    </li>
                    {!!plan.reprises_epargnees && (
                      <li>
                        {accorder(plan.reprises_epargnees, 'reprise')} déclarée
                        {plan.reprises_epargnees > 1 ? 's' : ''}, laissée
                        {plan.reprises_epargnees > 1 ? 's' : ''} en place
                      </li>
                    )}
                  </ul>
                  <ConfirmationDialog
                    title={`Appliquer le nettoyage du ${enFrancais(jour)} ?`}
                    body={`${accorder(plan.supprimes, 'examen')} ${plan.supprimes > 1 ? 'seront archivés puis supprimés' : 'sera archivé puis supprimé'}. Le passage restera restaurable.`}
                    isDone={appliquer.isSuccess}
                    triggerButton={
                      <Button disabled={enCours}>Appliquer</Button>
                    }
                    confirmButton={
                      <Button
                        disabled={enCours}
                        onClick={() =>
                          appliquer.mutate({ jour, operation: 'doublons' })
                        }
                      >
                        Confirmer l&apos;application
                      </Button>
                    }
                  />
                </>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
