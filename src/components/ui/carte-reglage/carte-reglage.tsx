import { type ReactNode, useId } from 'react';

import { cn } from '@/lib/utils';

/**
 * Sur un `<fieldset disabled>` : en lecture seule, les valeurs restent lisibles
 * au lieu de s'effacer à moitié comme un champ indisponible.
 */
export const classeLectureSeule =
  '[&_:disabled]:!cursor-default [&_:disabled]:!opacity-100 [&_:is(input,select,textarea):disabled]:bg-surface-subtle';

interface CarteReglageProps {
  titre: string;
  sousTitre?: ReactNode;
  /** À droite du titre : « Lecture seule », un compteur… */
  etiquette?: ReactNode;
  /** Bouton d'enregistrement, dans une bande en bas de la carte. */
  pied?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Carte d'un groupe de réglages : titre, phrase d'aide, champs. */
export function CarteReglage({
  titre,
  sousTitre,
  etiquette,
  pied,
  className,
  children,
}: CarteReglageProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn(
        'overflow-hidden rounded-xl border border-border bg-card shadow-sm',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-3 px-4 pt-4 sm:px-5">
        <div className="min-w-0 flex-1">
          <h2 id={id} className="text-base font-semibold">
            {titre}
          </h2>
          {sousTitre && (
            <p className="text-[13px] text-muted-foreground">{sousTitre}</p>
          )}
        </div>
        {etiquette}
      </div>
      <div className="p-4 sm:px-5">{children}</div>
      {pied && (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border bg-surface-subtle px-4 py-3 sm:px-5">
          {pied}
        </div>
      )}
    </section>
  );
}
