'use client';

import { UserPlus } from 'lucide-react';
import { useState } from 'react';

import { NouveauPatientDialog } from '@/app/nouveau-patient-dialog';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can';

/** Grand bouton « Nouveau patient » et sa fenêtre. */
export function NouveauPatient() {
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
      <NouveauPatientDialog open={ouvert} onOpenChange={setOuvert} />
    </Can>
  );
}
