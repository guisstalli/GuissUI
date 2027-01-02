'use client';

import { useEffect, useRef } from 'react';

import { cn } from '@/utils/cn';

import type { SourceDisplay } from '../../types';

const TITRES: Record<string, string> = {
  distribution_pct: 'Répartition (%)',
  symptom_distribution: 'Symptômes les plus fréquents',
  sex_distribution: 'Répartition par sexe',
  conclusion_distribution: 'Conclusions',
};

const titreDe = (cle: string) =>
  TITRES[cle] ??
  cle.replaceAll('_', ' ').replace(/^./, (lettre) => lettre.toUpperCase());

/**
 * Le détail du calcul, replié : une étape par lecture des données, avec ses
 * filtres, l'effectif et les répartitions que la réponse cite. Un renvoi « [n] »
 * du texte l'ouvre sur l'étape n.
 */
export function CommentCompte({
  sources,
  designee,
}: {
  sources: SourceDisplay[];
  designee: number | null;
}) {
  const repli = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (designee === null || !repli.current) return;
    repli.current.open = true;
    repli.current
      .querySelector(`[data-etape="${designee}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [designee]);

  if (sources.length === 0) return null;

  return (
    <details ref={repli} className="text-[13px] text-muted-foreground">
      <summary className="cible w-fit cursor-pointer font-medium hover:text-foreground">
        Comment j&apos;ai compté ({sources.length}{' '}
        {sources.length > 1 ? 'étapes' : 'étape'})
      </summary>
      <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5">
        {sources.map((source, index) => (
          <li
            key={`${source.tool}-${index}`}
            data-etape={index + 1}
            aria-current={designee === index + 1 || undefined}
            className={cn(
              'rounded px-1',
              designee === index + 1 && 'bg-info-subtle text-foreground',
            )}
          >
            <span className="font-medium text-foreground">{source.label}</span>
            {source.filters.map(({ label, value }) => (
              <span key={label}>{` · ${label} : ${value}`}</span>
            ))}
            {source.cell_count !== null && (
              <span>
                {` · sur ${source.cell_count.toLocaleString('fr-FR')} ${source.cell_count > 1 ? 'examens' : 'examen'}`}
              </span>
            )}
            {source.distributions?.map(({ cle, valeurs }) => (
              <table key={cle} className="my-1.5 tabular-nums">
                <caption className="text-left text-xs font-medium">
                  {titreDe(cle)}
                </caption>
                <tbody>
                  {valeurs.map(({ label, valeur }) => (
                    <tr key={label}>
                      <th
                        scope="row"
                        className="min-w-32 pr-6 text-left font-normal"
                      >
                        {label}
                      </th>
                      <td className="text-right font-semibold text-foreground">
                        {valeur.toLocaleString('fr-FR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </li>
        ))}
      </ol>
    </details>
  );
}
