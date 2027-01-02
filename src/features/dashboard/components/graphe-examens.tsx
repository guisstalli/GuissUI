import { CarteGraphique } from '@/components/ui/carte-graphique/carte-graphique';
import { COULEUR_SERIE } from '@/components/ui/carte-graphique/series';
import { LienExplorer } from '@/components/ui/lien-explorer/lien-explorer';
import { cn } from '@/lib/utils';
import { dateLongue, jourCourt } from '@/utils/dates-fr';

import type { ExamsLast7DaysItem } from '../types/schemas';

interface GrapheExamensProps {
  /** Sept jours, du plus ancien à aujourd'hui. */
  jours: ExamsLast7DaysItem[];
  /**
   * Effectif minimal affiché (réglage de la plateforme). Un nombre de 1 à
   * `plancher - 1` s'écrit « < 10 ». Absent : réglage inconnu, rien n'est
   * masqué ni deviné.
   */
  plancher?: number;
  /** Liste des examens, si la personne peut l'ouvrir. */
  hrefExamens?: string;
}

const examens = (n: number) => `${n} examen${n > 1 ? 's' : ''}`;

// Hachures : une valeur masquée n'est pas un zéro.
const HACHURES =
  'repeating-linear-gradient(45deg, var(--border-strong) 0 2px, transparent 2px 6px)';

/** Examens des 7 derniers jours : la valeur est écrite sur chaque barre. */
export function GrapheExamens({
  jours,
  plancher = 0,
  hrefExamens,
}: GrapheExamensProps) {
  const max = Math.max(1, ...jours.map(({ total }) => total));
  const dernier = jours.length - 1;
  const masque = (n: number) => n > 0 && n < plancher;
  const ecrire = (n: number) => (masque(n) ? `< ${plancher}` : String(n));
  const libelle = (date: string, i: number) => {
    if (i === dernier) return 'auj. (en cours)';
    const { nom, numero } = jourCourt(date);
    return `${nom} ${numero}`;
  };

  const total = jours.reduce((somme, jour) => somme + jour.total, 0);
  // Le jour en cours n'est pas fini : il ne concourt pas.
  const pic = jours
    .slice(0, -1)
    .reduce<ExamsLast7DaysItem | null>(
      (a, b) => (!a || b.total > a.total ? b : a),
      null,
    );
  const periode = jours.length
    ? `du ${dateLongue(jours[0].date)} au ${dateLongue(jours[dernier].date)}`
    : '';

  return (
    <CarteGraphique
      titre="Examens des 7 derniers jours"
      sousTitre={
        periode && `Tous sites · ${periode} · aujourd'hui en cours, en clair`
      }
      lien={
        hrefExamens && (
          <LienExplorer href={hrefExamens}>Voir les examens</LienExplorer>
        )
      }
      lecture={
        `${examens(total)} sur 7 jours, tous sites.` +
        (pic && pic.total > 0 && !masque(pic.total)
          ? ` Jour le plus chargé : ${dateLongue(pic.date)} (${examens(pic.total)}).`
          : '')
      }
      tableau={{
        colonnes: ['Jour', 'Examens'],
        lignes: jours.map(({ date, total: n }, i) => [
          libelle(date, i),
          ecrire(n),
        ]),
      }}
      vide={jours.length === 0 ? 'Aucune donnée.' : undefined}
    >
      <div
        role="img"
        aria-label={`Examens par jour, ${periode}. Les valeurs sont écrites au-dessus de chaque colonne et dans « Voir en tableau ».`}
        className="flex h-48 items-stretch gap-1 sm:gap-3"
      >
        {jours.map(({ date, total: n }, i) => (
          <div
            key={date}
            className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center"
          >
            <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-end border-b border-border-strong">
              <span
                className={cn(
                  'text-[13px] font-semibold tabular-nums leading-5',
                  (n === 0 || masque(n)) && 'text-muted-foreground',
                )}
              >
                {ecrire(n)}
              </span>
              <span
                className={cn(
                  'w-full max-w-11 rounded-t',
                  i === dernier && !masque(n) && 'opacity-45',
                )}
                style={
                  masque(n)
                    ? { height: 12, background: HACHURES }
                    : {
                        height: `${(n / max) * 82}%`,
                        backgroundColor: COULEUR_SERIE.adulte,
                      }
                }
              />
            </div>
            <span className="text-[11px] leading-4 text-muted-foreground">
              {libelle(date, i)}
            </span>
          </div>
        ))}
      </div>
    </CarteGraphique>
  );
}
