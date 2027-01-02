import { useId } from 'react';

import { Input } from '@/components/ui/input';

/** Motif d'un changement de réglage, obligatoire côté serveur. */
export function Motif({
  valeur,
  manque,
  onChange,
}: {
  valeur: string;
  manque: boolean;
  onChange: (valeur: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        Pourquoi ce changement ?
      </label>
      <Input
        id={id}
        value={valeur}
        maxLength={500}
        aria-required="true"
        aria-invalid={manque}
        aria-describedby={manque ? `${id}-erreur` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {manque && (
        <p id={`${id}-erreur`} role="alert" className="text-[13px] text-danger">
          Écrivez le motif : il reste dans l&apos;historique.
        </p>
      )}
    </div>
  );
}
