import type { ReactNode } from 'react';

import { CarteGraphique } from '@/components/ui/carte-graphique/carte-graphique';
import type { DonneesTableau } from '@/components/ui/carte-graphique/tableau-graphique';

import { ecrire, estMasque } from '../utils/ecriture';

import { Barres, ecrireBarre, type Barre } from './barres';
import { Pieds, type Pied } from './pieds';

interface CarteBarresProps {
  titre: string;
  sousTitre?: ReactNode;
  effectif: number;
  unite: string;
  barres: Barre[];
  plancher: number;
  colonnes?: readonly [string, string];
  /** Tableau plus complet que le dessin. */
  tableau?: DonneesTableau;
  pieds?: Pied[];
  lien?: ReactNode;
  /** Pourquoi il n'y a rien à montrer, si ce n'est pas le petit effectif. */
  vide?: string;
  className?: string;
}

/** Ce qu'on écrit quand l'effectif ne permet pas de dessiner. */
export const raisonDuVide = (effectif: number, plancher: number) => {
  if (effectif === 0) return 'Aucune mesure sur ce périmètre.';
  return effectif < plancher
    ? `Pas assez de mesures (moins de ${plancher}).`
    : undefined;
};

/** La plus grande barre, ou rien si elle est masquée ou à égalité. */
function phrase(barres: Barre[], plancher: number): string | undefined {
  const [premiere, seconde] = barres
    .filter(({ valeur }) => valeur !== null && !estMasque(valeur, plancher))
    .sort((a, b) => (b.valeur ?? 0) - (a.valeur ?? 0));
  if (barres.length < 2 || !premiere?.valeur) return undefined;
  return (
    `Le plus fréquent : ${premiere.libelle}, ${ecrireBarre(premiere, plancher)}` +
    (seconde?.valeur === premiere.valeur
      ? ` (à égalité avec ${seconde.libelle}).`
      : '.')
  );
}

/** Carte d'un graphique en barres : effectif, phrase, tableau et pied. */
export function CarteBarres({
  titre,
  sousTitre,
  effectif,
  unite,
  barres,
  plancher,
  colonnes = ['Catégorie', 'Valeur'],
  tableau,
  pieds,
  lien,
  vide,
  className,
}: CarteBarresProps) {
  return (
    <CarteGraphique
      titre={titre}
      sousTitre={sousTitre}
      effectif={{ valeur: ecrire(effectif, plancher), unite }}
      lien={lien}
      lecture={phrase(barres, plancher)}
      tableau={
        tableau ?? {
          colonnes,
          lignes: barres.map((barre) => [
            barre.libelle,
            ecrireBarre(barre, plancher),
          ]),
        }
      }
      vide={vide ?? raisonDuVide(effectif, plancher)}
      className={className}
    >
      <Barres barres={barres} plancher={plancher} description={titre} />
      {pieds && <Pieds lignes={pieds} />}
    </CarteGraphique>
  );
}
