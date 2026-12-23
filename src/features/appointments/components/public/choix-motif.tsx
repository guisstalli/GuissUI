import {
  EXAMEN_AUTRE,
  EXAMENS,
  MOTIF_LONGUEUR_MAX,
  RAISONS_VISITE,
} from '../../types/motifs';
import type { ChoixRdv } from '../../utils/demande-rdv';

interface ChoixMotifProps {
  choix: ChoixRdv;
  onChange: (partie: Partial<ChoixRdv>) => void;
}

export function ChoixMotif({ choix, onChange }: ChoixMotifProps) {
  return (
    <section aria-labelledby="question-motif" className="grid gap-[18px]">
      <h2 className="se h2" id="question-motif">
        Pourquoi venez-vous ?
      </h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-3">
        {RAISONS_VISITE.map(({ cle, titre, detail }) => (
          <button
            key={cle}
            type="button"
            className="choix"
            aria-pressed={choix.raison === cle}
            onClick={() => onChange({ raison: cle, examen: '', precision: '' })}
          >
            <strong>{titre}</strong>
            <span>{detail}</span>
          </button>
        ))}
      </div>
      {choix.raison === 'examen' ? (
        <div className="grid gap-2.5">
          <p className="lb" id="question-examen">
            Quel examen vous a-t-on demandé ?
          </p>
          <div
            role="group"
            aria-labelledby="question-examen"
            className="flex flex-wrap gap-2"
          >
            {EXAMENS.map(({ valeur, libelle }) => (
              <button
                key={valeur}
                type="button"
                className="pi"
                aria-pressed={choix.examen === valeur}
                onClick={() => onChange({ examen: valeur })}
              >
                {libelle}
              </button>
            ))}
          </div>
          {choix.examen === EXAMEN_AUTRE ? (
            <div className="ch mt-2">
              <label htmlFor="precision">Précisez l’examen</label>
              <input
                className="in"
                id="precision"
                autoComplete="off"
                maxLength={MOTIF_LONGUEUR_MAX}
                value={choix.precision}
                onChange={(evenement) =>
                  onChange({ precision: evenement.target.value })
                }
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
