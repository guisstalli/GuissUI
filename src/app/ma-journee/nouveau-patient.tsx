'use client';

import { UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can';
import { paths } from '@/config/paths';
import { NewPatientModal } from '@/features/patients/components/new-patient-modal';
import { SiteSelector } from '@/features/sites/components/site-selector';

/** Grand bouton « Nouveau patient » et sa fenêtre. */
export function NouveauPatient() {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);

  return (
    <Can permission="patients:create">
      <Button
        className="h-11 px-5 text-base font-semibold"
        onClick={() => setOuvert(true)}
      >
        <UserPlus className="size-[18px]" aria-hidden="true" />
        Nouveau patient
      </Button>
      <NewPatientModal
        open={ouvert}
        onOpenChange={setOuvert}
        // L'examen s'ouvre depuis la liste, où la nouvelle fiche est en tête.
        onPatientCreated={() => router.push(paths.patients.list.getHref())}
        selecteurSite={(site, changer) => (
          <SiteSelector value={site} onChange={changer} />
        )}
      />
    </Can>
  );
}
