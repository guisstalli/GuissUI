'use client';

import { Plus, Receipt } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { useNotifications } from '@/components/ui/notifications';
import { PiedPages } from '@/components/ui/pied-pages/pied-pages';
import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';
import type { ResultatEnregistrement } from '@/features/billing/api/enregistrer-facture';
import { useFactures } from '@/features/billing/api/get-factures';
import {
  CartesFactures,
  type FiltreFactures,
} from '@/features/billing/components/cartes-factures';
import { EncaisserDialog } from '@/features/billing/components/encaisser-dialog';
import { FacturesTable } from '@/features/billing/components/factures-table';
import type { Facture } from '@/features/billing/types/schemas';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

import { NouvelleFacture } from './nouvelle-facture';

const PAR_PAGE = 20;

const TITRES: Record<FiltreFactures, string> = {
  toutes: 'Toutes les factures',
  emise: 'Factures à payer',
  payee: 'Factures payées',
};

export default function FacturationPage() {
  return (
    <PageGardee
      titre="Facturation"
      capability={CAPABILITY.BILLING_VIEW}
      droit="billing.view"
    >
      <Facturation />
    </PageGardee>
  );
}

function Facturation() {
  const router = useRouter();
  const gere = useHasCapability(CAPABILITY.BILLING_MANAGE);
  const { addNotification } = useNotifications();
  const [filtre, setFiltre] = useState<FiltreFactures>('toutes');
  const [page, setPage] = useState(1);
  const [nouvelle, setNouvelle] = useState(false);
  /** Facture créée, paiement non enregistré : on reprend là. */
  const [aReprendre, setAReprendre] = useState<Facture | null>(null);

  // `?rdv=<id>` ouvre la facture d'un rendez-vous. Seul l'identifiant est dans
  // l'adresse : le nom du patient vient de l'API.
  const demande = useSearchParams().get('rdv');
  const rdvId = demande && /^\d+$/.test(demande) ? Number(demande) : null;
  const ouverte = gere && (nouvelle || rdvId !== null);
  const fermer = () => {
    setNouvelle(false);
    if (rdvId !== null) {
      router.replace(paths.billing.list.getHref(), { scroll: false });
    }
  };

  const filtrer = (suivant: FiltreFactures) => {
    setFiltre(suivant);
    setPage(1);
  };

  const { data, isPending, isError, isPlaceholderData, refetch } = useFactures({
    params: {
      limit: PAR_PAGE,
      offset: (page - 1) * PAR_PAGE,
      statut: filtre === 'toutes' ? undefined : filtre,
    },
  });

  const terminer = (
    { facture, etape }: ResultatEnregistrement,
    message: string,
  ) => {
    fermer();
    filtrer('toutes');
    if (etape === 'brouillon' || etape === 'encaissee') {
      addNotification({ type: 'success', title: message });
    } else if (etape === 'a-verifier') {
      addNotification({
        type: 'warning',
        title: `Paiement à vérifier : ${facture.numero}`,
        message:
          'Pas de réponse : le paiement est peut-être enregistré. Regardez la facture dans la liste avant de recommencer.',
      });
    } else if (facture.statut === 'emise') {
      setAReprendre(facture);
    } else {
      addNotification({
        type: 'warning',
        title: `Non encaissée : ${facture.numero}`,
        message:
          'La facture est enregistrée, mais pas le paiement. Reprenez-la dans la liste.',
      });
    }
  };

  return (
    <Shell title="Facturation">
      <div className="space-y-4">
        <CartesFactures filtre={filtre} onFiltre={filtrer} />

        <section
          aria-labelledby="titre-factures"
          className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
        >
          <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5">
            <h2 id="titre-factures" className="text-[15px] font-semibold">
              {TITRES[filtre]}
            </h2>
            {gere ? (
              <Button
                icon={<Plus aria-hidden="true" />}
                onClick={() => setNouvelle(true)}
              >
                Nouvelle facture
              </Button>
            ) : (
              <Badge variant="neutre">Consultation</Badge>
            )}
          </div>

          {isPending ? (
            <div role="status" className="space-y-2 p-4">
              <span className="sr-only">Chargement des factures</span>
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
              Les factures n&apos;ont pas pu être chargées.
            </Bandeau>
          ) : data.results.length === 0 ? (
            <EtatVide
              icone={Receipt}
              action={
                filtre !== 'toutes' && (
                  <Button variant="outline" onClick={() => filtrer('toutes')}>
                    Tout afficher
                  </Button>
                )
              }
            >
              {filtre === 'toutes'
                ? 'Aucune facture pour l’instant.'
                : 'Aucune facture ne correspond.'}
            </EtatVide>
          ) : (
            <FacturesTable
              factures={data.results}
              gere={gere}
              onCompleter={(rdv) =>
                router.replace(paths.billing.list.getHref({ rdv }), {
                  scroll: false,
                })
              }
            />
          )}
          <PiedPages
            page={page}
            pages={Math.ceil((data?.count ?? 0) / PAR_PAGE)}
            enCours={isPlaceholderData}
            onPrecedent={() => setPage((p) => p - 1)}
            onSuivant={() => setPage((p) => p + 1)}
          />
        </section>
      </div>

      {ouverte && (
        <NouvelleFacture rdvId={rdvId} onFermer={fermer} onTermine={terminer} />
      )}
      {aReprendre && (
        <EncaisserDialog
          facture={aReprendre}
          avis="La facture est créée, mais le paiement n’est pas enregistré."
          onFermer={() => setAReprendre(null)}
        />
      )}
    </Shell>
  );
}
