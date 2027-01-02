'use client';

import { ClipboardCheck } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { LigneLien, ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { PuceFiltre } from '@/components/ui/puce-filtre/puce-filtre';
import { Skeleton } from '@/components/ui/skeleton';
import { TablePagination } from '@/components/ui/table/pagination';

import { useARelire } from '../api/get-a-relire';
import { useARelireComptes } from '../api/get-a-relire-comptes';
import { LIBELLES_MOTIF, MOTIFS, type Motif } from '../types/schemas';
import {
  LIBELLES_TYPE,
  jourEcrit,
  lienExamen,
  nomPatient,
} from '../utils/examen';

import { CarteListe } from './carte-liste';

const PAR_PAGE = 20;

type ListeARelireProps = {
  /** Motif retenu (null = tous). Porté par l'URL, donc par la page. */
  motif: Motif | null;
  onMotifChange: (motif: Motif | null) => void;
  page: number;
  onPageChange: (page: number) => void;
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
    <CarteListe
      titre="Examens à relire"
      sousTitre="Mesures sans conclusion, signalements, drapeaux rouges jamais ouverts, conclusions à valider ou à viser · toutes les dates"
      unite="Examens"
      effectif={comptes?.total ?? (motif ? undefined : data?.count)}
      pied={[
        'Rappel, pas une décision',
        'le diagnostic reste celui du médecin',
      ]}
    >
      {/* Boutons bascule et non onglets : il n'y a qu'une liste, filtrée, et
          pas de panneaux distincts à associer. */}
      <div
        role="group"
        aria-label="Filtrer par motif de relecture"
        className="flex flex-wrap gap-2"
      >
        {onglets.map(({ cle, titre }) => (
          <PuceFiltre
            key={cle ?? 'toutes'}
            actif={cle === motif}
            onClick={() => onMotifChange(cle)}
          >
            {titre}
            {effectif(cle) !== null && (
              <span className="tabular-nums text-muted-foreground">
                {effectif(cle)}
              </span>
            )}
          </PuceFiltre>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-32" />
      ) : isError ? (
        /* Un échec ne doit pas se lire « rien à relire » : ce serait rassurer
           à tort sur une liste qui porte des drapeaux rouges. */
        <Bandeau
          ton="anormal"
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              Réessayer
            </Button>
          }
        >
          Impossible de charger la liste. Ce n&apos;est pas une liste vide.
        </Bandeau>
      ) : !data || data.results.length === 0 ? (
        <EtatVide icone={ClipboardCheck}>
          {motif
            ? 'Aucun examen à relire pour ce motif.'
            : 'Aucun examen à relire.'}
        </EtatVide>
      ) : (
        <>
          <ListeLignes aria-label="Examens à relire">
            {data.results.map((ligne) => (
              <li key={`${ligne.type_examen}-${ligne.examen_id}`}>
                <LigneLien
                  href={lienExamen(ligne)}
                  chevron
                  className="sm:grid-cols-[minmax(0,1fr)_90px_200px] lg:grid-cols-[180px_90px_200px_minmax(0,1fr)]"
                >
                  <span className="font-semibold">
                    {nomPatient(ligne) || `Dossier n° ${ligne.patient_id}`}
                  </span>
                  <span>
                    <Badge variant={ligne.type_examen}>
                      {LIBELLES_TYPE[ligne.type_examen]}
                    </Badge>
                  </span>
                  <span className="text-[13px] tabular-nums text-muted-foreground">
                    {ligne.site_nom && `${ligne.site_nom} · `}
                    {jourEcrit(ligne.date)}
                  </span>
                  <span className="flex flex-wrap gap-1 sm:col-span-full lg:col-span-1">
                    {ligne.motifs.map((m) => (
                      <Badge
                        key={m}
                        variant={m === 'drapeau_rouge' ? 'danger' : 'alerte'}
                      >
                        {libelle(m)}
                      </Badge>
                    ))}
                  </span>
                </LigneLien>
              </li>
            ))}
          </ListeLignes>

          {totalPages > 1 && (
            <TablePagination
              totalPages={totalPages}
              currentPage={page}
              onPageChange={onPageChange}
            />
          )}
        </>
      )}

      <p className="text-xs text-muted-foreground">
        Les drapeaux rouges sont la leucocorie ou un reflet anormal chez
        l&apos;enfant, le haut risque de glaucome et un champ visuel déficitaire
        ; une baisse d&apos;acuité seule n&apos;en est pas un.
      </p>
    </CarteListe>
  );
}
