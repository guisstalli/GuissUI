import { Badge } from '@/components/ui/badge';

import type { ProchainsRendezVous } from '../types/schemas';

interface UpcomingAppointmentsProps {
  appointments: ProchainsRendezVous[];
}

const STATUT_LABEL: Record<string, string> = {
  PLANIFIE: 'Planifié',
  CONFIRME: 'Confirmé',
  EN_COURS: 'En cours',
  TERMINE: 'Terminé',
  ANNULE: 'Annulé',
  ABSENT: 'Absent',
};

type BadgeVariant = 'default' | 'info' | 'success' | 'danger' | 'warning';

const STATUT_VARIANT: Record<string, BadgeVariant> = {
  PLANIFIE: 'default',
  CONFIRME: 'info',
  EN_COURS: 'success',
  TERMINE: 'default',
  ANNULE: 'danger',
  ABSENT: 'warning',
};

function formatTime(timeString: string | null | undefined): string {
  if (!timeString) return '--:--';
  if (/^\d{2}:\d{2}/.test(timeString)) return timeString.slice(0, 5);
  return '--:--';
}

/** Liste à filets : l'heure d'abord, le patient, l'état. Pas de carte. */
export function UpcomingAppointments({
  appointments,
}: UpcomingAppointmentsProps) {
  return (
    <section aria-labelledby="prochains-rdv" className="min-w-0">
      <h2
        id="prochains-rdv"
        className="mb-1.5 font-serif text-lg font-semibold leading-6"
      >
        Prochains rendez-vous
      </h2>
      {appointments.length === 0 ? (
        <p className="border-t border-border-strong py-6 text-sm text-muted-foreground">
          Aucun rendez-vous à venir.
        </p>
      ) : (
        <ul className="border-t border-border-strong">
          {appointments.map((appt) => (
            <li
              key={appt.id}
              className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-2.5"
            >
              <span className="text-sm font-semibold tabular-nums">
                {formatTime(appt.heure_debut ?? undefined)}
              </span>
              <span className="min-w-0 truncate text-sm font-semibold text-foreground">
                {appt.patient_nom} {appt.patient_prenom}
              </span>
              <Badge variant={STATUT_VARIANT[appt.statut] ?? 'default'}>
                {STATUT_LABEL[appt.statut] ?? appt.statut}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
