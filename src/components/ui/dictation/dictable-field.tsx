'use client';

import { Loader2, Mic, Square } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

import { Button } from '@/components/ui/button/button';
import { useDictation } from '@/hooks/use-dictation';
import type { DicteeChamp } from '@/lib/dictee/champs';
import { useDicteeConfig } from '@/lib/dictee/get-dictee-config';
import { transcribeDictee } from '@/lib/dictee/transcribe-dictee';
import { cn } from '@/utils/cn';

import { insertAtCursor } from './insert-at-cursor';

type DictableFieldProps = {
  /** Clé du champ clinique libre (liste fermée, miroir de l'API). */
  champ: DicteeChamp;
  /** Libellé lu par les lecteurs d'écran : « Dicter dans {label} ». */
  label: string;
  /** Un `<textarea>` ou un `<input type="text">` (au besoin dans un `FormControl`). */
  children: React.ReactNode;
  className?: string;
};

const WARNING_LABELS: Record<string, string> = {
  téléphone: 'un numéro de téléphone',
  email: 'une adresse e-mail',
  cni: "un numéro d'identité",
  permis: 'un numéro de permis',
};

function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * Ajoute un micro à un champ de texte libre CLINIQUE.
 *
 * Le bouton n'apparaît que si la dictée est activée, permise à ce compte et autorisée sur ce champ. Le texte rendu est inséré
 * au curseur, jamais à la place du contenu, et signalé « dicté, à relire » : rien n'est enregistré par la dictée elle-même.
 */
export function DictableField({
  champ,
  label,
  children,
  className,
}: DictableFieldProps) {
  const { data: config } = useDicteeConfig();
  const actif = Boolean(config?.disponible && config.champs.includes(champ));

  return (
    <div
      className={cn(
        'relative',
        actif && '[&_input]:pr-12 [&_textarea]:pr-12',
        className,
      )}
      data-dictable={champ}
    >
      {children}
      {actif && config ? (
        <DictationControl
          champ={champ}
          label={label}
          maxSeconds={config.duree_max_s}
        />
      ) : null}
    </div>
  );
}

function DictationControl({
  champ,
  label,
  maxSeconds,
}: {
  champ: DicteeChamp;
  label: string;
  maxSeconds: number;
}) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const statusId = useId();
  const [toReview, setToReview] = useState<string[] | null>(null);
  const [heardNothing, setHeardNothing] = useState(false);

  const dictation = useDictation({
    maxSeconds,
    transcribe: async (audio, dureeS) => {
      const { texte, avertissements } = await transcribeDictee({
        audio,
        champ,
        dureeS,
      });
      return { text: texte, warnings: avertissements };
    },
    onResult: ({ text, warnings }) => {
      const target = anchorRef.current?.parentElement?.querySelector<
        HTMLTextAreaElement | HTMLInputElement
      >('textarea, input[type="text"], input:not([type])');
      if (!text.trim()) {
        setHeardNothing(true);
        return;
      }
      if (!target) return;
      insertAtCursor(target, text.trim());
      setToReview(warnings);
    },
  });

  const { status, error, elapsed, start, stop, cancel } = dictation;
  const listening = status === 'listening';
  const busy = status === 'transcribing' || status === 'starting';

  // Échap abandonne la prise : rien n'est envoyé. Écouteur sur `window` en phase de capture, donc AVANT celui de Radix
  // (document) : sans cela Échap fermerait aussi la fenêtre qui contient le champ (ordonnance non enregistrée perdue).
  useEffect(() => {
    if (!listening) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      event.preventDefault();
      cancel();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listening, cancel]);

  let announcement = '';
  if (listening) announcement = 'Écoute en cours';
  else if (busy) announcement = 'Transcription en cours';
  else if (heardNothing) announcement = 'Aucune parole reconnue';
  else if (toReview) announcement = 'Texte inséré, à relire';
  else if (error) announcement = error.message;

  return (
    <>
      <span ref={anchorRef} hidden />
      <div className="absolute right-1.5 top-1.5 flex items-center gap-1">
        {listening ? (
          <>
            <span
              className="bg-destructive/10 flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium text-destructive"
              aria-hidden="true"
            >
              <span className="size-2 animate-pulse rounded-full bg-destructive" />
              {formatTime(elapsed)} / {formatTime(maxSeconds)}
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={cancel}
              aria-label={`Abandonner la dictée dans ${label}`}
            >
              Abandonner
            </Button>
          </>
        ) : null}
        <Button
          type="button"
          size="icon"
          variant={listening ? 'destructive' : 'outline'}
          className="size-11 md:size-8"
          disabled={busy}
          aria-pressed={listening}
          aria-describedby={statusId}
          aria-label={
            listening
              ? `Arrêter la dictée dans ${label}`
              : `Dicter dans ${label}`
          }
          onClick={() => {
            setToReview(null);
            setHeardNothing(false);
            if (listening) stop();
            else void start();
          }}
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : listening ? (
            <Square className="size-4" aria-hidden="true" />
          ) : (
            <Mic className="size-4" aria-hidden="true" />
          )}
        </Button>
      </div>
      <p id={statusId} role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {toReview ? (
        <ReviewNotice
          warnings={toReview}
          onReviewed={() => setToReview(null)}
        />
      ) : null}
      {heardNothing ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Aucune parole reconnue. Réessayez en parlant plus près du micro.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {error.message}
        </p>
      ) : null}
    </>
  );
}

function ReviewNotice({
  warnings,
  onReviewed,
}: {
  warnings: string[];
  onReviewed: () => void;
}) {
  const found = warnings.map((w) => WARNING_LABELS[w] ?? w);
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span className="rounded border border-dashed border-border px-1.5 py-0.5 font-medium">
        Dicté, à relire
      </span>
      {found.length > 0 ? (
        <span className="text-destructive">
          Le texte semble contenir {found.join(', ')} : retirez-le avant
          d&apos;enregistrer.
        </span>
      ) : null}
      <Button type="button" size="sm" variant="ghost" onClick={onReviewed}>
        Relu
      </Button>
    </div>
  );
}
