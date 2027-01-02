'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback } from 'react';

import { AppShell as Shell } from '@/app/_shell';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { ListeARelire } from '@/features/a-relire/components/liste-a-relire';
import {
  motifDepuisParametre,
  type Motif,
} from '@/features/a-relire/types/schemas';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { CAPABILITY } from '@/lib/capabilities';

/**
 * Filtre et page vivent dans l'URL : une relecture se partage et se retrouve
 * au rechargement (`/a-relire?motif=drapeau_rouge`).
 */
function ARelireContenu() {
  const router = useRouter();
  const pathname = usePathname();
  const parametres = useSearchParams();

  const motif = motifDepuisParametre(parametres.get('motif'));
  const page = Math.max(1, Number(parametres.get('page')) || 1);

  const naviguer = useCallback(
    (suivant: { motif: Motif | null; page: number }) => {
      const requete = new URLSearchParams();
      if (suivant.motif) requete.set('motif', suivant.motif);
      if (suivant.page > 1) requete.set('page', String(suivant.page));
      const texte = requete.toString();
      router.replace(texte ? `${pathname}?${texte}` : pathname);
    },
    [router, pathname],
  );

  return (
    <ListeARelire
      motif={motif}
      page={page}
      onMotifChange={(m) => naviguer({ motif: m, page: 1 })}
      onPageChange={(p) => naviguer({ motif, page: p })}
    />
  );
}

export default function ARelirePage() {
  return (
    <Shell
      title="Examens à relire"
      fil={[
        {
          libelle: 'Tableau de bord',
          href: paths.dashboard.getHref(),
        },
      ]}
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
  );
}
