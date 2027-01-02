'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { LienExplorer } from '@/components/ui/lien-explorer/lien-explorer';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs/tabs';
import { paths } from '@/config/paths';
import { useClassesAge } from '@/features/analytics/api/get-classes-age';
import { BarreFiltres } from '@/features/analytics/components/barre-filtres';
import { AcuiteRefraction } from '@/features/analytics/components/onglets/acuite-refraction';
import { Conducteurs } from '@/features/analytics/components/onglets/conducteurs';
import { Diagnostics } from '@/features/analytics/components/onglets/diagnostics';
import { Enfants } from '@/features/analytics/components/onglets/enfants';
import { Glaucome } from '@/features/analytics/components/onglets/glaucome';
import type { PropsOnglet } from '@/features/analytics/components/onglets/props';
import { Sites } from '@/features/analytics/components/onglets/sites';
import { VueEnsemble } from '@/features/analytics/components/onglets/vue-ensemble';
import {
  ecrireFiltres,
  lireFiltres,
} from '@/features/analytics/utils/filtres-page';
import { useClinicSettings } from '@/features/clinic/api/get-clinic-settings';
import { useActiveSites } from '@/features/sites/api/get-active-sites';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';
import { aujourdhui, dateLongue } from '@/utils/dates-fr';

const ONGLETS = [
  { cle: 'ensemble', libelle: "Vue d'ensemble" },
  { cle: 'acuite', libelle: 'Acuité et réfraction' },
  { cle: 'glaucome', libelle: 'Glaucome' },
  { cle: 'enfants', libelle: 'Enfants' },
  { cle: 'diagnostics', libelle: 'Diagnostics et antécédents' },
  { cle: 'conducteurs', libelle: 'Conducteurs' },
  { cle: 'sites', libelle: 'Sites' },
] as const;

/** Réglage illisible : on masque comme l'API le fait par défaut. */
const PLANCHER_PAR_DEFAUT = 10;

const TYPE_D_EXAMEN = {
  adultes: 'adulte',
  enfants: 'enfant',
  conducteurs: 'conducteur',
} as const;

/** Onglet et filtres vivent dans l'adresse : une vue se partage telle quelle. */
function Analytiques() {
  const router = useRouter();
  const pathname = usePathname();
  const adresse = useSearchParams();
  const fin = aujourdhui();

  const filtres = lireFiltres(new URLSearchParams(adresse));
  const onglet =
    ONGLETS.find(({ cle }) => cle === adresse.get('onglet'))?.cle ?? 'ensemble';

  const { data: sites } = useActiveSites();
  const { data: classesAge } = useClassesAge();
  const reglages = useClinicSettings();
  const { data: capacites } = useMyCapabilities();

  const naviguer = (suivante: URLSearchParams) => {
    const texte = suivante.toString();
    router.replace(texte ? `${pathname}?${texte}` : pathname, {
      scroll: false,
    });
  };
  const ouvrir = (cle: string) => {
    const suivante = new URLSearchParams(adresse);
    if (cle === 'ensemble') suivante.delete('onglet');
    else suivante.set('onglet', cle);
    naviguer(suivante);
  };

  const type =
    onglet === 'conducteurs'
      ? 'conducteur'
      : onglet === 'enfants'
        ? 'enfant'
        : filtres.public in TYPE_D_EXAMEN
          ? TYPE_D_EXAMEN[filtres.public as keyof typeof TYPE_D_EXAMEN]
          : undefined;
  const props: PropsOnglet = {
    filtres,
    fin,
    plancher: reglages.data?.min_display_n ?? PLANCHER_PAR_DEFAUT,
    lienExamens: hasCapability(capacites, CAPABILITY.EXAMS_READ) && (
      <LienExplorer href={paths.exams.list.getHref(type)}>
        Voir les examens
      </LienExplorer>
    ),
    lienPatients: hasCapability(capacites, CAPABILITY.PATIENTS_READ) && (
      <LienExplorer href={paths.patients.list.getHref(type)}>
        Voir les patients
      </LienExplorer>
    ),
  };

  return (
    <div className="space-y-5">
      <BarreFiltres
        filtres={filtres}
        sites={(sites ?? []).flatMap(({ id, libelle }) =>
          id ? [{ id, libelle }] : [],
        )}
        classesAge={classesAge ?? []}
        onChange={(changement) =>
          naviguer(ecrireFiltres(new URLSearchParams(adresse), changement))
        }
      />
      <Tabs value={onglet} onValueChange={ouvrir} className="gap-5">
        <TabsList aria-label="Thèmes des analytiques">
          {ONGLETS.map(({ cle, libelle }) => (
            <TabsTrigger key={cle} value={cle}>
              {libelle}
            </TabsTrigger>
          ))}
        </TabsList>
        {reglages.isPending ? (
          // Attendre le réglage : un petit nombre ne doit pas paraître puis se masquer.
          <Skeleton className="h-72 rounded-xl" />
        ) : (
          <>
            <TabsContent value="ensemble">
              <VueEnsemble {...props} onGlaucome={() => ouvrir('glaucome')} />
            </TabsContent>
            <TabsContent value="acuite">
              <AcuiteRefraction {...props} />
            </TabsContent>
            <TabsContent value="glaucome">
              <Glaucome {...props} />
            </TabsContent>
            <TabsContent value="enfants">
              <Enfants {...props} />
            </TabsContent>
            <TabsContent value="diagnostics">
              <Diagnostics {...props} />
            </TabsContent>
            <TabsContent value="conducteurs">
              <Conducteurs {...props} />
            </TabsContent>
            <TabsContent value="sites">
              <Sites {...props} />
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <PageGardee
      titre="Analytiques"
      droit="analytics.read"
      permission="analytics:view"
    >
      <Shell
        title="Analytiques"
        info={`Données au ${dateLongue(aujourdhui(), { annee: true })}`}
      >
        <Suspense>
          <Analytiques />
        </Suspense>
      </Shell>
    </PageGardee>
  );
}
