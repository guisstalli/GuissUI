import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface DonneesTableau {
  /** La première colonne nomme la ligne, les autres portent les valeurs. */
  colonnes: readonly string[];
  /**
   * Une valeur `null` ou `undefined` s'affiche « — », dit « indisponible ».
   * Un effectif masqué à l'écran doit l'être aussi ici (« < 10 »).
   */
  lignes: ReadonlyArray<ReadonlyArray<ReactNode>>;
}

interface TableauGraphiqueProps extends DonneesTableau {
  className?: string;
}

/** « Voir en tableau » : les valeurs du graphique, lisibles sans le voir. */
export function TableauGraphique({
  colonnes,
  lignes,
  className,
}: TableauGraphiqueProps) {
  return (
    <details className={cn('text-xs', className)}>
      <summary className="w-fit cursor-pointer rounded text-text-secondary hover:text-foreground">
        Voir en tableau
      </summary>
      <div className="mt-1.5 overflow-x-auto">
        <table className="w-full text-[13px] tabular-nums">
          <thead>
            <tr>
              {colonnes.map((colonne, i) => (
                <th
                  key={colonne}
                  scope="col"
                  className={cn(
                    'px-2 py-1 text-left font-medium text-muted-foreground',
                    i > 0 && 'text-right',
                  )}
                >
                  {colonne}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map((ligne, i) => (
              <tr key={i} className="border-t border-border">
                {ligne.map((cellule, j) =>
                  j === 0 ? (
                    <th
                      key={j}
                      scope="row"
                      className="px-2 py-1 text-left font-normal"
                    >
                      {cellule}
                    </th>
                  ) : (
                    <td key={j} className="px-2 py-1 text-right">
                      {cellule ?? (
                        <>
                          <span aria-hidden="true">—</span>
                          <span className="sr-only">indisponible</span>
                        </>
                      )}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
