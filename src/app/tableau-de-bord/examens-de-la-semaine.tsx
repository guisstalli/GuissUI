'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';
import { useClinicSettings } from '@/features/clinic/api/get-clinic-settings';
import { useDashboard } from '@/features/dashboard/api/get-dashboard';
import { GrapheExamens } from '@/features/dashboard/components/graphe-examens';

/** Le graphique, avec l'effectif minimal affiché réglé dans Paramètres. */
export function ExamensDeLaSemaine() {
  const dashboard = useDashboard();
  const reglages = useClinicSettings();

  // Attendre le réglage : un petit nombre ne doit pas paraître puis se masquer.
  if (dashboard.isPending || reglages.isPending) {
    return <Skeleton className="h-72 rounded-xl" />;
  }
  if (!dashboard.data) {
    return (
      <section aria-labelledby="examens-semaine" className="space-y-2">
        <h2 id="examens-semaine" className="text-lg font-semibold">
          Examens des 7 derniers jours
        </h2>
        <p className="text-[13px] text-danger">
          Graphique indisponible. Ce n&apos;est pas un zéro.
        </p>
      </section>
    );
  }
  return (
    <GrapheExamens
      jours={dashboard.data.examens.last_7_days}
      plancher={reglages.data?.min_display_n}
      hrefExamens={paths.exams.list.getHref()}
    />
  );
}
