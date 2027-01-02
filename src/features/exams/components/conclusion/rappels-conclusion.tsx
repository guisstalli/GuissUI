'use client';

import { type FormEvent, useId, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form/input';
import { Label } from '@/components/ui/form/label';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';

import { type Rappel, useRepondreRappel } from '../../api/rappels';
import type { TypeExamen } from '../../api/valider-conclusion';

interface RappelsConclusionProps {
  type: TypeExamen;
  examId: number;
  rappels: Rappel[];
}

function UnRappel({
  type,
  examId,
  rappel,
}: Omit<RappelsConclusionProps, 'rappels'> & { rappel: Rappel }) {
  const idMotif = useId();
  const { mutate, isPending } = useRepondreRappel();
  // « Changer » rouvre la question ; la réponse gardée ne change qu'à l'envoi.
  const [enReponse, setEnReponse] = useState(rappel.reponse === null);
  const [ecarte, setEcarte] = useState(false);
  const [motif, setMotif] = useState(rappel.motif ?? '');

  const repondre = (decision: 'confirme' | 'ecarte') =>
    mutate(
      {
        type,
        examId,
        code: rappel.code,
        decision,
        ...(decision === 'ecarte' && { motif: motif.trim() }),
      },
      {
        onSuccess: () => {
          setEnReponse(false);
          setEcarte(false);
        },
      },
    );

  const envoyerMotif = (evenement: FormEvent) => {
    evenement.preventDefault();
    if (motif.trim()) repondre('ecarte');
  };

  return (
    <li className="space-y-2 rounded-lg border border-border bg-surface-muted px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 basis-60 text-sm">
          {rappel.libelle}
        </span>
        {enReponse ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => repondre('confirme')}
            >
              Confirmer
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-expanded={ecarte}
              disabled={isPending}
              onClick={() => setEcarte(true)}
            >
              Écarter
            </Button>
          </>
        ) : (
          <>
            <Badge variant={rappel.reponse === 'ecarte' ? 'neutre' : 'succes'}>
              {rappel.reponse === 'ecarte' ? 'Écarté' : 'Confirmé'}
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEnReponse(true)}
            >
              Changer
            </Button>
          </>
        )}
      </div>
      {!enReponse && rappel.reponse === 'ecarte' && rappel.motif && (
        <p className="text-[13px] text-muted-foreground">
          Motif : {rappel.motif}
        </p>
      )}
      {enReponse && ecarte && (
        <form
          onSubmit={envoyerMotif}
          className="flex flex-wrap items-end gap-2"
        >
          <div className="min-w-0 flex-1 basis-60 space-y-1.5">
            <Label htmlFor={idMotif}>Motif de l’écart</Label>
            <Input
              id={idMotif}
              required
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            variant="outline"
            disabled={isPending || !motif.trim()}
          >
            Écarter avec ce motif
          </Button>
        </form>
      )}
    </li>
  );
}

/** Rappels calculés par l'API quand aucun diagnostic n'est enregistré. */
export function RappelsConclusion({
  type,
  examId,
  rappels,
}: RappelsConclusionProps) {
  if (rappels.length === 0) return null;
  return (
    <div className="space-y-2">
      <LibelleSection>Rappels</LibelleSection>
      <ul className="space-y-2">
        {rappels.map((rappel) => (
          <UnRappel
            // La réponse enregistrée repart d'un état propre.
            key={`${rappel.code}-${rappel.reponse}-${rappel.motif}`}
            type={type}
            examId={examId}
            rappel={rappel}
          />
        ))}
      </ul>
    </div>
  );
}
