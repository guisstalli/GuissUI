'use client';

import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import {
  AlertCircle,
  CalendarCheck,
  ClipboardList,
  Truck,
  Users,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';

import { AppShell as Shell } from '@/app/_shell';
import { KpiCard } from '@/components/ui/kpi-card/kpi-card';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { CompteurARelire } from '@/features/a-relire/components/compteur-a-relire';
import { useDashboard } from '@/features/dashboard/api/get-dashboard';
import { ActiveEvents } from '@/features/dashboard/components/active-events';
import {
  DismissibleAlert,
  alertSignature,
} from '@/features/dashboard/components/dismissible-alert';
import { UpcomingAppointments } from '@/features/dashboard/components/upcoming-appointments';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';

// recharts chargé en lazy : hors du bundle initial du dashboard.
const ExamsChart = dynamic(
  () =>
    import('@/features/dashboard/components/exams-chart').then(
      (m) => m.ExamsChart,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 w-full animate-pulse rounded-xl bg-muted" />
    ),
  },
);

dayjs.locale('fr');

// Le détail des rendez-vous du jour est dit en mots, sans couleur propre à
// l'état : le chiffre reste neutre (D22), l'alerte « réservations en
// attente » suffit à signaler l'attente.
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

function getGreeting(): string {
  const hour = dayjs().hour();
  if (hour < 12) return 'Bonjour';
  if (hour < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

export default function DashboardPage() {
  const { data, isLoading } = useDashboard();
  const { user } = useUser();
  const { data: capacites } = useMyCapabilities();
  // Même garde que le serveur (analytics.read + patients.read) : sans le droit,
  // on ne lance pas un appel voué au refus et on n'affiche pas de compteur.
  const peutVoirARelire =
    hasCapability(capacites, CAPABILITY.PATIENTS_READ) &&
    hasPermission(user, 'analytics:view');

  const dateLabel = dayjs().format('dddd D MMMM YYYY');
  const greeting = getGreeting();
  const displayName = user?.name || user?.email || 'Utilisateur';
  // Un lien n'est proposé qu'aux rôles qui peuvent ouvrir la page visée.
  const lienSiAutorise = (
    permission: Parameters<typeof hasPermission>[1],
    href: string,
  ) => (hasPermission(user, permission) ? href : undefined);
  const parStatut = data?.rendez_vous?.today.by_statut ?? {};
  const detailRdv = Object.entries(RDV_STATUT_LABELS)
    .filter(([cle]) => (parStatut[cle] ?? 0) > 0)
    .map(([cle, libelle]) => `${parStatut[cle]} ${libelle}`)
    .join(' · ');

  return (
    <Shell title="Tableau de bord" theme={false}>
      <div className="space-y-6">
        {/* Greeting */}
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            {greeting}, {displayName}
          </h2>
          <p className="mt-0.5 text-sm capitalize text-muted-foreground">
            {dateLabel}
          </p>
        </div>

        {/* Pending RDV alert */}
        {!isLoading &&
          data?.rendez_vous &&
          (data.rendez_vous.pending_count ?? 0) > 0 && (
            <DismissibleAlert
              storageKey="dashboard.alert.rdv_pending"
              signature={alertSignature(data.rendez_vous.pending_count)}
              href="/gestion/rendez-vous?tab=liste&statut=en_attente"
              className="border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-amber-300 dark:hover:bg-amber-400/[0.10]"
              icon={
                <AlertCircle className="size-4 shrink-0 text-amber-500 dark:text-amber-400" />
              }
            >
              {data.rendez_vous.pending_count} réservation
              {data.rendez_vous.pending_count > 1 ? 's' : ''} en attente de
              confirmation
            </DismissibleAlert>
          )}

        {/* Pending event inscriptions alert */}
        {!isLoading &&
          data?.evenements &&
          (data.evenements.pending_count ?? 0) > 0 && (
            <DismissibleAlert
              storageKey="dashboard.alert.events_pending"
              signature={alertSignature(data.evenements.pending_count)}
              href="/gestion/evenements?statut=en_cours"
              className="border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100 dark:border-violet-400/20 dark:bg-violet-400/[0.06] dark:text-violet-300 dark:hover:bg-violet-400/[0.10]"
              icon={
                <AlertCircle className="size-4 shrink-0 text-violet-500 dark:text-violet-400" />
              }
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
            className="rounded-lg border border-danger bg-danger-subtle p-6 text-center text-sm text-danger"
          >
            Impossible de charger les données du tableau de bord. Les chiffres
            ne sont pas des zéros : ils sont indisponibles.
          </div>
        ) : (
          <>
            {peutVoirARelire && <CompteurARelire />}

            {/* KPI Row */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <KpiCard
                title="Patients"
                value={data.patients.total}
                subtitle={`+${data.patients.today_new} aujourd'hui`}
                icon={Users}
                trend={data.patients.today_new}
                href={lienSiAutorise(
                  'patients:view',
                  paths.patients.list.getHref(),
                )}
              />
              <KpiCard
                title="Examens aujourd'hui"
                value={data.examens.today.total}
                subtitle={`${data.examens.today.adult} adultes, ${data.examens.today.child} enfants`}
                icon={ClipboardList}
                href={lienSiAutorise('exams:view', paths.exams.list.getHref())}
              />
              <KpiCard
                title="Conducteurs"
                value={data.conducteurs.total}
                subtitle={`+${data.conducteurs.today_new} aujourd'hui`}
                icon={Truck}
                trend={data.conducteurs.today_new}
                href={lienSiAutorise(
                  'drivers:view',
                  paths.drivers.list.getHref(),
                )}
              />
              {/* P27 ter : absent de la réponse (ex. agent de saisie), donc ni carte, ni 0, ni « — ». */}
              {data.rendez_vous && (
                <KpiCard
                  title="Rendez-vous aujourd'hui"
                  value={data.rendez_vous.today.total}
                  subtitle={detailRdv || 'total planifiés'}
                  icon={CalendarCheck}
                  href={lienSiAutorise(
                    'appointments:view',
                    paths.rdv.staff.agenda.getHref(),
                  )}
                />
              )}
            </div>

            {/* Charts Row */}
            <div className="grid gap-4 lg:grid-cols-2">
              <ExamsChart data={data.examens.last_7_days} />
              {data.rendez_vous && (
                <UpcomingAppointments
                  appointments={data.rendez_vous.prochains}
                />
              )}
            </div>

            {/* Events Section */}
            {data.evenements && data.evenements.en_cours.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">
                    Événements en cours
                  </h3>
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
              </div>
            )}

            {/* Planned events in next 7 days */}
            {data.evenements && data.evenements.planifies_7j.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">
                  Événements planifiés (7 prochains jours)
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {data.evenements.planifies_7j.map((event) => (
                    <Link
                      key={event.id}
                      href={`/gestion/evenements/${event.id}/inscriptions`}
                      className="group block rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-sm"
                    >
                      <p className="text-sm font-medium text-foreground group-hover:text-primary">
                        {event.titre}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {dayjs(event.date_event).isValid()
                          ? `${dayjs(event.date_event).format('DD/MM/YYYY')} — ${event.lieu}`
                          : event.lieu}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {event.inscrits} inscrits
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}
