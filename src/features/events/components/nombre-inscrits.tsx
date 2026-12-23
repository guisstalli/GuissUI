'use client';

import { useEventStats } from '../api/get-inscriptions';

function phraseInscrits(nombre: number): string {
  if (nombre === 0) return 'Personne n’est inscrit pour l’instant.';
  return nombre === 1
    ? '1 inscrit est concerné.'
    : `${nombre} inscrits sont concernés.`;
}

/** Combien de personnes une décision touche, à lire avant de confirmer. */
export function NombreInscrits({ eventId }: { eventId: number }) {
  const { data: stats, isError } = useEventStats(eventId);
  return (
    <p role="status" className="text-sm font-semibold">
      {stats && phraseInscrits(stats.inscrits)}
      {!stats &&
        (isError
          ? 'Le nombre d’inscrits n’a pas pu être lu.'
          : 'Lecture du nombre d’inscrits…')}
    </p>
  );
}
