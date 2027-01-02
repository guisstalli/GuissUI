'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { CarteReglage } from '@/components/ui/carte-reglage/carte-reglage';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { useNotifications } from '@/components/ui/notifications';
import { dateLongue } from '@/utils/dates-fr';

import { useJoursFermes } from '../api/get-jours-fermes';
import {
  useCreateJourFerme,
  useDeleteJourFerme,
} from '../api/manage-jours-fermes';
import type { JourFerme } from '../types/schemas';

const enToutesLettres = (date: string) => dateLongue(date, { annee: true });

/** Dates sans rendez-vous. Ajout et retrait partent aussitôt. */
export function JoursFermes({ modifiable }: { modifiable: boolean }) {
  const { data, isError } = useJoursFermes();

  return (
    <CarteReglage
      titre="Jours fermés"
      sousTitre="Dates sans rendez-vous (fête, fermeture)"
    >
      {isError ? (
        <p role="alert" className="text-sm text-danger">
          Les jours fermés n&apos;ont pas pu être chargés.
        </p>
      ) : data?.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun jour fermé.</p>
      ) : (
        <ul className="divide-y divide-border">
          {data?.map((jour) => (
            <LigneJourFerme key={jour.id} jour={jour} modifiable={modifiable} />
          ))}
        </ul>
      )}
      {modifiable && <AjoutJourFerme connus={data ?? []} />}
    </CarteReglage>
  );
}

function LigneJourFerme({
  jour,
  modifiable,
}: {
  jour: JourFerme;
  modifiable: boolean;
}) {
  const { addNotification } = useNotifications();
  const date = enToutesLettres(jour.date);
  const { mutate: retirer, isPending } = useDeleteJourFerme({
    onSuccess: () =>
      addNotification({ type: 'success', title: `Rouvert : ${date}` }),
  });
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm">
      <span className="font-medium">{date}</span>
      <span className="min-w-0 flex-1 text-muted-foreground">
        {jour.motif || '—'}
      </span>
      {modifiable && (
        <Button
          variant="ghost"
          aria-label={`Retirer la fermeture du ${date}`}
          disabled={isPending}
          onClick={() => retirer(jour.id)}
        >
          Retirer
        </Button>
      )}
    </li>
  );
}

function AjoutJourFerme({ connus }: { connus: readonly JourFerme[] }) {
  const { addNotification } = useNotifications();
  const [date, setDate] = useState('');
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<string>();
  const { mutate: fermer, isPending } = useCreateJourFerme({
    onSuccess: () => {
      addNotification({
        type: 'success',
        title: `Fermé aux rendez-vous : ${enToutesLettres(date)}`,
      });
      setDate('');
      setMotif('');
    },
  });

  const ajouter = () => {
    const refus = !date
      ? 'Indiquez la date à fermer.'
      : connus.some((jour) => jour.date === date)
        ? 'Cette date est déjà marquée comme fermée.'
        : undefined;
    setErreur(refus);
    if (!refus) fermer({ date, motif: motif.trim() });
  };

  return (
    <div className="mt-3 flex flex-wrap items-start gap-3 border-t border-border pt-3">
      <div className="w-full sm:w-44">
        <ChampSaisie
          libelle="Date fermée"
          type="date"
          valeur={date}
          erreur={erreur}
          onChange={(valeur) => {
            setDate(valeur);
            setErreur(undefined);
          }}
        />
      </div>
      <div className="min-w-40 flex-1">
        <ChampSaisie
          libelle="Motif (facultatif)"
          valeur={motif}
          maxLength={255}
          onChange={setMotif}
        />
      </div>
      <Button
        variant="outline"
        className="sm:mt-7"
        disabled={isPending}
        onClick={ajouter}
      >
        Fermer ce jour
      </Button>
    </div>
  );
}
