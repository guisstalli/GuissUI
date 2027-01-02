'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { OngletsLiens } from '@/components/ui/onglets-liens/onglets-liens';
import { paths } from '@/config/paths';
import { ReglagesAgenda } from '@/features/appointments/components/reglages-agenda';
import { PreferencesFacture } from '@/features/billing/components/preferences-facture';
import { Etablissement } from '@/features/clinic/components/clinic-settings-form';
import { MedicamentsAdminTable } from '@/features/medicaments-admin/components/medicaments-admin-table';
import { RegistreReglages } from '@/features/reglages/components/registre-reglages';
import { ReglagesAssistant } from '@/features/reglages/components/reglages-assistant';
import {
  CAPABILITY,
  type CapabilityCode,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';

interface Rubrique {
  /** `?tab=`. Les anciennes adresses « clinique » et « medicaments » restent. */
  cle: string;
  libelle: string;
  /** Droit de lecture ; sans précision, l'administration. */
  droit?: CapabilityCode;
  /** Absent : la rubrique a sa propre page. */
  contenu?: ReactNode;
  href?: string;
}

const RUBRIQUES: readonly Rubrique[] = [
  { cle: 'reglages', libelle: 'Réglages', contenu: <RegistreReglages /> },
  { cle: 'assistant', libelle: 'Assistant IA', contenu: <ReglagesAssistant /> },
  {
    cle: 'regles',
    libelle: 'Règles de saisie',
    href: paths.administration.inputRules.getHref(),
  },
  { cle: 'agenda', libelle: 'Agenda', contenu: <ReglagesAgenda /> },
  {
    cle: 'facturation',
    libelle: 'Facturation',
    droit: CAPABILITY.BILLING_VIEW,
    contenu: <PreferencesFacture />,
  },
  {
    cle: 'clinique',
    libelle: 'Établissement',
    droit: CAPABILITY.CONFIG_VIEW,
    contenu: <Etablissement />,
  },
  {
    cle: 'medicaments',
    libelle: 'Médicaments',
    contenu: <MedicamentsAdminTable />,
  },
];

export default function ParametresPage() {
  return (
    <PageGardee
      titre="Paramètres"
      capability={CAPABILITY.CONFIG_VIEW}
      droit="config.view"
    >
      <Parametres />
    </PageGardee>
  );
}

function Parametres() {
  const { data: capacites } = useMyCapabilities();
  const demande = useSearchParams().get('tab');
  const visibles = RUBRIQUES.filter(({ droit }) =>
    hasCapability(capacites, droit ?? CAPABILITY.CONFIG_MANAGE),
  );
  // Une rubrique réservée ou inconnue ouvre la première : jamais une page vide.
  const ouverte =
    visibles.find(({ cle, contenu }) => cle === demande && contenu) ??
    visibles[0];

  return (
    <Shell title="Paramètres">
      <div className="space-y-5">
        <OngletsLiens
          libelle="Rubriques des paramètres"
          liens={visibles.map(({ cle, libelle, href }) => ({
            href: href ?? paths.parametres.getHref({ tab: cle }),
            libelle,
            actif: cle === ouverte.cle,
          }))}
        />
        {ouverte.contenu}
        {hasCapability(capacites, CAPABILITY.NOTIFICATIONS_REGLAGES) && (
          <p className="text-sm">
            <Link
              href={paths.notifications.reglages.getHref()}
              className="inline-flex min-h-6 items-center text-primary hover:underline"
            >
              Régler les notifications
            </Link>
          </p>
        )}
      </div>
    </Shell>
  );
}
