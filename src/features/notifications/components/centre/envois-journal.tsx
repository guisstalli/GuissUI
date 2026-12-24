'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge/badge';
import { TablePagination } from '@/components/ui/table/pagination';
import { cn } from '@/utils/cn';

import { useEnvois } from '../../api/get-envois';
import {
  LIBELLES_CANAL,
  LIBELLES_STATUT,
  TYPES_ENVOI,
  type Envoi,
  type StatutEnvoi,
} from '../../types/centre';
import { jourEtHeure } from '../../utils/dates';
import { EtatChargement } from '../etat-chargement';
import { EtatErreur } from '../etat-erreur';

import { FiltreListe } from './filtre-liste';

const PAR_PAGE = 20;

const TON_STATUT: Record<StatutEnvoi, string> = {
  en_attente: 'bg-warning-subtle text-amber-800 dark:text-amber-200',
  envoye: 'bg-info-subtle text-sky-800 dark:text-sky-200',
  recu: 'bg-success-subtle text-green-800 dark:text-green-200',
  refuse: 'bg-danger-subtle text-red-800 dark:text-red-200',
  echec: 'bg-danger-subtle text-red-800 dark:text-red-200',
};

const STATUTS = Object.entries(LIBELLES_STATUT).map(([valeur, libelle]) => ({
  valeur,
  libelle,
}));

function EnvoiLigne({ envoi }: { envoi: Envoi }) {
  return (
    <li className="grid items-center gap-x-6 gap-y-1 border-t px-6 py-3 text-sm sm:grid-cols-2 lg:grid-cols-[2fr_1.5fr_1fr_1fr_auto]">
      <p className="font-medium">{envoi.type_libelle}</p>
      <p className="break-all tabular-nums">{envoi.destinataire_masque}</p>
      <p className="text-muted-foreground">{LIBELLES_CANAL[envoi.canal]}</p>
      <time
        dateTime={envoi.cree_le}
        className="tabular-nums text-muted-foreground"
      >
        {jourEtHeure(envoi.cree_le)}
      </time>
      <div className="lg:w-24">
        <Badge
          variant="secondary"
          className={cn('font-medium', TON_STATUT[envoi.statut])}
        >
          {envoi.statut_libelle}
        </Badge>
      </div>
    </li>
  );
}

export function EnvoisJournal() {
  const [type, setType] = useState('');
  const [statut, setStatut] = useState('');
  const [page, setPage] = useState(1);
  const { data, isPending, isError, isFetching, refetch } = useEnvois({
    type,
    statut,
    limit: PAR_PAGE,
    offset: (page - 1) * PAR_PAGE,
  });

  const filtrer = (changer: (valeur: string) => void) => (valeur: string) => {
    changer(valeur);
    setPage(1);
  };
  const estFiltre = type !== '' || statut !== '';
  const totalPages = Math.ceil((data?.count ?? 0) / PAR_PAGE);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-4 p-6">
        <FiltreListe
          libelle="Type"
          tous="Tous les types"
          choix={TYPES_ENVOI}
          valeur={type}
          onChange={filtrer(setType)}
        />
        <FiltreListe
          libelle="Statut"
          tous="Tous les statuts"
          choix={STATUTS}
          valeur={statut}
          onChange={filtrer(setStatut)}
        />
      </div>
      {isPending ? (
        <EtatChargement libelle="Chargement des envois" />
      ) : isError || !data ? (
        <EtatErreur
          message="Les envois n’ont pas pu être chargés."
          onReessayer={() => void refetch()}
          enCours={isFetching}
        />
      ) : data.results.length === 0 ? (
        <p className="border-t px-6 py-10 text-center text-sm text-muted-foreground">
          {estFiltre
            ? 'Aucun envoi ne correspond à ces filtres.'
            : 'Aucun message n’a encore été envoyé.'}
        </p>
      ) : (
        <ul aria-busy={isFetching}>
          {data.results.map((envoi) => (
            <EnvoiLigne key={envoi.id} envoi={envoi} />
          ))}
        </ul>
      )}
      {!isError && totalPages > 1 && (
        <TablePagination
          totalPages={totalPages}
          currentPage={page}
          onPageChange={setPage}
        />
      )}
      <p className="border-t px-6 py-3 text-[13px] text-muted-foreground">
        Ni le texte du message, ni le motif de la visite ne sont gardés.
      </p>
    </div>
  );
}
