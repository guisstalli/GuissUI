import { Mic } from 'lucide-react';

import { libelleDicteeChamp } from '@/lib/dictee/champs';

type DicteeNonRelueNoticeProps = {
  /** Champs que l'API renvoie comme dictés puis enregistrés sans relecture (`dictee_non_relue`). */
  champs: readonly string[] | undefined;
};

/** Mention de lecture « dicté non relu » (décision D19). Muette quand rien n'est à signaler ; ne bloque rien. */
export function DicteeNonRelueNotice({ champs }: DicteeNonRelueNoticeProps) {
  if (!champs || champs.length === 0) return null;
  return (
    <p
      role="status"
      className="flex items-start gap-2 border-b bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
    >
      <Mic className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>
        <strong>Dicté non relu</strong> :{' '}
        {champs.map(libelleDicteeChamp).join(', ')}
      </span>
    </p>
  );
}
