'use client';

import { Scale } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button/button';
import { EtatFerme, estFerme } from '@/components/ui/etat-ferme/etat-ferme';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs/tabs';
import { paths } from '@/config/paths';
import { useClinicSettings } from '@/features/clinic/api/get-clinic-settings';
import { useQualite } from '@/features/qualite/api/get-qualite';
import { ACorriger } from '@/features/qualite/components/a-corriger';
import { EchecChargement } from '@/features/qualite/components/echec-chargement';
import { EnDirect } from '@/features/qualite/components/en-direct';
import { HistoriqueNettoyages } from '@/features/qualite/components/historique-nettoyages';
import { NettoyageDoublons } from '@/features/qualite/components/nettoyage-doublons';
import { RappelsConclusion } from '@/features/qualite/components/rappels-conclusion';
import {
  RapportQualite,
  trenteJours,
} from '@/features/qualite/components/rapport-qualite';
import { SignauxNuit } from '@/features/qualite/components/signaux-nuit';
import { SitesDoubles } from '@/features/qualite/components/sites-doubles';
import { ReglagesAutomatisations } from '@/features/reglages/components/reglages-automatisations';
import { DialogueSignaler } from '@/features/signalements/components/dialogue-signaler';
import { useActiveSites } from '@/features/sites/api/get-active-sites';
import { useUser } from '@/lib/auth';
import { hasPermission, isDataEntry } from '@/lib/authorization';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';

/** Réglage illisible : on masque comme l'API le fait par défaut. */
const PLANCHER_PAR_DEFAUT = 10;

function Qualite() {
  const router = useRouter();
  const pathname = usePathname();
  const adresse = useSearchParams();
  const { user } = useUser();
  // L'API rend à l'agent de saisie ses seuls examens, et lui refuse les
  // détecteurs, qui comparent les sites entre eux.
  const saisie = isDataEntry(user);
  const { data: capacites } = useMyCapabilities();
  const peut = (code: string) => hasCapability(capacites, code);
  const arbitre = peut(CAPABILITY.QUALITY_ARBITRATE);
  const nettoie = peut(CAPABILITY.QUALITY_CLEAN);
  // Qui arbitre corrige lui-même : « Signaler à… » sert aux autres.
  const signale = peut(CAPABILITY.QUALITY_SIGNAL) && !arbitre;
  const litReglages = peut(CAPABILITY.CONFIG_MANAGE);
  // `analytics.read` ne figure pas dans les capacités que rend le serveur.
  const litRappels = hasPermission(user, 'analytics:view');

  const qualite = useQualite(trenteJours());
  const { data: sites } = useActiveSites();
  const clinique = useClinicSettings();
  const plancher = clinique.data?.min_display_n ?? PLANCHER_PAR_DEFAUT;
  const [signalement, setSignalement] = useState<string | null>(null);

  if (qualite.isPending) return <Skeleton className="h-72 rounded-xl" />;
  if (estFerme(qualite.error)) return <EtatFerme />;

  const nomDuSite = (id: number | null) =>
    id === null
      ? 'Sans site'
      : (sites?.find((site) => site.id === id)?.libelle ?? `Site n° ${id}`);
  const aCorriger =
    qualite.data
      ?.filter(({ famille }) => famille === 'examens')
      .reduce((somme, { nombre }) => somme + nombre, 0) ?? 0;

  const onglets = [
    { cle: 'corriger', libelle: 'À corriger', compte: aCorriger },
    { cle: 'direct', libelle: 'En direct' },
    ...(saisie ? [] : [{ cle: 'signaux', libelle: 'Signaux de la nuit' }]),
    { cle: 'rapport', libelle: 'Rapport qualité' },
    { cle: 'nettoyage', libelle: 'Nettoyage' },
    ...(litReglages || litRappels
      ? [{ cle: 'automatisations', libelle: 'Automatisations' }]
      : []),
  ];
  const onglet =
    onglets.find(({ cle }) => cle === adresse.get('onglet'))?.cle ?? 'corriger';

  return (
    <div className="space-y-5">
      {saisie && (
        <Bandeau ton="info">
          <strong>Vos saisies seulement.</strong> Cette vue ne montre que les
          examens que vous avez saisis ; « Signaler à… » prévient le médecin ou
          un autre profil.
        </Bandeau>
      )}
      <Tabs
        value={onglet}
        onValueChange={(cle) =>
          router.replace(
            cle === 'corriger' ? pathname : `${pathname}?onglet=${cle}`,
            { scroll: false },
          )
        }
        className="gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList aria-label="Qualité des données">
            {onglets.map(({ cle, libelle, compte }) => (
              <TabsTrigger key={cle} value={cle}>
                {libelle}
                {!!compte && (
                  <span className="tabular-nums text-danger">{compte}</span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
          {arbitre && (
            <Button variant="outline" size="sm" asChild>
              <Link href={paths.administration.arbitrations.getHref()}>
                <Scale className="size-3.5" aria-hidden="true" />
                Valeurs à arbitrer
              </Link>
            </Button>
          )}
          {signale && (
            <Button variant="outline" size="sm" asChild>
              <Link href={paths.signalements.getHref()}>Mes signalements</Link>
            </Button>
          )}
        </div>
        <TabsContent value="corriger">
          {qualite.data ? (
            <ACorriger
              regles={qualite.data}
              onSignaler={signale ? setSignalement : undefined}
            />
          ) : (
            <EchecChargement
              quoi="Les anomalies n'ont pas pu être chargées."
              onReessayer={qualite.refetch}
            />
          )}
        </TabsContent>
        <TabsContent value="direct">
          <EnDirect nomDuSite={nomDuSite} />
        </TabsContent>
        {!saisie && (
          <TabsContent value="signaux">
            <SignauxNuit
              nomDuSite={nomDuSite}
              plancher={plancher}
              fenetre={clinique.data?.rupture_window_exams}
            />
          </TabsContent>
        )}
        <TabsContent value="rapport">
          <RapportQualite plancher={plancher} />
        </TabsContent>
        <TabsContent value="nettoyage" className="space-y-5">
          {nettoie && (
            <div className="grid items-start gap-5 lg:grid-cols-2">
              <NettoyageDoublons />
              <SitesDoubles />
            </div>
          )}
          <section aria-labelledby="historique" className="space-y-3">
            <h2 id="historique" className="text-sm font-semibold">
              Historique
            </h2>
            <HistoriqueNettoyages peutRestaurer={nettoie} />
          </section>
        </TabsContent>
        {(litReglages || litRappels) && (
          <TabsContent value="automatisations" className="space-y-5">
            {litReglages && (
              <ReglagesAutomatisations cliniqueModifiable={arbitre} />
            )}
            {litRappels && <RappelsConclusion plancher={plancher} />}
          </TabsContent>
        )}
      </Tabs>
      {signale && (
        <DialogueSignaler
          open={signalement !== null}
          onOpenChange={(ouvert) => !ouvert && setSignalement(null)}
          constats={qualite.data}
          constatInitial={signalement ?? ''}
        />
      )}
    </div>
  );
}

export default function QualiteDonneesPage() {
  return (
    <PageGardee
      titre="Qualité des données"
      droit="access.dossier"
      permission="quality:view"
    >
      <Shell title="Qualité des données">
        <Suspense>
          <Qualite />
        </Suspense>
      </Shell>
    </PageGardee>
  );
}
