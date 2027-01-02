import type { LigneResume } from '../../utils/resume-conclusion';

import { classeLibelleSection } from './styles';

/** Conclusion d'un examen terminé, en lecture. */
export function ResumeConclusion({ lignes }: { lignes: LigneResume[] }) {
  return (
    <dl className="border-t border-border">
      {lignes.map(({ nom, valeurs }) => (
        <div
          key={nom}
          className="grid gap-1 border-b border-border py-3 md:grid-cols-[200px_minmax(0,1fr)] md:gap-6"
        >
          <dt className={classeLibelleSection}>{nom}</dt>
          {/* Une valeur par ligne ; les retours à la ligne saisis sont gardés. */}
          <dd className="min-w-0 whitespace-pre-line break-words text-sm">
            {valeurs.join('\n')}
          </dd>
        </div>
      ))}
    </dl>
  );
}
