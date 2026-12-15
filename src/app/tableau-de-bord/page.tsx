'use client';

import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import { AlertCircle } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';

import { AppShell as Shell } from '@/app/_shell';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { useDashboard } from '@/features/dashboard/api/get-dashboard';
import { ActiveEvents } from '@/features/dashboard/components/active-events';
import {
  DismissibleAlert,
  alertSignature,
} from '@/features/dashboard/components/dismissible-alert';
import { UpcomingAppointments } from '@/features/dashboard/components/upcoming-appointments';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';

// recharts chargé en lazy : hors du bundle initial du dashboard.
const ExamsChart = dynamic(
  () =>
    import('@/features/dashboard/components/exams-chart').then(
      (m) => m.ExamsChart,
    ),
  {
    ssr: false,
    loading: () => <div className="h-72 w-full animate-pulse bg-muted" />,
  },
);

dayjs.locale('fr');

const RDV_STATUT_LABELS: Record<string, string> = {
  en_attente: 'en attente',
  confirme: 'confirmés',
  present: 'présents',
  absent: 'absents',
  annule: 'annulés',
};

function DashboardSkeleton() {
  return (
    <div className="flex h-48 items-center justify-center">
      <Spinner size="lg" />
    </div>
  );
}

export default function DashboardPage() {
  const { data, isLoading } = useDashboard();
  const { user } = useUser();

  const dateLabel = dayjs().format('dddd D MMMM YYYY');
  const displayName = user?.name || user?.email || 'Utilisateur';
  const rdvEnAttente = data?.rendez_vous.pending_count ?? 0;
  // Un lien n'est proposé qu'aux rôles qui peuvent ouvrir la page visée.
  const lienSiAutorise = (
    permission: Parameters<typeof hasPermission>[1],
    href: string,
  ) => (hasPermission(user, permission) ? href : undefined);
  const parStatut = data?.rendez_vous.today.by_statut ?? {};
  const rdvDuJourEnAttente = parStatut.en_attente ?? 0;
  const detailRdv = Object.entries(RDV_STATUT_LABELS)
    .filter(([cle]) => (parStatut[cle] ?? 0) > 0)
    .map(([cle, libelle]) => `${parStatut[cle]} ${libelle}`)
    .join(' · ');

  return (
    <Shell title="Tableau de bord" subtitle={`${dateLabel} · ${displayName}`}>
      <div className="space-y-7">
        {/* Alertes d'attente : un seul ton (à surveiller), fermables */}
        {!isLoading && data && rdvEnAttente > 0 && (
          <DismissibleAlert
            storageKey="dashboard.alert.rdv_pending"
            signature={alertSignature(rdvEnAttente)}
            href="/gestion/rendez-vous?tab=liste&statut=en_attente"
            className="border-warning bg-warning-subtle text-warning"
            icon={<AlertCircle className="size-4 shrink-0" aria-hidden />}
          >
            {rdvEnAttente} réservation{rdvEnAttente > 1 ? 's' : ''} en attente
            de confirmation
          </DismissibleAlert>
        )}

        {!isLoading && data && (data.evenements.pending_count ?? 0) > 0 && (
          <DismissibleAlert
            storageKey="dashboard.alert.events_pending"
            signature={alertSignature(data.evenements.pending_count)}
            href="/gestion/evenements?statut=en_cours"
            className="border-info bg-info-subtle text-info"
            icon={<AlertCircle className="size-4 shrink-0" aria-hidden />}
          >
            {data.evenements.pending_count} inscription
            {data.evenements.pending_count > 1 ? 's' : ''} à un événement en
            attente de check-in
          </DismissibleAlert>
        )}

        {isLoading ? (
          <DashboardSkeleton />
        ) : !data ? (
          // Un échec de chargement n'est jamais présenté comme des zéros.
          <div
            role="alert"
            className="rounded-sm border border-danger bg-danger-subtle px-4 py-3 text-sm text-danger"
          >
            Impossible de charger les données du tableau de bord. Les chiffres
            ne sont pas des zéros : ils sont indisponibles.
          </div>
        ) : (
          <>
            {/* Le chiffre du jour, puis les chiffres en marge */}
            <div className="grid items-start gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <section aria-labelledby="examens-jour" className="min-w-0">
                <h2 id="examens-jour" className="sr-only">
                  Examens du jour
                </h2>
                <Chiffre
                  taille="hero"
                  valeur={data.examens.today.total}
                  libelle="examens aujourd'hui"
                  sous={`${data.examens.today.adult} adultes, ${data.examens.today.child} enfants`}
                  href={lienSiAutorise(
                    'exams:view',
                    paths.exams.list.getHref(),
                  )}
                />
              </section>
              <aside
                aria-label="Chiffres du jour"
                className="flex flex-col gap-[18px] pt-1"
              >
                <Chiffre
                  valeur={data.rendez_vous.today.total}
                  libelle="rendez-vous aujourd'hui"
                  sous={detailRdv || 'total planifiés'}
                  ton={rdvDuJourEnAttente > 0 ? 'surveiller' : 'neutre'}
                  href={lienSiAutorise(
                    'appointments:view',
                    paths.rdv.staff.agenda.getHref(),
                  )}
                />
                <Chiffre
                  valeur={data.patients.total}
                  libelle="patients"
                  sous={`+${data.patients.today_new} aujourd'hui`}
                  href={lienSiAutorise(
                    'patients:view',
                    paths.patients.list.getHref(),
                  )}
                />
                <Chiffre
                  valeur={data.conducteurs.total}
                  libelle="conducteurs"
                  sous={`+${data.conducteurs.today_new} aujourd'hui`}
                  href={lienSiAutorise(
                    'drivers:view',
                    paths.drivers.list.getHref(),
                  )}
                />
              </aside>
            </div>

            <div className="grid items-start gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <ExamsChart data={data.examens.last_7_days} />
              <UpcomingAppointments appointments={data.rendez_vous.prochains} />
            </div>

            {data.evenements.en_cours.length > 0 && (
              <section
                aria-labelledby="evenements-en-cours"
                className="space-y-2"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2
                    id="evenements-en-cours"
                    className="font-serif text-lg font-semibold leading-6"
                  >
                    Événements en cours
                  </h2>
                  {data.evenements.inscriptions_aujourd_hui > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {data.evenements.inscriptions_aujourd_hui} inscription
                      {data.evenements.inscriptions_aujourd_hui > 1
                        ? 's'
                        : ''}{' '}
                      aujourd&apos;hui
                    </span>
                  )}
                </div>
                <ActiveEvents events={data.evenements.en_cours} />
              </section>
            )}

            {data.evenements.planifies_7j.length > 0 && (
              <section
                aria-labelledby="evenements-planifies"
                className="space-y-2"
              >
                <h2
                  id="evenements-planifies"
                  className="font-serif text-lg font-semibold leading-6"
                >
                  Événements planifiés (7 prochains jours)
                </h2>
                <ul className="grid gap-x-12 border-t border-border-strong sm:grid-cols-2 lg:grid-cols-3">
                  {data.evenements.planifies_7j.map((event) => (
                    <li key={event.id} className="border-b border-border">
                      <Link
                        href={`/gestion/evenements/${event.id}/inscriptions`}
                        className="block py-3 hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <p className="text-sm font-semibold text-foreground">
                          {event.titre}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {dayjs(event.date_event).isValid()
                            ? `${dayjs(event.date_event).format('DD/MM/YYYY')} — ${event.lieu}`
                            : event.lieu}{' '}
                          · {event.inscrits} inscrits
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}
