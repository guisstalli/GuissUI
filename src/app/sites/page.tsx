'use client';

import { MapPin, Plus, Search } from 'lucide-react';
import { useState } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useSites } from '@/features/sites/api/get-sites';
import { SiteFormModal } from '@/features/sites/components/site-form-modal';
import { SitesTable } from '@/features/sites/components/sites-table';
import type { Site } from '@/features/sites/types';
import { CAPABILITY } from '@/lib/capabilities';
import { sansAccent } from '@/utils/texte';

/**
 * Qui voit cet écran peut aussi y écrire : l'API ouvre les sites au personnel
 * et à l'administration, les mêmes rôles que `config.view`.
 */
export default function SitesPage() {
  return (
    <PageGardee
      titre="Sites"
      capability={CAPABILITY.CONFIG_VIEW}
      droit="config.view"
    >
      <Sites />
    </PageGardee>
  );
}

function compter(sites: readonly Site[]): string {
  const actifs = sites.filter(({ is_active }) => is_active).length;
  const inactifs = sites.length - actifs;
  return [
    `${actifs} site${actifs > 1 ? 's' : ''} actif${actifs > 1 ? 's' : ''}`,
    inactifs > 0 && `${inactifs} inactif${inactifs > 1 ? 's' : ''}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

function Sites() {
  const [recherche, setRecherche] = useState('');
  const [fenetre, setFenetre] = useState<'ajout' | Site | null>(null);
  const { data, isPending, isError, refetch } = useSites({
    params: { limit: 200 },
  });

  const cherche = sansAccent(recherche.trim());
  const trouves = (data?.results ?? []).filter(({ libelle, code }) =>
    sansAccent(`${libelle} ${code}`).includes(cherche),
  );

  return (
    <Shell title="Sites">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Chercher un site"
              placeholder="Nom ou code du site"
              className="pl-8"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
            />
          </div>
          <Button
            icon={<Plus aria-hidden="true" />}
            onClick={() => setFenetre('ajout')}
          >
            Ajouter un site
          </Button>
        </div>

        <section
          aria-labelledby="titre-sites"
          className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
        >
          <div className="border-b border-border px-4 py-3">
            <h2 id="titre-sites" className="text-[15px] font-semibold">
              Sites de dépistage
            </h2>
            {data && (
              <p className="text-[13px] text-muted-foreground">
                {compter(data.results)}
              </p>
            )}
          </div>

          {isPending ? (
            <div role="status" className="space-y-2 p-4">
              <span className="sr-only">Chargement des sites</span>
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
              Les sites n&apos;ont pas pu être chargés.
            </Bandeau>
          ) : trouves.length === 0 ? (
            <EtatVide
              icone={MapPin}
              action={
                cherche && (
                  <Button variant="outline" onClick={() => setRecherche('')}>
                    Tout afficher
                  </Button>
                )
              }
            >
              {cherche
                ? 'Aucun site ne correspond.'
                : 'Aucun site pour l’instant.'}
            </EtatVide>
          ) : (
            <SitesTable sites={trouves} onModifier={setFenetre} />
          )}
        </section>
      </div>

      {fenetre && (
        <SiteFormModal
          open
          siteId={fenetre === 'ajout' ? undefined : fenetre.id}
          onOpenChange={(ouvert) => !ouvert && setFenetre(null)}
        />
      )}
    </Shell>
  );
}
