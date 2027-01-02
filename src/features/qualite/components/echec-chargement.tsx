'use client';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button/button';

/** Un échec n'est pas « aucune anomalie » : il se dit et se réessaie. */
export function EchecChargement({
  quoi,
  onReessayer,
}: {
  /** « Les anomalies n'ont pas pu être chargées. » */
  quoi: string;
  onReessayer: () => unknown;
}) {
  return (
    <Bandeau
      ton="anormal"
      action={
        <Button variant="outline" size="sm" onClick={() => void onReessayer()}>
          Réessayer
        </Button>
      }
    >
      {quoi} Ce n&apos;est pas une absence d&apos;anomalie.
    </Bandeau>
  );
}
