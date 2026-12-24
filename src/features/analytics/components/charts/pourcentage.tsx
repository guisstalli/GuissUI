type PetitEffectifProps = {
  /** Seuil réglé côté serveur, joint par l'API au bloc masqué. */
  minSample?: number;
};

/** Mention affichée à la place des pourcentages que l'API a masqués. */
export const PetitEffectif = ({ minSample }: PetitEffectifProps) => (
  <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
    {minSample != null
      ? `moins de ${minSample} mesures`
      : 'effectif trop faible'}
  </span>
);

type PourcentageProps = PetitEffectifProps & {
  /** `null` : masqué par l'API car l'effectif est trop petit. Ce n'est pas un zéro. */
  valeur: number | null;
};

export const Pourcentage = ({ valeur, minSample }: PourcentageProps) =>
  valeur == null ? (
    <PetitEffectif minSample={minSample} />
  ) : (
    <>{`${valeur.toFixed(1)} %`}</>
  );
