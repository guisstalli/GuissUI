'use client';

import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/form/textarea';

const LONGUEUR_MAX = 2000;
const SEUIL_COMPTEUR = 1800;

/** La question et le bouton « Demander ». Entrée envoie, Maj+Entrée passe à la ligne. */
export function ChampQuestion({
  onDemander,
  occupe = false,
}: {
  onDemander: (question: string) => void;
  occupe?: boolean;
}) {
  const id = useId();
  const [question, setQuestion] = useState('');
  const [manque, setManque] = useState(false);

  const demander = () => {
    if (occupe) return;
    const texte = question.trim();
    if (!texte) {
      setManque(true);
      return;
    }
    onDemander(texte);
    setQuestion('');
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        demander();
      }}
    >
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="sr-only">
            Votre question
          </label>
          <Textarea
            id={id}
            rows={2}
            maxLength={LONGUEUR_MAX}
            value={question}
            disabled={occupe}
            placeholder="Posez une question sur les examens…"
            aria-invalid={manque}
            aria-describedby={manque ? `${id}-erreur` : undefined}
            className="max-h-40 resize-none"
            onChange={(event) => {
              setQuestion(event.target.value);
              setManque(false);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                demander();
              }
            }}
          />
        </div>
        <Button type="submit" className="h-11 px-5" disabled={occupe}>
          Demander
        </Button>
      </div>
      {manque && (
        <p
          id={`${id}-erreur`}
          role="alert"
          className="mt-1 text-[13px] text-danger"
        >
          Écrivez une question.
        </p>
      )}
      {question.length >= SEUIL_COMPTEUR && (
        <p className="mt-1 text-xs tabular-nums text-muted-foreground">
          {question.length}/{LONGUEUR_MAX} caractères
        </p>
      )}
    </form>
  );
}
