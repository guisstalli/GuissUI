'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { LigneLien, ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { Skeleton } from '@/components/ui/skeleton';

import { useAOrienter } from '../api/get-a-orienter';
import type { PersonneAOrienter } from '../types/schemas';
import { LIBELLES_TYPE, jourEcrit, lienExamen } from '../utils/examen';

import { CarteListe } from './carte-liste';

const PAR_PAGE = 20;

// Libellés de l'API (StadeBasseVision) : ce que « 0 » veut dire.
const STADES: Record<string, string> = {
  cld: 'compte les doigts',
  vblm: 'voit bouger la main',
  pl_plus: 'perçoit la lumière',
  pl_moins: 'ne perçoit pas la lumière',
};

const acuite = ({ acuite_meilleur_oeil, stade }: PersonneAOrienter) =>
  acuite_meilleur_oeil === 0
    ? `0${stade ? ` · ${STADES[stade] ?? stade}` : ''}`
    : `${String(acuite_meilleur_oeil).replace('.', ',')}/10`;

/** Personnes dont le meilleur œil est sous le seuil, la pire vue d'abord. */
export function AOrienter() {
  const { data, isLoading, isError, refetch, isFetching } = useAOrienter();
  const [visibles, setVisibles] = useState(PAR_PAGE);

  const personnes = data?.results ?? [];
  // L'API rend 200 personnes au plus : dire ce qui n'est pas affiché.
  const nonRendues = data ? data.count - personnes.length : 0;

  return (
    <CarteListe
      titre="À orienter"
      sousTitre={
        <>
          Déficience visuelle CIM ≥ 1 : meilleur œil sous{' '}
          {data ? `${data.seuil_dixiemes}/10` : 'le seuil'} avec la meilleure
          correction (OMS, CIM-10 H54) · tous publics, conducteurs compris · 4
          dernières semaines
        </>
      }
      // Une ligne par personne, pas par examen : l'API garde son plus récent.
      unite="Personnes"
      effectif={data?.count}
      pied={["Délai et lieu d'orientation", 'pas encore décidés']}
    >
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
          Impossible de charger les personnes à orienter. Ce n&apos;est pas une
          liste vide.
        </Bandeau>
      ) : personnes.length === 0 ? (
        <EtatVide>
          Aucune personne à orienter sur les 4 dernières semaines.
        </EtatVide>
      ) : (
        <>
          <ListeLignes aria-label="Personnes à orienter">
            {personnes.slice(0, visibles).map((personne) => (
              <li key={personne.patient_id}>
                <LigneLien
                  href={lienExamen(personne)}
                  chevron
                  className="sm:grid-cols-[130px_90px_200px_minmax(0,1fr)]"
                >
                  <span className="font-semibold">
                    Dossier n° {personne.patient_id}
                  </span>
                  <span>
                    <Badge variant={personne.type_examen}>
                      {LIBELLES_TYPE[personne.type_examen]}
                    </Badge>
                  </span>
                  <span className="text-[13px] tabular-nums text-muted-foreground">
                    {personne.site && `${personne.site} · `}
                    {jourEcrit(personne.date_examen)}
                  </span>
                  <span className="flex flex-wrap items-center gap-2 text-[13px]">
                    Meilleur œil : {acuite(personne)}
                    {personne.stade_non_renseigne && (
                      <Badge variant="danger">Stade non renseigné</Badge>
                    )}
                  </span>
                </LigneLien>
              </li>
            ))}
          </ListeLignes>
          {personnes.length > visibles ? (
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => setVisibles((n) => n + PAR_PAGE)}
            >
              Afficher les suivants ({personnes.length - visibles})
            </Button>
          ) : (
            nonRendues > 0 && (
              <p className="text-[13px] text-muted-foreground">
                {nonRendues} autres personnes ne sont pas affichées ici.
              </p>
            )
          )}
        </>
      )}
    </CarteListe>
  );
}
