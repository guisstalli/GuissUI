import type { AnalyticsVisualAcuity, UniteAcuite } from '../../types/types';

import { Effectif } from './effectif';

type AcuiteSansCorrectionProps = {
  resume: NonNullable<AnalyticsVisualAcuity['uncorrected_best_eye']>;
  unite?: UniteAcuite;
};

/**
 * Second indicateur d'acuité (C19, Pre R2) : la « température » de la
 * population, sans correction, au meilleur œil, une valeur par patient (dernier examen) ou par examen.
 */
export const AcuiteSansCorrection = ({
  resume,
  unite = 'examen',
}: AcuiteSansCorrectionProps) => (
  <div className="bg-muted/50 mt-4 rounded-md p-3 text-xs">
    <div className="mb-1 font-medium text-foreground">
      Sans correction, meilleur œil
    </div>
    <div className="flex justify-between">
      <span className="text-muted-foreground">Moyenne (LogMAR)</span>
      <span className="font-medium">
        {resume.av_logmar_decimal != null
          ? `${resume.av_logmar_decimal.toFixed(1)} / 10`
          : 'N/A'}
      </span>
    </div>
    <div className="flex justify-between">
      <span className="text-muted-foreground">&lt; 3/10</span>
      <span>
        {resume.pct_av_less_than_3 != null && (
          <span className="font-medium">{resume.pct_av_less_than_3} % </span>
        )}
        <Effectif
          count={resume.count_av_less_than_3}
          total={resume.sample_size}
          unit={unite}
        />
      </span>
    </div>
  </div>
);
