import { heureCourte } from '@/components/ui/affiche/affiche';

interface ChoixHeureProps {
  /** Heures libres « HH:MM » ; `undefined` pendant la lecture. */
  heures: string[] | undefined;
  heure: string;
  enErreur: boolean;
  onHeure: (heure: string) => void;
  onReessayer: () => void;
}

const MIDI = '12:00';

export function ChoixHeure({
  heures,
  heure,
  enErreur,
  onHeure,
  onReessayer,
}: ChoixHeureProps) {
  const moments = [
    { titre: 'Matin', liste: heures?.filter((h) => h < MIDI) ?? [] },
    { titre: 'Après-midi', liste: heures?.filter((h) => h >= MIDI) ?? [] },
  ].filter(({ liste }) => liste.length > 0);

  return (
    <section aria-labelledby="question-heure" className="grid gap-[18px]">
      <h2 className="se h2" id="question-heure">
        À quelle heure ?
      </h2>
      {enErreur ? (
        <div className="pile" role="alert" style={{ gap: 14 }}>
          <p className="alerte">
            Les heures libres n’ont pas pu être chargées.
          </p>
          <button type="button" className="bt s m" onClick={onReessayer}>
            Réessayer
          </button>
        </div>
      ) : null}
      {!heures && !enErreur ? (
        <div
          className="attente h-11"
          role="status"
          aria-label="Chargement des heures"
        />
      ) : null}
      {heures?.length === 0 ? (
        <p className="mu">Il n’y a plus d’heure libre ce jour-là.</p>
      ) : null}
      {moments.map(({ titre, liste }) => (
        <div key={titre} className="grid gap-2.5">
          <p className="lb" id={`moment-${titre}`}>
            {titre}
          </p>
          <div
            role="group"
            aria-labelledby={`moment-${titre}`}
            className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2"
          >
            {liste.map((h) => (
              <button
                key={h}
                type="button"
                className="pi justify-center"
                style={{ padding: '0 8px' }}
                aria-pressed={heure === h}
                onClick={() => onHeure(h)}
              >
                {heureCourte(h)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
