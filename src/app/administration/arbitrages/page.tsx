'use client';

import { useState } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatFerme, estFerme } from '@/components/ui/etat-ferme/etat-ferme';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Skeleton } from '@/components/ui/skeleton';
import { useArbitrages } from '@/features/qualite/api/get-arbitrages';
import { EchecChargement } from '@/features/qualite/components/echec-chargement';
import { LigneArbitrage } from '@/features/qualite/components/ligne-arbitrage';
import { CAPABILITY } from '@/lib/capabilities';

/**
 * Valeurs contradictoires laissées par un nettoyage. L'outil n'en choisit
 * aucune : seul un médecin tranche.
 */
function Arbitrages() {
  const [tranchees, setTranchees] = useState(false);
  const arbitrages = useArbitrages();

  if (arbitrages.isPending) return <Skeleton className="h-72 rounded-xl" />;
  if (estFerme(arbitrages.error)) return <EtatFerme />;
  if (!arbitrages.data) {
    return (
      <EchecChargement
        quoi="Les valeurs à arbitrer n'ont pas pu être chargées."
        onReessayer={arbitrages.refetch}
      />
    );
  }

  const reste = arbitrages.data.filter(({ statut }) => statut === 'en_attente');
  const faites = arbitrages.data.filter(
    ({ statut }) => statut !== 'en_attente',
  );
  const lignes = tranchees ? faites : reste;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Chiffre
          libelle="À trancher"
          valeur={reste.length}
          ton={reste.length > 0 ? 'surveiller' : 'neutre'}
          actif={!tranchees}
          onClick={() => setTranchees(false)}
        />
        <Chiffre
          libelle="Tranchées"
          valeur={faites.length}
          actif={tranchees}
          onClick={() => setTranchees(true)}
        />
      </div>
      <section
        aria-labelledby="arbitrages"
        className="rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        <h2 id="arbitrages" className="text-sm font-semibold">
          {tranchees ? 'Valeurs tranchées' : 'Valeurs à trancher'}
        </h2>
        <p className="text-xs text-muted-foreground">
          Deux examens du même patient, le même jour, portent deux valeurs
          différentes
        </p>
        {lignes.length === 0 ? (
          <EtatVide>
            {tranchees
              ? 'Aucune valeur tranchée pour le moment.'
              : 'Aucune valeur à trancher.'}
          </EtatVide>
        ) : (
          <>
            {!tranchees && (
              <p className="mt-2 text-[13px] text-text-secondary">
                Garder la valeur de l&apos;examen 2 modifie le dossier ; les
                deux autres choix n&apos;y changent rien. Une décision ne
                s&apos;annule pas.
              </p>
            )}
            <ul className="mt-2 divide-y divide-border">
              {lignes.map((arbitrage) => (
                <LigneArbitrage key={arbitrage.id} arbitrage={arbitrage} />
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

export default function ArbitragesPage() {
  return (
    <PageGardee
      titre="Valeurs à arbitrer"
      droit={CAPABILITY.QUALITY_ARBITRATE}
      capability={CAPABILITY.QUALITY_ARBITRATE}
    >
      <Shell title="Valeurs à arbitrer">
        <Arbitrages />
      </Shell>
    </PageGardee>
  );
}
