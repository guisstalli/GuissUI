'use client';

import { Badge } from '@/components/ui/badge';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';
import { useRdvDuJour } from '@/features/appointments/api/get-rdv-du-jour';
import { LignesRdv } from '@/features/appointments/components/lignes-rdv';
import {
  presencePassee,
  resumerJournee,
} from '@/features/appointments/utils/journee';
import { useFactureStats } from '@/features/billing/api/get-facture-stats';
import { useDashboard } from '@/features/dashboard/api/get-dashboard';
import type { EvenementEnCours } from '@/features/dashboard/types/schemas';
import { useStaffEvents } from '@/features/events/api/get-staff-events';
import type { EventStaff } from '@/features/events/types/schemas';
import { usePatients } from '@/features/patients/api/get-patients';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';
import { aujourdhui, plusJours } from '@/utils/dates-fr';

import { BandeauEchec } from './bandeau-echec';
import { ChiffreCharge } from './chiffre-charge';
import { ExamensDeLaSemaine } from './examens-de-la-semaine';

const RDV_EN_ATTENTE = `${paths.rdv.staff.agenda.getHref()}?tab=liste&statut=en_attente`;

/** L'API ne compte dans `inscrits` que les personnes pas encore pointées. */
const totalInscrits = ({ inscrits, presents }: EvenementEnCours) =>
  inscrits + presents;

function horaires(detail: EventStaff | undefined, jour: string): string {
  if (!detail) return '';
  const heures = `${detail.heure_debut.slice(0, 5)} – ${detail.heure_fin.slice(0, 5)}`;
  return [
    detail.date_event === jour ? `aujourd'hui, ${heures}` : heures,
    detail.capacite_max !== null && `${detail.capacite_max} places`,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Accueil : les arrivées à pointer et les rendez-vous du jour. */
export function VueAccueil() {
  const { user } = useUser();
  const { data: capacites } = useMyCapabilities();
  // Panne des droits : le rôle garde la place, l'API décide.
  const voitFactures = capacites
    ? hasCapability(capacites, CAPABILITY.BILLING_VIEW)
    : hasPermission(user, 'billing:view');
  const litRendezVous = hasPermission(user, 'appointments:view');
  const voitEvenements = hasPermission(user, 'events:view');

  const jour = aujourdhui();
  const dashboard = useDashboard();
  const rdv = useRdvDuJour({ enabled: litRendezVous });
  const evenementsDetailles = useStaffEvents(
    { statut: 'en_cours', limit: 50 },
    { enabled: voitEvenements },
  );
  const factures = useFactureStats({ enabled: voitFactures });
  const facturesDuJour = useFactureStats({
    params: { date_start: jour, date_end: jour },
    enabled: voitFactures,
  });
  const nouveaux = usePatients({
    params: { created_after: plusJours(jour, -6), limit: 1 },
  });

  const evenements = voitEvenements
    ? (dashboard.data?.evenements?.en_cours ?? [])
    : [];
  const detailDe = (id: number) =>
    evenementsDetailles.data?.results.find((e) => e.id === id);
  const journee = rdv.data && resumerJournee(rdv.data);
  const enAttente = dashboard.data?.rendez_vous?.pending_count ?? 0;

  return (
    <div className="flex flex-col gap-7">
      <BandeauEchec
        requetes={[dashboard, rdv, factures, facturesDuJour, nouveaux]}
      />

      <div className="grid items-start gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          {evenements.map((evenement) => (
            <Chiffre
              key={evenement.id}
              valeur={evenement.inscrits}
              unite={`sur ${totalInscrits(evenement)} inscrits`}
              libelle={`arrivées à pointer · ${evenement.titre}, ${evenement.lieu}`}
              ton={evenement.inscrits > 0 ? 'surveiller' : 'neutre'}
              href={paths.events.staff.inscriptions.getHref(evenement.id)}
            />
          ))}

          {litRendezVous && (
            <section aria-labelledby="rdv-du-jour">
              <h2 id="rdv-du-jour" className="mb-1.5 text-lg font-semibold">
                Rendez-vous du jour
                {journee && (
                  <span className="text-sm font-medium tabular-nums text-muted-foreground">
                    {' '}
                    ·{' '}
                    {[journee.maintenus.length, presencePassee(journee)]
                      .filter((morceau) => morceau !== '')
                      .join(' · ')}
                  </span>
                )}
              </h2>
              {rdv.isPending ? (
                <Skeleton className="h-48" />
              ) : !journee ? (
                <p className="text-[13px] text-danger">
                  Rendez-vous indisponibles. Ce n&apos;est pas une journée vide.
                </p>
              ) : journee.maintenus.length === 0 ? (
                <EtatVide>Aucun rendez-vous aujourd&apos;hui.</EtatVide>
              ) : (
                <LignesRdv
                  libelle="Rendez-vous du jour"
                  rendezVous={journee.maintenus}
                />
              )}
            </section>
          )}
        </div>

        <aside aria-label="Aussi à faire" className="flex flex-col gap-4">
          {evenements.map((evenement) => (
            <section
              key={evenement.id}
              aria-labelledby={`evenement-${evenement.id}`}
              className="flex flex-col gap-4"
            >
              <div>
                <h2
                  id={`evenement-${evenement.id}`}
                  className="text-lg font-semibold"
                >
                  {evenement.titre} — {evenement.lieu}
                </h2>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="succes">En cours</Badge>
                  {horaires(detailDe(evenement.id), jour)}
                </p>
              </div>
              <Chiffre
                valeur={totalInscrits(evenement)}
                libelle="inscrits"
                href={paths.events.staff.inscriptions.getHref(evenement.id)}
              />
              <Chiffre
                valeur={evenement.presents}
                unite={`sur ${totalInscrits(evenement)}`}
                libelle="présents"
                href={paths.events.staff.inscriptions.getHref(evenement.id)}
              />
            </section>
          ))}
          {litRendezVous && (
            <ChiffreCharge
              requete={dashboard}
              valeur={enAttente}
              libelle="rendez-vous en attente de confirmation"
              ton={enAttente > 0 ? 'surveiller' : 'neutre'}
              href={RDV_EN_ATTENTE}
            />
          )}
        </aside>
      </div>

      <div
        role="group"
        aria-label="Chiffres du jour"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {litRendezVous && (
          <ChiffreCharge
            requete={rdv}
            valeur={journee?.maintenus.length}
            libelle="Rendez-vous aujourd'hui"
            sousTexte={
              journee &&
              [
                presencePassee(journee),
                journee.enAttente > 0 && `${journee.enAttente} en attente`,
              ]
                .filter(Boolean)
                .join(' · ')
            }
            href={paths.rdv.staff.agenda.getHref()}
          />
        )}
        <ChiffreCharge
          requete={dashboard}
          valeur={dashboard.data?.examens.today.total}
          libelle="Examens aujourd'hui"
          sousTexte={
            dashboard.data &&
            `${dashboard.data.examens.today.adult} adultes · ${dashboard.data.examens.today.child} enfants`
          }
          href={paths.exams.list.getHref()}
        />
        {voitFactures && (
          <ChiffreCharge
            requete={factures}
            valeur={factures.data?.emise}
            unite={(factures.data?.emise ?? 0) > 1 ? 'factures' : 'facture'}
            libelle="À payer"
            sousTexte={
              factures.data &&
              [
                `${Number(factures.data.solde_du).toLocaleString('fr-FR')} F CFA`,
                facturesDuJour.data &&
                  facturesDuJour.data.emise > 0 &&
                  `dont ${facturesDuJour.data.emise} ${
                    facturesDuJour.data.emise > 1 ? 'émises' : 'émise'
                  } aujourd'hui`,
              ]
                .filter(Boolean)
                .join(' · ')
            }
            href={paths.billing.list.getHref()}
          />
        )}
        <ChiffreCharge
          requete={nouveaux}
          valeur={nouveaux.data?.count}
          libelle="Nouveaux patients"
          sousTexte="fiches créées · 7 derniers jours, tous sites"
          href={paths.patients.list.getHref()}
        />
      </div>

      <ExamensDeLaSemaine />
    </div>
  );
}
