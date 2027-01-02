export type Pied = { libelle: string; valeur: string };

/** Chiffres sous un graphique : moyenne, seuil, non renseigné. */
export function Pieds({ lignes }: { lignes: Pied[] }) {
  return (
    <dl className="mt-3 divide-y divide-border border-t border-border text-xs">
      {lignes.map(({ libelle, valeur }) => (
        <div key={libelle} className="flex justify-between gap-4 py-2">
          <dt className="text-muted-foreground">{libelle}</dt>
          <dd className="text-right font-semibold tabular-nums">{valeur}</dd>
        </div>
      ))}
    </dl>
  );
}
