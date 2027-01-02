'use client';

import { Check, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { useExportMessageTable } from '../../api/export-message-table';
import type { ChatMessage, SourceDisplay } from '../../types';
import { lierCitations } from '../../utils/citations';
import { perimetreDesSources } from '../../utils/perimetre';
import { MarkdownContent } from '../markdown-content';

import { useCitationComponents } from './citation-marker';
import { CommentCompte } from './comment-compte';
import { classePilule } from './pilule';
import { RapportDemande } from './rapport-demande';

/** Une étape du calcul, telle que le serveur l'annonce pendant la réponse. */
export type EtapeEnCours = {
  index: number;
  outils: string[];
  terminee: boolean;
};

/** Une question et sa réponse. `reponse` manque tant que le calcul court. */
export type FicheDuCarnet = {
  cle: string;
  question: string;
  posee: number;
  reponse?: ChatMessage;
};

const FORMATS = [
  { id: 'xlsx', libelle: 'Excel' },
  { id: 'csv', libelle: 'CSV' },
] as const;

/** L'heure seule le jour même, précédée de la date ensuite. */
const momentDeLaFiche = (instant: number) => {
  const date = new Date(instant);
  const heure = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return date.toDateString() === new Date().toDateString()
    ? heure
    : `${date.toLocaleDateString('fr-FR')} · ${heure}`;
};

function Copier({ texte }: { texte: string }) {
  const [copie, setCopie] = useState(false);
  const minuterie = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(minuterie.current), []);

  return (
    <>
      <button
        type="button"
        className={classePilule}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(texte);
            setCopie(true);
            clearTimeout(minuterie.current);
            minuterie.current = setTimeout(() => setCopie(false), 3000);
          } catch {
            // Presse-papiers refusé par le navigateur : le texte reste à l'écran.
          }
        }}
      >
        Copier
      </button>
      <span role="status" className="text-[13px] text-success">
        {copie && 'Copié'}
      </span>
    </>
  );
}

function Exporter({
  conversationId,
  messageId,
}: {
  conversationId: number;
  messageId: number;
}) {
  const exportation = useExportMessageTable();
  return (
    <>
      {FORMATS.map(({ id, libelle }) => (
        <button
          key={id}
          type="button"
          disabled={exportation.isPending}
          aria-label={`Exporter en ${libelle}`}
          className={classePilule}
          onClick={() =>
            exportation.mutate({ conversationId, messageId, format: id })
          }
        >
          {libelle}
        </button>
      ))}
    </>
  );
}

export function Etapes({ etapes }: { etapes: EtapeEnCours[] }) {
  const vues = etapes.length
    ? etapes
    : [{ index: 0, outils: [], terminee: false }];
  return (
    <ol aria-label="Étapes du calcul" className="flex flex-col gap-1">
      {vues.map(({ index, outils, terminee }) => (
        <li
          key={index}
          className="flex items-center gap-2 text-[13px] text-muted-foreground"
        >
          {terminee ? (
            <Check className="size-3.5 text-success" aria-hidden="true" />
          ) : (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          )}
          {outils.length > 0 ? 'Lecture des données' : 'Analyse de la question'}
        </li>
      ))}
    </ol>
  );
}

function Reponse({
  message,
  conversationId,
}: {
  message: ChatMessage;
  conversationId?: number;
}) {
  const sources: SourceDisplay[] = message.sources_display ?? [];
  const [sourceDesignee, setSourceDesignee] = useState<number | null>(null);
  const designer = useCallback((numero: number) => {
    // Désigner deux fois la même source doit y ramener deux fois.
    setSourceDesignee(null);
    requestAnimationFrame(() => setSourceDesignee(numero));
  }, []);
  const composants = useCitationComponents(designer);

  // Seules les réponses déjà enregistrées (identifiant du serveur) s'exportent.
  const messageId = /^\d+$/.test(message.id) ? Number(message.id) : null;
  const perimetre = perimetreDesSources(sources);

  return (
    <>
      <MarkdownContent
        content={lierCitations(message.content)}
        components={composants}
        className="max-w-[68ch] text-foreground"
      />
      {perimetre && (
        <p className="text-xs text-muted-foreground">{perimetre}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {message.content.trim() && <Copier texte={message.content} />}
        {sources.length > 0 &&
          conversationId !== undefined &&
          messageId !== null && (
            <Exporter conversationId={conversationId} messageId={messageId} />
          )}
      </div>
      {message.artifacts?.map((rapport) => (
        <RapportDemande key={rapport.report_id} rapport={rapport} />
      ))}
      <CommentCompte sources={sources} designee={sourceDesignee} />
    </>
  );
}

/** Une fiche du carnet : l'heure, la question en titre, la réponse. */
export function Fiche({
  fiche,
  conversationId,
  etapes,
}: {
  fiche: FicheDuCarnet;
  conversationId?: number;
  etapes?: EtapeEnCours[];
}) {
  const titre = useId();
  const { question, posee, reponse } = fiche;

  return (
    <article
      aria-labelledby={titre}
      className="flex flex-col gap-2 border-t border-border py-5 first:border-t-0"
    >
      <p className="text-[11px] font-semibold tabular-nums tracking-[.06em] text-muted-foreground">
        {momentDeLaFiche(posee)}
      </p>
      <h3
        id={titre}
        className="whitespace-pre-wrap break-words text-[15px] font-semibold leading-[22px]"
      >
        {question}
      </h3>
      {!reponse && etapes && <Etapes etapes={etapes} />}
      {reponse?.isError && (
        <p
          role="alert"
          className="rounded-lg border-l-[3px] border-l-danger bg-danger-subtle px-3 py-2 text-[13px] font-medium text-danger"
        >
          {reponse.content}
        </p>
      )}
      {reponse && !reponse.isError && (
        <Reponse message={reponse} conversationId={conversationId} />
      )}
    </article>
  );
}
