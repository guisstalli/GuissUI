'use client';

import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Flag, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { TablePagination } from '@/components/ui/table/pagination';
import { cn } from '@/utils/cn';

import { useCloturerSignalement } from '../api/cloturer-signalement';
import { useSignalements, type Sens } from '../api/get-signalements';
import {
  LIBELLES_PROFIL,
  LIBELLES_STATUT,
  LIBELLES_TYPE_EXAMEN,
  profilSchema,
  STATUTS,
  type Signalement,
  type Statut,
} from '../types/schemas';

const PAR_PAGE = 10;

const SENS: { cle: Sens; titre: string }[] = [
  { cle: 'recus', titre: 'Reçus' },
  { cle: 'emis', titre: 'Émis' },
];

const lienExamen = (s: Signalement) =>
  s.type_examen === 'enfant'
    ? `/exams/child/${s.examen_id}`
    : `/exams/adult/${s.examen_id}`;

const libelleProfil = (code: string) => {
  const analyse = profilSchema.safeParse(code);
  return analyse.success ? LIBELLES_PROFIL[analyse.data] : code;
};

/** Qui est prévenu : la personne précise, sinon son profil. */
const destinataireDe = (s: Signalement) =>
  s.destinataire?.nom ?? libelleProfil(s.profil_destinataire);

const formaterQuand = (iso: string) =>
  format(new Date(iso), 'dd MMM yyyy HH:mm', { locale: fr });

type LigneProps = { signalement: Signalement; sens: Sens };

function LigneSignalement({ signalement: s, sens }: LigneProps) {
  const cloture = useCloturerSignalement();
  const ouvert = s.statut === 'ouvert';
  // Les boutons se répètent d'une ligne à l'autre : on les rattache à
  // l'examen concerné pour qu'un lecteur d'écran sache lequel il clôt.
  const idExamen = useId();

  return (
    <li className="flex flex-wrap items-start gap-3 border-b p-4 last:border-b-0">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            id={idExamen}
            href={lienExamen(s)}
            className="text-sm font-medium text-primary hover:underline"
          >
            {LIBELLES_TYPE_EXAMEN[s.type_examen]} n° {s.examen_id}
          </Link>
          <Badge variant={ouvert ? 'default' : 'secondary'}>
            {LIBELLES_STATUT[s.statut]}
          </Badge>
        </div>
        {s.message && <p className="text-sm">{s.message}</p>}
        <p className="text-xs text-muted-foreground">
          {sens === 'recus'
            ? `De ${s.auteur?.nom ?? 'un compte supprimé'}`
            : `À ${destinataireDe(s)}`}{' '}
          · {formaterQuand(s.created)}
          {s.traite_le && s.traite_par
            ? ` · clos par ${s.traite_par.nom} le ${formaterQuand(s.traite_le)}`
            : ''}
        </p>
      </div>
      {ouvert && (
        <div className="flex gap-2">
          {sens === 'recus' && (
            <Button
              size="sm"
              aria-describedby={idExamen}
              disabled={cloture.isPending}
              onClick={() =>
                cloture.mutate({ signalementId: s.id, action: 'traiter' })
              }
            >
              Marquer comme traité
            </Button>
          )}
          {sens === 'emis' && (
            <Button
              size="sm"
              variant="outline"
              aria-describedby={idExamen}
              disabled={cloture.isPending}
              onClick={() =>
                cloture.mutate({ signalementId: s.id, action: 'annuler' })
              }
            >
              Annuler
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * Mes signalements, reçus ou émis.
 *
 * Chacun ne lit que ce qui lui est adressé ou ce qu'il a émis, quel que soit
 * son droit d'en émettre : un technicien destinataire voit sa file même sans
 * pouvoir signaler lui-même.
 */
export function ListeSignalements() {
  const [sens, setSens] = useState<Sens>('recus');
  const [statut, setStatut] = useState<Statut | ''>('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch, isFetching } = useSignalements({
    sens,
    ...(statut && { statut }),
    limit: PAR_PAGE,
    offset: (page - 1) * PAR_PAGE,
  });
  const totalPages = data ? Math.ceil(data.count / PAR_PAGE) : 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        {/* Boutons bascule : une seule liste filtrée, pas d'onglets à panneaux. */}
        <div
          role="group"
          aria-label="Sens des signalements"
          className="flex gap-2"
        >
          {SENS.map(({ cle, titre }) => (
            <button
              key={cle}
              type="button"
              aria-pressed={sens === cle}
              onClick={() => {
                setSens(cle);
                setPage(1);
              }}
              className={cn(
                'rounded-md border px-3 py-1.5 text-sm transition-colors',
                sens === cle
                  ? 'border-primary bg-primary/10 font-medium text-primary'
                  : 'border-input hover:bg-accent',
              )}
            >
              {titre}
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Statut
          <select
            value={statut}
            onChange={(e) => {
              setStatut(e.target.value as Statut | '');
              setPage(1);
            }}
            className="focus:ring-ring/50 flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm outline-none focus:border-ring focus:ring"
          >
            <option value="">Tous les statuts</option>
            {STATUTS.map((st) => (
              <option key={st} value={st}>
                {LIBELLES_STATUT[st]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-lg border">
        {isLoading ? (
          <div className="flex justify-center p-10">
            <Spinner />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <TriangleAlert
              className="size-8 text-destructive"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">
                Impossible de charger les signalements
              </p>
              <p className="text-sm text-muted-foreground">
                Ceci n&apos;est pas une liste vide : la requête a échoué.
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
            <Flag className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              {sens === 'recus'
                ? 'Aucun signalement reçu.'
                : 'Aucun signalement émis.'}
            </p>
          </div>
        ) : (
          <>
            <ul>
              {data.results.map((s) => (
                <LigneSignalement key={s.id} signalement={s} sens={sens} />
              ))}
            </ul>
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
    </div>
  );
}
