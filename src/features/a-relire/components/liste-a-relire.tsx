'use client';

import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ClipboardCheck, TriangleAlert } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { cn } from '@/utils/cn';

import { useARelire } from '../api/get-a-relire';
import { useARelireComptes } from '../api/get-a-relire-comptes';
import {
  LIBELLES_MOTIF,
  MOTIFS,
  type LigneARelire,
  type Motif,
} from '../types/schemas';

const PAR_PAGE = 20;

type ListeARelireProps = {
  /** Motif retenu (null = les trois). Porté par l'URL, donc par la page. */
  motif: Motif | null;
  onMotifChange: (motif: Motif | null) => void;
  page: number;
  onPageChange: (page: number) => void;
};

const lienExamen = (ligne: LigneARelire) =>
  ligne.type_examen === 'enfant'
    ? `/exams/child/${ligne.examen_id}`
    : `/exams/adult/${ligne.examen_id}`;

const formaterJour = (jour: string) => {
  // Construite en LOCAL : `new Date('2026-12-15')` serait lue en UTC.
  const [annee, mois, quantieme] = jour.split('-').map(Number);
  if (!annee || !mois || !quantieme) return jour;
  return format(new Date(annee, mois - 1, quantieme), 'dd MMM yyyy', {
    locale: fr,
  });
};

/**
 * Examens « à relire » du médecin (D21).
 *
 * Plusieurs motifs, une seule liste : un examen cumulant deux motifs n'apparaît
 * qu'une fois, avec ses deux pastilles. Le diagnostic reste celui du médecin :
 * cette liste rappelle, elle ne décide de rien.
 */
export function ListeARelire({
  motif,
  onMotifChange,
  page,
  onPageChange,
}: ListeARelireProps) {
  const { data, isLoading, isError, refetch, isFetching } = useARelire({
    ...(motif && { motif }),
    limit: PAR_PAGE,
    offset: (page - 1) * PAR_PAGE,
  });
  // Les effectifs par motif viennent de la vue d'ensemble : ils restent
  // exacts quand on filtre la liste.
  const { data: comptes } = useARelireComptes();

  const totalPages = data ? Math.ceil(data.count / PAR_PAGE) : 1;
  const libelle = (m: Motif) => comptes?.libelles?.[m] ?? LIBELLES_MOTIF[m];
  const effectif = (m: Motif | null) =>
    comptes ? (m === null ? comptes.total : (comptes.par_motif[m] ?? 0)) : null;

  const onglets: { cle: Motif | null; titre: string }[] = [
    { cle: null, titre: 'Toutes' },
    ...MOTIFS.map((m) => ({ cle: m, titre: libelle(m) })),
  ];

  return (
    <div className="space-y-4">
      {/* Boutons bascule et non onglets : il n'y a qu'une liste, filtrée, et
          pas de panneaux distincts à associer (role="tab" annoncerait une
          navigation clavier par flèches qui n'existe pas). */}
      <div
        role="group"
        aria-label="Filtrer par motif de relecture"
        className="flex flex-wrap gap-2"
      >
        {onglets.map(({ cle, titre }) => {
          const actif = cle === motif;
          const n = effectif(cle);
          return (
            <button
              key={cle ?? 'toutes'}
              type="button"
              aria-pressed={actif}
              onClick={() => onMotifChange(cle)}
              className={cn(
                'flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition-colors',
                actif
                  ? 'border-primary bg-primary/10 font-medium text-primary'
                  : 'border-input hover:bg-accent',
              )}
            >
              {titre}
              {n !== null && (
                <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">
                  {n}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-lg border">
        {isLoading ? (
          <div className="flex justify-center p-10">
            <Spinner />
          </div>
        ) : isError ? (
          /* Un échec ne doit pas se lire « rien à relire » : ce serait
             rassurer à tort sur une liste qui porte des drapeaux rouges. */
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <TriangleAlert
              className="size-8 text-destructive"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">Impossible de charger la liste</p>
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
            <ClipboardCheck
              className="size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">
              {motif
                ? 'Aucun examen à relire pour ce motif.'
                : 'Aucun examen à relire.'}
            </p>
          </div>
        ) : (
          <>
            <TableElement>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Examen</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Motifs</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.results.map((ligne) => (
                  <TableRow key={`${ligne.type_examen}-${ligne.examen_id}`}>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formaterJour(ligne.date)}
                    </TableCell>
                    <TableCell className="text-sm">
                      <Link
                        href={lienExamen(ligne)}
                        className="font-medium text-primary hover:underline"
                      >
                        {ligne.numero_examen
                          ? `Examen ${ligne.numero_examen}`
                          : `Examen n° ${ligne.examen_id}`}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        {ligne.type_examen === 'enfant' ? 'Enfant' : 'Adulte'}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      <Link
                        href={`/patients/${ligne.patient_id}`}
                        className="hover:underline"
                      >
                        Dossier n° {ligne.patient_id}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {ligne.motifs.map((m) => (
                          <Badge
                            key={m}
                            variant={
                              m === 'drapeau_rouge' ? 'destructive' : 'outline'
                            }
                          >
                            {libelle(m)}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </TableElement>

            {totalPages > 1 && (
              <TablePagination
                totalPages={totalPages}
                currentPage={page}
                onPageChange={onPageChange}
              />
            )}
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Rappel, pas une décision : le diagnostic reste celui du médecin. Les
        drapeaux rouges sont la leucocorie ou un reflet anormal chez
        l&apos;enfant, le haut risque de glaucome et un champ visuel déficitaire
        ; une baisse d&apos;acuité seule n&apos;en est pas un.
      </p>
    </div>
  );
}
