'use client';

import { AppShell as Shell } from '@/app/_shell';
import { Spinner } from '@/components/ui/spinner';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';
import { aujourdhui, dateLongue, enMajuscule } from '@/utils/dates-fr';

import { VueAccueil } from './vue-accueil';
import { VueMedecin } from './vue-medecin';

export default function DashboardPage() {
  const { user } = useUser();
  const { data: capacites, isPending } = useMyCapabilities();
  // Les listes du médecin exigent analytics.read et patients.read. Droits
  // illisibles (panne) : on garde la vue du rôle, l'API décide.
  const litLesRelectures =
    hasPermission(user, 'analytics:view') &&
    (!capacites || hasCapability(capacites, CAPABILITY.PATIENTS_READ));

  const info = [
    enMajuscule(dateLongue(aujourdhui(), { annee: true })),
    user?.name || user?.email,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Shell title="Tableau de bord" theme={false} info={info}>
      {/* L'en-tête cache cette ligne sur téléphone. */}
      <p className="mb-4 text-[13px] text-muted-foreground md:hidden">{info}</p>
      {isPending ? (
        <div className="flex h-48 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : litLesRelectures ? (
        <VueMedecin />
      ) : (
        <VueAccueil />
      )}
    </Shell>
  );
}
