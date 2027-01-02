import type { ReactNode } from 'react';

import { CarteGraphique } from '@/components/ui/carte-graphique/carte-graphique';

import { ecrire, estMasque, part } from '../utils/ecriture';

import { raisonDuVide } from './carte-barres';
import { Pieds, type Pied } from './pieds';

interface CarteAnneauProps {
  titre: string;
  sousTitre?: ReactNode;
  unite: string;
  parts: { libelle: string; valeur: number; couleur: string }[];
  plancher: number;
  pieds?: Pied[];
  lien?: ReactNode;
  className?: string;
}

/**
 * Répartition en anneau. Une part sous le plancher se déduirait des autres :
 * l'anneau n'est alors pas dessiné.
 */
export function CarteAnneau({
  titre,
  sousTitre,
  unite,
  parts,
  plancher,
  pieds,
  lien,
  className,
}: CarteAnneauProps) {
  const total = parts.reduce((somme, { valeur }) => somme + valeur, 0);
  const tropPetit = parts.some(({ valeur }) => estMasque(valeur, plancher));
  const arcs = parts.map((arc, i) => ({
    ...arc,
    longueur: total ? (100 * arc.valeur) / total : 0,
    debut: total
      ? (100 * parts.slice(0, i).reduce((s, { valeur }) => s + valeur, 0)) /
        total
      : 0,
  }));

  return (
    <CarteGraphique
      titre={titre}
      sousTitre={sousTitre}
      effectif={{ valeur: ecrire(total, plancher), unite }}
      lien={lien}
      tableau={{
        colonnes: ['Catégorie', 'Effectif', 'Part'],
        lignes: parts.map(({ libelle, valeur }) => [
          libelle,
          ecrire(valeur, plancher),
          part(valeur, total, plancher),
        ]),
      }}
      vide={
        raisonDuVide(total, plancher) ??
        (tropPetit
          ? `Pas assez de mesures par classe (moins de ${plancher}).`
          : undefined)
      }
      className={className}
    >
      <div className="flex flex-col items-center gap-3">
        <svg
          viewBox="0 0 180 180"
          className="size-44"
          role="img"
          aria-label={`${titre}. Les valeurs sont écrites dessous et dans « Voir en tableau ».`}
        >
          <g transform="rotate(-90 90 90)">
            {arcs.map(({ libelle, couleur, longueur, debut }) => (
              <circle
                key={libelle}
                cx="90"
                cy="90"
                r="75"
                fill="none"
                stroke={couleur}
                strokeWidth="22"
                pathLength="100"
                strokeDasharray={`${longueur} ${100 - longueur}`}
                strokeDashoffset={-debut}
              />
            ))}
          </g>
          <text
            x="90"
            y="92"
            textAnchor="middle"
            className="fill-foreground text-[22px] font-bold"
          >
            {ecrire(total, plancher)}
          </text>
          <text
            x="90"
            y="110"
            textAnchor="middle"
            className="fill-muted-foreground text-[11px]"
          >
            {unite}
          </text>
        </svg>
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs text-text-secondary">
          {parts.map(({ libelle, valeur, couleur }) => (
            <li key={libelle} className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: couleur }}
                aria-hidden="true"
              />
              {libelle}{' '}
              <strong className="tabular-nums text-foreground">
                {ecrire(valeur, plancher)}
              </strong>{' '}
              <span className="tabular-nums text-muted-foreground">
                {part(valeur, total, plancher)}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {pieds && <Pieds lignes={pieds} />}
    </CarteGraphique>
  );
}
