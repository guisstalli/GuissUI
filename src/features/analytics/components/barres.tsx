import { estMasque, ecrire } from '../utils/ecriture';

export type Barre = {
  libelle: string;
  /** `null` : l'API a masqué la valeur, l'effectif est trop petit. */
  valeur: number | null;
  couleur?: string;
  /** Remplace la valeur écrite : « 12 sur 90 ». */
  texte?: string;
};

// Hachures : une valeur masquée n'est pas un zéro.
const HACHURES =
  'repeating-linear-gradient(45deg, var(--border-strong) 0 2px, transparent 2px 6px)';

/** `null` ou petit effectif : « < 10 ». */
export const ecrireBarre = (
  { valeur, texte }: Barre,
  plancher: number,
): string =>
  valeur === null ? `< ${plancher}` : (texte ?? ecrire(valeur, plancher));

/** Barres horizontales, la valeur écrite au bout. */
export function Barres({
  barres,
  plancher,
  description,
}: {
  barres: Barre[];
  plancher: number;
  /** Lu par un lecteur d'écran à la place du dessin. */
  description: string;
}) {
  const max = Math.max(1, ...barres.map(({ valeur }) => valeur ?? 0));
  return (
    <div
      role="img"
      aria-label={`${description}. Les valeurs sont écrites sur le dessin et dans « Voir en tableau ».`}
      className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-x-3 gap-y-2"
    >
      {barres.map((barre) => {
        const { libelle, valeur, couleur = 'var(--primary)' } = barre;
        const masquee = valeur === null || estMasque(valeur, plancher);
        return (
          <div key={libelle} className="contents">
            <span className="text-right text-xs text-text-secondary">
              {libelle}
            </span>
            <span className="flex items-center gap-2">
              <span
                className="h-5 shrink-0"
                style={
                  masquee
                    ? { width: 12, background: HACHURES }
                    : {
                        // Le reste de la ligne porte la valeur écrite.
                        width: `${(valeur / max) * 70}%`,
                        backgroundColor: couleur,
                      }
                }
              />
              <span
                className={
                  masquee || valeur === 0
                    ? 'whitespace-nowrap text-xs font-semibold tabular-nums text-muted-foreground'
                    : 'whitespace-nowrap text-xs font-semibold tabular-nums'
                }
              >
                {ecrireBarre(barre, plancher)}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
