'use client';

import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Eye, TriangleAlert } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form/input';
import { Spinner } from '@/components/ui/spinner';
import { TablePagination } from '@/components/ui/table/pagination';
import {
  TableBody,
  TableCell,
  TableElement,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';

import {
  READ_OBJECT_LABELS,
  READ_OBJECT_TYPES,
  readObjectTypeSchema,
  useReadLog,
  type ReadLogEntry,
} from '../api/get-read-log';
import { useUserOptions } from '../api/get-users';

const ITEMS_PER_PAGE = 25;

const selectClass =
  'focus:ring-ring/50 flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm outline-none focus:border-ring focus:ring';

const libelleObjet = (type: string) => {
  const analyse = readObjectTypeSchema.safeParse(type);
  return analyse.success ? READ_OBJECT_LABELS[analyse.data] : type;
};

const nomPatient = (ligne: ReadLogEntry) => {
  const nom = [ligne.patient_prenom, ligne.patient_nom]
    .filter(Boolean)
    .join(' ');
  return nom || '—';
};

/**
 * Journal des lectures : qui a ouvert quel dossier, examen ou conducteur.
 *
 * En ajout seul : aucune ligne ne se modifie ni ne s'efface. Troisième
 * journal, distinct du journal de sécurité (connexions, refus) et du journal
 * des modifications (quelles valeurs ont changé).
 */
export function ReadLogViewer() {
  const [page, setPage] = useState(1);
  const [userId, setUserId] = useState('');
  const [objectType, setObjectType] = useState('');
  const [objectId, setObjectId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const { data: utilisateurs } = useUserOptions();

  // Le serveur n'accepte l'identifiant d'objet qu'avec un type : on ne
  // l'envoie pas seul, plutôt que de laisser croire qu'il filtre.
  const typeValide = readObjectTypeSchema.safeParse(objectType);
  const numeroObjet = Number(objectId);
  const filtreObjet =
    typeValide.success && objectId !== '' && Number.isInteger(numeroObjet);

  const { data, isLoading, isError, refetch, isFetching } = useReadLog({
    limit: ITEMS_PER_PAGE,
    offset: (page - 1) * ITEMS_PER_PAGE,
    ...(userId && { user_id: Number(userId) }),
    ...(typeValide.success && { object_type: typeValide.data }),
    ...(filtreObjet && { object_id: numeroObjet }),
    ...(dateFrom && { date_from: `${dateFrom}T00:00:00` }),
    ...(dateTo && { date_to: `${dateTo}T23:59:59` }),
  });

  const totalPages = data ? Math.ceil(data.count / ITEMS_PER_PAGE) : 1;
  const hasFilters =
    !!userId || !!objectType || !!objectId || !!dateFrom || !!dateTo;

  const reinitialiser = () => {
    setUserId('');
    setObjectType('');
    setObjectId('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border bg-card p-3 lg:flex-row lg:flex-wrap lg:items-end">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Utilisateur
          <select
            value={userId}
            onChange={(e) => {
              setUserId(e.target.value);
              setPage(1);
            }}
            className={selectClass}
          >
            <option value="">Tous les utilisateurs</option>
            {(utilisateurs?.results ?? []).map((u) => (
              <option key={u.id} value={u.id}>
                {u.email}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Type d&apos;objet
          <select
            value={objectType}
            onChange={(e) => {
              setObjectType(e.target.value);
              setPage(1);
            }}
            className={selectClass}
          >
            <option value="">Tous les types</option>
            {READ_OBJECT_TYPES.map((t) => (
              <option key={t} value={t}>
                {READ_OBJECT_LABELS[t]}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="lectures-objet"
            className="text-xs text-muted-foreground"
          >
            Objet n°
          </label>
          <Input
            id="lectures-objet"
            inputMode="numeric"
            value={objectId}
            disabled={!typeValide.success}
            onChange={(e) => {
              setObjectId(e.target.value.replace(/\D/g, ''));
              setPage(1);
            }}
            placeholder={typeValide.success ? 'Ex. 1042' : 'Choisir un type'}
            className="h-9 w-32"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="lectures-du"
            className="text-xs text-muted-foreground"
          >
            Du
          </label>
          <Input
            id="lectures-du"
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="h-9"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="lectures-au"
            className="text-xs text-muted-foreground"
          >
            Au
          </label>
          <Input
            id="lectures-au"
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="h-9"
          />
        </div>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={reinitialiser}>
            Réinitialiser
          </Button>
        )}
      </div>

      <div className="rounded-lg border">
        {isLoading ? (
          <div className="flex justify-center p-10">
            <Spinner />
          </div>
        ) : isError ? (
          /* Un échec ne doit pas se lire « personne n'a rien ouvert » : sur un
             journal d'accès, c'est le pire rendu possible. */
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <TriangleAlert
              className="size-8 text-destructive"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">Impossible de charger le journal</p>
              <p className="text-sm text-muted-foreground">
                Ceci n&apos;est pas un journal vide : la requête a échoué.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              Réessayer
            </Button>
          </div>
        ) : !data || data.results.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center">
            <Eye className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              {hasFilters
                ? 'Aucune lecture ne correspond à ces filtres.'
                : 'Aucune lecture enregistrée.'}
            </p>
          </div>
        ) : (
          <>
            <TableElement>
              <TableHeader>
                <TableRow>
                  <TableHead>Quand</TableHead>
                  <TableHead>Qui</TableHead>
                  <TableHead>Quoi</TableHead>
                  <TableHead>Patient</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.results.map((ligne) => (
                  <TableRow key={ligne.id}>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {format(new Date(ligne.created_at), 'dd MMM yyyy HH:mm', {
                        locale: fr,
                      })}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="font-medium">
                        {ligne.user_email || 'Compte supprimé'}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {ligne.role}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      <Badge variant="outline">
                        {libelleObjet(ligne.object_type)}
                      </Badge>
                      <span className="ml-2 text-muted-foreground">
                        n° {ligne.object_id}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {nomPatient(ligne)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </TableElement>

            {totalPages > 1 && (
              <TablePagination
                totalPages={totalPages}
                currentPage={page}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>

      {data && !isError && (
        <p className="text-xs text-muted-foreground">
          {data.count} lecture{data.count > 1 ? 's' : ''} au total · en ajout
          seul : personne ne peut modifier ni effacer une ligne
        </p>
      )}
    </div>
  );
}
