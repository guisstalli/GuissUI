'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

import { useUpdateAppel } from '../../api/update-appel';
import type {
  PersonneAAppeler,
  RaisonAppel,
  ResultatAppel,
} from '../../types/centre';
import { afficherTelephone, lienTelephone } from '../../utils/telephone';

const TON_RAISON: Record<RaisonAppel, string> = {
  pas_de_whatsapp: 'bg-warning-subtle text-amber-800 dark:text-amber-200',
  pas_recu: 'bg-warning-subtle text-amber-800 dark:text-amber-200',
  refuse: 'bg-danger-subtle text-red-800 dark:text-red-200',
  pas_de_contact: 'bg-danger-subtle text-red-800 dark:text-red-200',
};

type AAppelerLigneProps = {
  personne: PersonneAAppeler;
  position: number;
  onResultat: (personne: PersonneAAppeler, position: number) => void;
};

export function AAppelerLigne({
  personne,
  position,
  onResultat,
}: AAppelerLigneProps) {
  const [echec, setEchec] = useState(false);
  const { mutate, isPending } = useUpdateAppel({
    onSuccess: (element) => onResultat(element, position),
  });
  const { id, nom, telephone, resultat } = personne;

  const noter = (nouveau: ResultatAppel) => {
    setEchec(false);
    mutate(
      { id, resultat: nouveau, position },
      { onError: () => setEchec(true) },
    );
  };

  return (
    <li
      aria-label={nom}
      className={cn(
        'grid items-center gap-x-6 gap-y-2 border-t px-6 py-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_.7fr_1.3fr]',
        resultat === 'prevenu' && 'bg-green-50 dark:bg-success-subtle',
      )}
    >
      <div>
        <p className="text-[15px] font-semibold">{nom}</p>
        {telephone ? (
          <a
            href={lienTelephone(telephone)}
            className="inline-flex min-h-9 items-center text-[15px] tabular-nums text-primary underline underline-offset-4"
          >
            {afficherTelephone(telephone)}
          </a>
        ) : (
          <p className="text-[15px] text-muted-foreground">Aucun numéro</p>
        )}
      </div>
      <div>
        <p className="text-sm font-medium">{personne.quoi}</p>
        <p className="text-[13px] text-muted-foreground">
          {personne.quoi_dire}
        </p>
      </div>
      <div>
        <Badge
          variant="secondary"
          className={cn('font-medium', TON_RAISON[personne.raison])}
        >
          {personne.raison_libelle}
        </Badge>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {resultat === '' ? (
          <>
            <Button
              variant="outline"
              className="h-11 md:h-9"
              disabled={isPending}
              aria-label={`Pas de réponse : ${nom}`}
              onClick={() => noter('pas_de_reponse')}
            >
              Pas de réponse
            </Button>
            <Button
              className="h-11 md:h-9"
              disabled={isPending}
              aria-label={`Prévenu : ${nom}`}
              onClick={() => noter('prevenu')}
            >
              Prévenu
            </Button>
          </>
        ) : (
          <>
            <p role="status" className="text-sm font-medium">
              {resultat === 'prevenu'
                ? 'Prévenu'
                : 'Pas de réponse, à rappeler'}
            </p>
            <Button
              variant="ghost"
              className="h-11 md:h-9"
              disabled={isPending}
              aria-label={`Annuler : ${nom}`}
              onClick={() => noter('')}
            >
              Annuler
            </Button>
          </>
        )}
        {echec && (
          <p role="alert" className="w-full text-right text-[13px] text-danger">
            Ce n’est pas enregistré. Réessayez.
          </p>
        )}
      </div>
    </li>
  );
}
