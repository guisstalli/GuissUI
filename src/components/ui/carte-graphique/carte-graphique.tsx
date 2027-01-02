import { useId, type ReactNode } from 'react';

import { PhraseLecture } from '@/components/ui/phrase-lecture/phrase-lecture';
import { cn } from '@/lib/utils';

import { TableauGraphique, type DonneesTableau } from './tableau-graphique';

interface CarteGraphiqueProps {
  titre: string;
  sousTitre?: ReactNode;
  /** À droite du titre : « Effectif 128 examens ». */
  effectif?: { valeur: number | string; unite?: string };
  /** Lien vers les dossiers derrière le graphique. */
  lien?: ReactNode;
  legende?: ReadonlyArray<{ libelle: string; couleur: string }>;
  /** Le graphique. Lui donner une hauteur fixe. */
  children: ReactNode;
  /** Une phrase sous le graphique. */
  lecture?: ReactNode;
  /** Obligatoire : chaque graphique se lit aussi en tableau. */
  tableau: DonneesTableau;
  /**
   * Remplace le graphique et son tableau quand il n'y a rien à montrer :
   * « Moins de 10 mesures sur cette période. »
   */
  vide?: ReactNode;
  className?: string;
}

/** Carte d'un graphique, avec ses valeurs sous « Voir en tableau ». */
export function CarteGraphique({
  titre,
  sousTitre,
  effectif,
  lien,
  legende,
  children,
  lecture,
  tableau,
  vide,
  className,
}: CarteGraphiqueProps) {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm sm:px-6',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="text-sm font-semibold">
            {titre}
          </h2>
          {sousTitre && (
            <p className="mt-0.5 text-xs text-muted-foreground">{sousTitre}</p>
          )}
          {lien && <div className="mt-1.5">{lien}</div>}
        </div>
        {effectif && (
          <p className="shrink-0 text-right text-xs text-muted-foreground">
            Effectif{' '}
            <strong className="block text-lg font-bold tabular-nums leading-6 text-foreground">
              {effectif.valeur}
            </strong>{' '}
            {effectif.unite}
          </p>
        )}
      </div>

      {vide ? (
        <div className="flex min-h-44 items-center justify-center rounded-lg border border-dashed border-border bg-surface-muted p-4 text-center text-[13px] text-muted-foreground">
          {vide}
        </div>
      ) : (
        <>
          {legende && legende.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-text-secondary">
              {legende.map(({ libelle, couleur }) => (
                <li key={libelle} className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: couleur }}
                    aria-hidden="true"
                  />
                  {libelle}
                </li>
              ))}
            </ul>
          )}
          <div className="min-h-0">{children}</div>
          {lecture && <PhraseLecture>{lecture}</PhraseLecture>}
          <TableauGraphique {...tableau} />
        </>
      )}
    </section>
  );
}
