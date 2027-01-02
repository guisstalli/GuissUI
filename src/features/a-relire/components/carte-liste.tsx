import { useId, type ReactNode } from 'react';

type CarteListeProps = {
  titre: string;
  sousTitre: ReactNode;
  /** Ce que compte l'effectif : « Examens », « Personnes ». */
  unite: string;
  /** `undefined` tant qu'il n'est pas connu : jamais un zéro de substitution. */
  effectif: number | undefined;
  /** Pied de carte : un rappel, puis ce qu'il faut en retenir. */
  pied: readonly [string, string];
  children: ReactNode;
};

/** Carte d'une liste d'examens : titre, effectif, contenu, rappel. */
export function CarteListe({
  titre,
  sousTitre,
  unite,
  effectif,
  pied,
  children,
}: CarteListeProps) {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm sm:px-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id={id} className="text-base font-semibold">
            {titre}
          </h2>
          <p className="mt-0.5 max-w-[80ch] text-xs text-muted-foreground">
            {sousTitre}
          </p>
        </div>
        <p className="shrink-0 text-right text-xs text-muted-foreground">
          {unite}{' '}
          <strong className="block text-lg font-bold tabular-nums leading-6 text-foreground">
            {effectif ?? (
              <>
                <span aria-hidden="true">—</span>
                <span className="sr-only">pas encore connu</span>
              </>
            )}
          </strong>
        </p>
      </div>
      {children}
      <p className="flex flex-wrap justify-between gap-x-4 border-t border-border pt-3 text-[13px] text-muted-foreground">
        {pied[0]}
        <strong className="font-semibold text-foreground">{pied[1]}</strong>
      </p>
    </section>
  );
}
