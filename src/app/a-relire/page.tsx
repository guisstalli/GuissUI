'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { useRelecturesSuggerees } from '@/features/a-relire/api/get-relectures-suggerees';
import { AOrienter } from '@/features/a-relire/components/a-orienter';
import { ListeARelire } from '@/features/a-relire/components/liste-a-relire';
import { RelecturesSuggerees } from '@/features/a-relire/components/relectures-suggerees';
import {
  listeRelectureSchema,
  motifDepuisParametre,
  type ListeRelecture,
  type Motif,
} from '@/features/a-relire/types/schemas';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { CAPABILITY } from '@/lib/capabilities';
import { dateLongue } from '@/utils/dates-fr';

const TITRE = 'Relectures suggérées et personnes à orienter';

type Vue = {
  liste: ListeRelecture | null;
  motif: Motif | null;
  page: number;
};

/**
 * Filtres et page vivent dans l'adresse : une relecture se partage et se
 * retrouve au rechargement (`/a-relire?motif=drapeau_rouge`).
 */
function ARelireContenu() {
  const router = useRouter();
  const pathname = usePathname();
  const parametres = useSearchParams();
  const examensARelire = useRef<HTMLDivElement>(null);

  const liste = listeRelectureSchema.safeParse(parametres.get('liste'));
  const vue: Vue = {
    liste: liste.success ? liste.data : null,
    motif: motifDepuisParametre(parametres.get('motif')),
    page: Math.max(1, Number(parametres.get('page')) || 1),
  };

  const naviguer = useCallback(
    (suivante: Vue) => {
      const requete = new URLSearchParams();
      if (suivante.liste) requete.set('liste', suivante.liste);
      if (suivante.motif) requete.set('motif', suivante.motif);
      if (suivante.page > 1) requete.set('page', String(suivante.page));
      const texte = requete.toString();
      router.replace(texte ? `${pathname}?${texte}` : pathname, {
        scroll: false,
      });
    },
    [router, pathname],
  );

  // Un lien avec un motif, ou vers « #examens », vise la troisième carte, hors
  // de l'écran à l'arrivée et pas encore affichée quand Next.js lit l'ancre. Une seule fois : changer de motif ne doit pas faire défiler.
  const motifInitial = useRef(vue.motif);
  useEffect(() => {
    if (motifInitial.current || window.location.hash === '#examens') {
      examensARelire.current?.scrollIntoView({ block: 'start' });
    }
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <RelecturesSuggerees
        liste={vue.liste}
        onListeChange={(l) => naviguer({ ...vue, liste: l })}
      />
      <AOrienter />
      <div id="examens" ref={examensARelire}>
        <ListeARelire
          motif={vue.motif}
          page={vue.page}
          onMotifChange={(m) => naviguer({ ...vue, motif: m, page: 1 })}
          onPageChange={(p) => naviguer({ ...vue, page: p })}
        />
      </div>
    </div>
  );
}

/** L'API ne date pas ces listes : l'heure est celle de leur réception. */
function DonneesAu() {
  const { dataUpdatedAt } = useRelecturesSuggerees({ enabled: false });
  if (!dataUpdatedAt) return null;
  const recu = new Date(dataUpdatedAt);
  const heure = recu.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return (
    <span className="hidden text-[13px] tabular-nums text-muted-foreground lg:inline">
      Données au {dateLongue(recu.toISOString().slice(0, 10), { annee: true })},{' '}
      {heure.replace(':', ' h ')}
    </span>
  );
}

export default function ARelirePage() {
  return (
    <PageGardee
      titre={TITRE}
      droit="analytics.read"
      permission="analytics:view"
    >
      <Shell
        title={TITRE}
        fil={[{ libelle: 'Tableau de bord', href: paths.dashboard.getHref() }]}
        headerActions={<DonneesAu />}
      >
        <CapabilityGate capability={CAPABILITY.PATIENTS_READ}>
          <Suspense
            fallback={
              <div className="flex justify-center py-16">
                <Spinner />
              </div>
            }
          >
            <ARelireContenu />
          </Suspense>
        </CapabilityGate>
      </Shell>
    </PageGardee>
  );
}
