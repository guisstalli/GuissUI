'use client';

import { ArrowDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

import type { ChatMessage } from '../../types';
import { enFiches } from '../../utils/fiches';

import { type EtapeEnCours, Fiche } from './fiche';

/** Marge sous laquelle on considère le lecteur « collé au bas » du carnet. */
const MARGE_DU_BAS_PX = 80;

type FilDuCarnetProps = {
  messages: ChatMessage[];
  enCours: boolean;
  etapes: EtapeEnCours[];
  conversationId?: number;
};

/** Les fiches, de la plus ancienne à la plus récente. */
export function FilDuCarnet({
  messages,
  enCours,
  etapes,
  conversationId,
}: FilDuCarnetProps) {
  const bas = useRef<HTMLDivElement>(null);
  const [colleEnBas, setColleEnBas] = useState(true);

  // Ne ramener en bas que qui y était déjà : sinon, remonter relire une
  // réponse pendant un calcul serait impossible.
  useEffect(() => {
    if (!colleEnBas) return;
    bas.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, enCours, colleEnBas]);

  const fiches = enFiches(messages);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <ScrollArea
        className="min-h-0 flex-1"
        onViewportScroll={({ currentTarget }) =>
          setColleEnBas(
            currentTarget.scrollHeight -
              currentTarget.scrollTop -
              currentTarget.clientHeight <=
              MARGE_DU_BAS_PX,
          )
        }
      >
        <div role="log" aria-live="polite" aria-label="Réponses">
          {fiches.map((fiche, index) => (
            <Fiche
              key={fiche.cle}
              fiche={fiche}
              conversationId={conversationId}
              etapes={
                enCours && index === fiches.length - 1 ? etapes : undefined
              }
            />
          ))}
          <div ref={bas} />
        </div>
      </ScrollArea>

      {!colleEnBas && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setColleEnBas(true)}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 shadow-md"
        >
          <ArrowDown className="mr-1.5 size-3.5" aria-hidden="true" />
          Revenir en bas
        </Button>
      )}
    </div>
  );
}
