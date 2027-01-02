'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { LigneLien, ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { Segments } from '@/components/ui/segments/segments';
import { Skeleton } from '@/components/ui/skeleton';

import { useRelecturesSuggerees } from '../api/get-relectures-suggerees';
import {
  LIBELLES_LISTE,
  LISTES_RELECTURE,
  type ListeRelecture,
  type RelectureSuggeree,
} from '../types/schemas';
import { LIBELLES_TYPE, lienExamen } from '../utils/examen';

import { CarteListe } from './carte-liste';

const PAR_PAGE = 20;

const MANQUES: Record<string, string> = {
  lateralite: 'latéralité',
  precision: 'précision',
};

/** Ce qui manque ou reste à vérifier, tel que l'API le signale. */
function note({
  sans_cycloplegie,
  manque,
}: RelectureSuggeree): string | undefined {
  if (sans_cycloplegie) return 'Sans cycloplégie : à vérifier';
  if (manque?.length)
    return `Manque : ${manque.map((m) => MANQUES[m] ?? m).join(', ')}`;
  return undefined;
}

type RelecturesSuggereesProps = {
  /** Liste retenue (`null` : toutes). Portée par l'adresse, donc par la page. */
  liste: ListeRelecture | null;
  onListeChange: (liste: ListeRelecture | null) => void;
};

/** Examens sans diagnostic saisi qui remplissent un critère de relecture. */
export function RelecturesSuggerees({
  liste,
  onListeChange,
}: RelecturesSuggereesProps) {
  const { data, isLoading, isError, refetch, isFetching } =
    useRelecturesSuggerees();
  const [visibles, setVisibles] = useState(PAR_PAGE);

  const examens = data?.examens ?? [];
  const retenus = liste
    ? examens.filter(({ listes }) => listes.includes(liste))
    : examens;
  const options = [
    { valeur: 'toutes' as const, libelle: 'Toutes', compte: data?.total },
    ...LISTES_RELECTURE.map((valeur) => ({
      valeur,
      libelle: LIBELLES_LISTE[valeur],
      compte:
        data && examens.filter(({ listes }) => listes.includes(valeur)).length,
    })),
  ];

  return (
    <CarteListe
      titre="Relectures suggérées"
      sousTitre="Examens sans diagnostic saisi qui remplissent un critère de relecture · un examen une seule fois · 4 dernières semaines"
      unite="Examens"
      effectif={data?.total}
      pied={[
        'Rappel, pas une décision',
        'le diagnostic reste celui du médecin',
      ]}
    >
      <div className="overflow-x-auto">
        <Segments
          libelle="Listes de relectures suggérées"
          options={options}
          valeur={liste ?? 'toutes'}
          onChange={(valeur) => {
            setVisibles(PAR_PAGE);
            onListeChange(valeur === 'toutes' ? null : valeur);
          }}
        />
      </div>
      {isLoading ? (
        <Skeleton className="h-32" />
      ) : isError ? (
        <Bandeau
          ton="anormal"
          action={
            <Button
              variant="outline"
              size="sm"
              disabled={isFetching}
              onClick={() => refetch()}
            >
              Réessayer
            </Button>
          }
        >
          Impossible de charger les relectures suggérées. Ce n&apos;est pas une
          liste vide.
        </Bandeau>
      ) : retenus.length === 0 ? (
        <EtatVide>
          {liste
            ? 'Aucune relecture suggérée dans cette liste.'
            : 'Aucune relecture suggérée sur les 4 dernières semaines.'}
        </EtatVide>
      ) : (
        <>
          <ListeLignes aria-label="Relectures suggérées">
            {retenus.slice(0, visibles).map((examen) => (
              <li key={`${examen.type_examen}-${examen.examen_id}`}>
                <LigneLien
                  href={lienExamen(examen)}
                  chevron
                  className="sm:grid-cols-[130px_90px_minmax(0,1fr)]"
                >
                  <span className="font-semibold">
                    Dossier n° {examen.patient_id}
                  </span>
                  <span>
                    <Badge variant={examen.type_examen}>
                      {LIBELLES_TYPE[examen.type_examen]}
                    </Badge>
                  </span>
                  <span className="flex flex-wrap gap-1">
                    {examen.listes.map((cle) => (
                      <Badge key={cle} variant="alerte">
                        {LIBELLES_LISTE[cle]}
                      </Badge>
                    ))}
                    {note(examen) && (
                      <Badge variant="info">{note(examen)}</Badge>
                    )}
                  </span>
                </LigneLien>
              </li>
            ))}
          </ListeLignes>
          {retenus.length > visibles && (
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => setVisibles((n) => n + PAR_PAGE)}
            >
              Afficher les suivants ({retenus.length - visibles})
            </Button>
          )}
        </>
      )}
    </CarteListe>
  );
}
