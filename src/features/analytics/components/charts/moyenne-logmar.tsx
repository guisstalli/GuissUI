type MoyenneLogmarProps = {
  titre: string;
  decimal?: number | null;
  logmar?: number | null;
  zeros?: number;
  /** Acuités à 0 laissées hors de la moyenne faute de valeur (à toujours citer). */
  exclus?: number;
  /** Moyenne des dixièmes, affichée si l'API ne renvoie pas encore le LogMAR. */
  repli?: number | null;
  /** « œil » (défaut) ou « examen » quand l'acuité est comptée au meilleur œil. */
  unit?: 'œil' | 'examen' | 'patient';
};

const PLURIEL = {
  œil: 'yeux',
  examen: 'examens',
  patient: 'patients',
} as const;

/**
 * Moyenne d'acuité en LogMAR, ramenée en dixièmes (C17) : la moyenne des
 * dixièmes écrase les basses acuités. Une acuité de 0 y prend la valeur
 * des paramètres cliniques (administrable, modifiable) ; leur nombre est affiché
 * à côté, sans valeur codée en dur ici.
 */
export const MoyenneLogmar = ({
  titre,
  decimal,
  logmar,
  zeros,
  exclus,
  repli,
  unit = 'œil',
}: MoyenneLogmarProps) => {
  const valeur =
    decimal != null
      ? `${decimal.toFixed(1)} / 10`
      : repli != null
        ? `${repli.toFixed(2)} / 10`
        : 'N/A';

  return (
    <div className="mt-4 border-t pt-4 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">{titre}</span>
        <span className="text-lg font-bold">{valeur}</span>
      </div>
      {(logmar != null || !!zeros) && (
        <p className="text-xs text-muted-foreground">
          {logmar != null
            ? `LogMAR moyen ${logmar.toFixed(2)}`
            : 'LogMAR moyen non calculable'}
          {zeros
            ? ` · ${zeros} ${zeros > 1 ? PLURIEL[unit] : unit} à 0${
                exclus
                  ? `, dont ${exclus} hors de la moyenne (aucune valeur réglée)`
                  : ' (valeur des paramètres cliniques)'
              }`
            : ''}
        </p>
      )}
    </div>
  );
};
