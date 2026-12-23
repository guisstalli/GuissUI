'use client';

import { Printer } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';

import { useAAppeler } from '../../api/get-a-appeler';
import type { PersonneAAppeler } from '../../types/centre';
import { EtatChargement } from '../etat-chargement';
import { EtatErreur } from '../etat-erreur';

import { AAppelerImpression } from './a-appeler-impression';
import { AAppelerLigne } from './a-appeler-ligne';

type Prevenue = { personne: PersonneAAppeler; position: number };

function titreListe(nombre: number): string {
  if (nombre === 0) return 'Tout le monde est prévenu';
  return nombre === 1
    ? '1 personne à appeler'
    : `${nombre} personnes à appeler`;
}

/**
 * Une personne prévenue sort de la liste du serveur. On la garde à sa place à
 * l'écran jusqu'au départ, pour pouvoir annuler un clic de trop.
 */
function lignesAffichees(
  serveur: PersonneAAppeler[],
  prevenues: Prevenue[],
): PersonneAAppeler[] {
  const lignes = serveur.filter(
    (p) => !prevenues.some(({ personne }) => personne.id === p.id),
  );
  [...prevenues]
    .sort((a, b) => a.position - b.position)
    .forEach(({ personne, position }) => lignes.splice(position, 0, personne));
  return lignes;
}

export function AAppelerListe() {
  const { data, isPending, isError, isFetching, refetch } = useAAppeler();
  const [prevenues, setPrevenues] = useState<Prevenue[]>([]);

  if (isPending) {
    return <EtatChargement libelle="Chargement des personnes à appeler" />;
  }
  if (!data) {
    return (
      <EtatErreur
        message="La liste des personnes à appeler n’a pas pu être chargée."
        onReessayer={() => void refetch()}
        enCours={isFetching}
      />
    );
  }

  const noter = (personne: PersonneAAppeler, position: number) =>
    setPrevenues((actuelles) => {
      const autres = actuelles.filter((p) => p.personne.id !== personne.id);
      return personne.resultat === 'prevenu'
        ? [...autres, { personne, position }]
        : autres;
    });

  const lignes = lignesAffichees(data.results, prevenues);
  const nonAffichees = data.count - data.results.length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-lg font-semibold">{titreListe(data.count)}</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {data.count === 0
              ? 'Aucun appel à passer pour le moment.'
              : 'Le message n’est pas arrivé. Un appel évite un déplacement pour rien.'}
          </p>
        </div>
        {data.results.length > 0 && (
          <Button
            variant="outline"
            className="h-10"
            onClick={() => window.print()}
          >
            <Printer className="size-4" aria-hidden="true" />
            Imprimer la liste
          </Button>
        )}
      </div>
      {isError && (
        <p
          role="alert"
          className="border-t bg-warning-subtle px-6 py-3 text-[13px] text-amber-900 dark:text-amber-200"
        >
          La liste n’a pas pu être mise à jour. Elle date peut-être un peu.{' '}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => void refetch()}
          >
            Réessayer
          </button>
        </p>
      )}
      <ul>
        {lignes.map((personne, position) => (
          <AAppelerLigne
            key={personne.id}
            personne={personne}
            position={position}
            onResultat={noter}
          />
        ))}
      </ul>
      {nonAffichees > 0 && (
        <p className="border-t px-6 py-3 text-[13px] text-muted-foreground">
          {`Encore ${nonAffichees} à afficher, quand celles-ci seront prévenues.`}
        </p>
      )}
      <AAppelerImpression personnes={data.results} />
    </div>
  );
}
