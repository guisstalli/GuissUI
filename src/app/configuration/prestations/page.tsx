'use client';

import { Package, Plus } from 'lucide-react';
import { useState } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Skeleton } from '@/components/ui/skeleton';
import { usePrestations } from '@/features/billing/api/get-prestations';
import { PrestationDialog } from '@/features/billing/components/prestation-dialog';
import { PrestationsTable } from '@/features/billing/components/prestations-table';
import type { Prestation } from '@/features/billing/types/schemas';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

export default function PrestationsPage() {
  return (
    <PageGardee
      titre="Prestations"
      capability={CAPABILITY.BILLING_VIEW}
      droit="billing.view"
    >
      <Prestations />
    </PageGardee>
  );
}

function Prestations() {
  const gere = useHasCapability(CAPABILITY.BILLING_MANAGE);
  const { data, isPending, isError, refetch } = usePrestations();
  const [fenetre, setFenetre] = useState<'ajout' | Prestation | null>(null);

  return (
    <Shell title="Prestations">
      <section
        aria-labelledby="titre-prestations"
        className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <h2 id="titre-prestations" className="text-[15px] font-semibold">
              Prestations et prix
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Les prix proposés sur chaque facture
              {!gere && ". Consultation seule : l'accueil les modifie."}
            </p>
          </div>
          {gere && (
            <Button
              icon={<Plus aria-hidden="true" />}
              // Le contrôle des doublons a besoin du catalogue.
              disabled={!data}
              onClick={() => setFenetre('ajout')}
            >
              Ajouter une prestation
            </Button>
          )}
        </div>

        {isPending ? (
          <div role="status" className="space-y-2 p-4">
            <span className="sr-only">Chargement des prestations</span>
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-11" />
            ))}
          </div>
        ) : isError ? (
          <Bandeau
            ton="anormal"
            className="m-4"
            action={
              <Button variant="outline" onClick={() => void refetch()}>
                Réessayer
              </Button>
            }
          >
            Les prestations n&apos;ont pas pu être chargées.
          </Bandeau>
        ) : data.length === 0 ? (
          <EtatVide icone={Package}>
            Aucune prestation.{gere && ' Ajoutez la première.'}
          </EtatVide>
        ) : (
          <PrestationsTable
            prestations={data}
            gere={gere}
            onModifier={setFenetre}
          />
        )}
      </section>

      {fenetre && (
        <PrestationDialog
          prestation={fenetre === 'ajout' ? undefined : fenetre}
          catalogue={data ?? []}
          onFermer={() => setFenetre(null)}
        />
      )}
    </Shell>
  );
}
