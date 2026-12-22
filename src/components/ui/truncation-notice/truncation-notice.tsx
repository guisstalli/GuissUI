interface TruncationNoticeProps {
  /** Nombre d'éléments réellement chargés. */
  shown: number;
  /** `count` renvoyé par l'API (total côté serveur). */
  total: number | undefined;
}

/**
 * Signale qu'une liste non paginée est tronquée : « N premiers sur TOTAL ».
 * N'affiche rien quand tout est chargé.
 */
export function TruncationNotice({ shown, total }: TruncationNoticeProps) {
  if (total === undefined || total <= shown) return null;
  return (
    <p role="status" className="text-xs text-amber-700 dark:text-amber-400">
      {shown} premiers sur {total} : affinez la recherche ou les filtres pour
      voir les autres.
    </p>
  );
}
