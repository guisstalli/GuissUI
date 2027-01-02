'use client';

import { useId } from 'react';

import { Button } from '@/components/ui/button/button';
import { ConfirmationDialog } from '@/components/ui/dialog/confirmation-dialog/confirmation-dialog';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Skeleton } from '@/components/ui/skeleton';

import { useFusionnerSites, useSitesDoublons } from '../api/sites';

import { EchecChargement } from './echec-chargement';

/** Deux écritures d'un même lieu. Rien n'est réuni d'office. */
export function SitesDoubles() {
  const id = useId();
  const groupes = useSitesDoublons();
  const fusionner = useFusionnerSites();

  return (
    <section
      aria-labelledby={id}
      className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm"
    >
      <div>
        <h2 id={id} className="text-sm font-semibold">
          Sites écrits deux fois
        </h2>
        <p className="text-xs text-muted-foreground">
          Réunir deux sites reste un geste humain
        </p>
      </div>
      {groupes.isPending ? (
        <Skeleton className="h-16" />
      ) : !groupes.data ? (
        <EchecChargement
          quoi="Les sites n'ont pas pu être comparés."
          onReessayer={groupes.refetch}
        />
      ) : groupes.data.length === 0 ? (
        <EtatVide>Aucun site écrit deux fois.</EtatVide>
      ) : (
        <ul className="divide-y divide-border">
          {groupes.data.map(({ cle, sites }) => (
            <li key={cle} className="space-y-2 py-3 text-sm">
              <p className="font-medium">
                {sites.map(({ libelle }) => libelle).join(' et ')}
              </p>
              <div className="flex flex-wrap gap-2">
                {sites.map((site) => (
                  <ConfirmationDialog
                    key={site.id}
                    title={`Réunir sous « ${site.libelle} » ?`}
                    body="Les examens et les patients des autres écritures passent sous ce nom. Les autres sites sont désactivés, pas supprimés."
                    isDone={fusionner.isSuccess}
                    triggerButton={
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={fusionner.isPending}
                      >
                        Réunir sous « {site.libelle} »
                      </Button>
                    }
                    confirmButton={
                      <Button
                        disabled={fusionner.isPending}
                        onClick={() =>
                          fusionner.mutate({
                            garde: site.id,
                            doublons: sites
                              .filter((autre) => autre.id !== site.id)
                              .map((autre) => autre.id),
                          })
                        }
                      >
                        Réunir
                      </Button>
                    }
                  />
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
