'use client';

import { Pill, Plus, Search } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';
import { PiedPages } from '@/components/ui/pied-pages/pied-pages';
import { Skeleton } from '@/components/ui/skeleton';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';
import { useDebounce } from '@/hooks/use-debounce';

import { useMedicamentsAdmin } from '../api/get-medicaments-admin';
import { useActiverMedicament } from '../api/medicament-mutations';
import type { MedicamentAdmin } from '../types/schemas';

import { MedicamentEditDialog } from './medicament-edit-dialog';

const PAR_PAGE = 20;

/** Médicaments que la prescription propose, avec leur posologie habituelle. */
export function MedicamentsAdminTable() {
  const [recherche, setRecherche] = useState('');
  const [page, setPage] = useState(1);
  const [fenetre, setFenetre] = useState<'ajout' | MedicamentAdmin | null>(
    null,
  );
  const cherche = useDebounce(recherche.trim());

  const { data, isPending, isError, isFetching, refetch } = useMedicamentsAdmin(
    {
      q: cherche || undefined,
      limit: PAR_PAGE,
      offset: (page - 1) * PAR_PAGE,
    },
  );
  // Un médicament désactivé n'est plus proposé : il ne compte pas.
  const proposes = useMedicamentsAdmin({ actif: true, limit: 1 }).data?.count;

  return (
    <section
      aria-labelledby="titre-medicaments"
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
        <h2 id="titre-medicaments" className="text-base font-semibold">
          Médicaments proposés à la prescription
        </h2>
        <p className="text-sm text-muted-foreground">
          Dans la liste{' '}
          <strong className="text-lg tabular-nums text-foreground">
            {proposes ?? '—'}
          </strong>
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="relative w-full sm:w-80">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Chercher un médicament"
            placeholder="Chercher un médicament"
            className="pl-8"
            value={recherche}
            onChange={(e) => {
              setRecherche(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Button
          icon={<Plus aria-hidden="true" />}
          onClick={() => setFenetre('ajout')}
        >
          Ajouter un médicament
        </Button>
      </div>

      {isPending ? (
        <div role="status" className="space-y-2 p-4">
          <span className="sr-only">Chargement des médicaments</span>
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-11" />
          ))}
        </div>
      ) : isError ? (
        <Bandeau
          ton="anormal"
          className="m-4"
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Réessayer
            </Button>
          }
        >
          Les médicaments n&apos;ont pas pu être chargés.
        </Bandeau>
      ) : data.results.length === 0 ? (
        <EtatVide icone={Pill}>
          {cherche
            ? 'Aucun médicament trouvé.'
            : 'Aucun médicament dans la liste.'}
        </EtatVide>
      ) : (
        <Table>
          <caption className="sr-only">Médicaments</caption>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Nom</TableHead>
              <TableHead>Forme</TableHead>
              <TableHead className="hidden sm:table-cell">
                Posologie habituelle
              </TableHead>
              <TableHead className="pr-4 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.results.map((medicament) => (
              <Ligne
                key={medicament.id}
                medicament={medicament}
                onModifier={() => setFenetre(medicament)}
              />
            ))}
          </TableBody>
        </Table>
      )}
      <PiedPages
        page={page}
        pages={Math.ceil((data?.count ?? 0) / PAR_PAGE)}
        enCours={isFetching}
        onPrecedent={() => setPage((p) => p - 1)}
        onSuivant={() => setPage((p) => p + 1)}
      />

      {fenetre && (
        <MedicamentEditDialog
          medicament={fenetre === 'ajout' ? undefined : fenetre}
          onFermer={() => setFenetre(null)}
        />
      )}
    </section>
  );
}

function Ligne({
  medicament: { id, dci, nom_commercial, actif, ...medicament },
  onModifier,
}: {
  medicament: MedicamentAdmin;
  onModifier: () => void;
}) {
  const { addNotification } = useNotifications();
  const basculer = useActiverMedicament({
    onSuccess: (enregistre) =>
      addNotification({
        type: 'success',
        title: enregistre.actif
          ? `${enregistre.dci} : de nouveau proposé`
          : `${enregistre.dci} : n'est plus proposé`,
      }),
  });
  const posologie = medicament.posologie_defaut;
  return (
    <TableRow className="h-12">
      <TableCell className="pl-4">
        <span className="font-semibold">{dci}</span>{' '}
        {!actif && <Badge variant="neutre">Désactivé</Badge>}
        {nom_commercial && (
          <span className="block text-xs text-muted-foreground">
            {nom_commercial}
          </span>
        )}
        {posologie && (
          <span className="block text-xs text-muted-foreground sm:hidden">
            {posologie}
          </span>
        )}
      </TableCell>
      <TableCell>
        <Badge variant="info">{medicament.forme_galenique_label}</Badge>
      </TableCell>
      <TableCell className="hidden sm:table-cell">{posologie || '—'}</TableCell>
      <TableCell className="pr-4">
        <span className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            aria-label={`Modifier ${dci}`}
            onClick={onModifier}
          >
            Modifier
          </Button>
          <Button
            variant="outline"
            aria-label={`${actif ? 'Désactiver' : 'Réactiver'} ${dci}`}
            disabled={basculer.isPending}
            onClick={() => basculer.mutate({ id, actif: !actif })}
          >
            {actif ? 'Désactiver' : 'Réactiver'}
          </Button>
        </span>
      </TableCell>
    </TableRow>
  );
}
