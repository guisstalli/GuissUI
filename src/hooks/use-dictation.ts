import { useCallback, useEffect, useRef, useState } from 'react';

export type DictationStatus = 'idle' | 'listening' | 'transcribing' | 'error';

export type DictationErrorKind =
  | 'unsupported'
  | 'denied'
  | 'no-microphone'
  | 'failed';

export type DictationError = { kind: DictationErrorKind; message: string };

export type DictationResult = { text: string; warnings: string[] };

type UseDictationOptions = {
  /** Durée maximale d'une prise, en secondes (réglage serveur) : l'enregistrement s'arrête seul. */
  maxSeconds: number;
  /** Envoie l'audio et rend le texte. N'est PAS appelé si la prise est annulée. */
  transcribe: (audio: Blob, durationS: number) => Promise<DictationResult>;
  onResult: (result: DictationResult) => void;
};

const ERRORS: Record<Exclude<DictationErrorKind, 'failed'>, string> = {
  unsupported: "Ce navigateur ne permet pas d'enregistrer la voix.",
  denied:
    'Le micro est bloqué pour ce site. Autorisez-le dans les réglages du navigateur (icône de cadenas), puis réessayez.',
  'no-microphone': 'Aucun micro détecté sur cet appareil.',
};

// Messages techniques de l'api-client, sans valeur pour la personne.
const GENERIC_MESSAGES = new Set(['Forbidden', 'Unauthorized']);

const PREFERRED_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  if (typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
  return PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

function toError(error: unknown): DictationError {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return { kind: 'denied', message: ERRORS.denied };
  }
  if (name === 'NotFoundError') {
    return { kind: 'no-microphone', message: ERRORS['no-microphone'] };
  }
  return { kind: 'failed', message: ERRORS.unsupported };
}

/**
 * Machine à états de la dictée : repos, écoute, transcription, erreur.
 *
 * L'audio reste en mémoire : jamais écrit, jamais conservé. Annuler (ou démonter le composant) coupe le micro et jette la prise
 * SANS rien envoyer. La transcription n'écrit rien dans le dossier : `onResult` reçoit du texte que l'appelant insère.
 */
export function useDictation({
  maxSeconds,
  transcribe,
  onResult,
}: UseDictationOptions) {
  const [status, setStatus] = useState<DictationStatus>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<DictationError | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const cancelledRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  // Les rappels les plus récents, sans recréer `start`.
  const transcribeRef = useRef(transcribe);
  const onResultRef = useRef(onResult);
  useEffect(() => {
    transcribeRef.current = transcribe;
    onResultRef.current = onResult;
  });

  const release = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const finish = useCallback(
    async (mimeType: string) => {
      release();
      if (cancelledRef.current || !mountedRef.current) return;
      const audio = new Blob(chunksRef.current, { type: mimeType });
      chunksRef.current = [];
      const durationS = Math.max(
        0.1,
        (Date.now() - startedAtRef.current) / 1000,
      );
      setStatus('transcribing');
      try {
        const result = await transcribeRef.current(audio, durationS);
        if (!mountedRef.current || cancelledRef.current) return;
        setStatus('idle');
        onResultRef.current(result);
      } catch (e) {
        if (!mountedRef.current || cancelledRef.current) return;
        setError({
          kind: 'failed',
          message:
            e instanceof Error && e.message && !GENERIC_MESSAGES.has(e.message)
              ? e.message
              : "La transcription a échoué. Votre texte n'a pas été modifié.",
        });
        setStatus('error');
      }
    },
    [release],
  );

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }, []);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    release();
    chunksRef.current = [];
    setStatus('idle');
    setElapsed(0);
  }, [release]);

  const start = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError({ kind: 'unsupported', message: ERRORS.unsupported });
      setStatus('error');
      return;
    }
    setError(null);
    cancelledRef.current = false;
    try {
      // Réduction de bruit : cour d'école, campagne en plein air, ventilateur.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true,
        },
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        void finish(recorder.mimeType || mimeType || 'audio/webm');
      };
      startedAtRef.current = Date.now();
      recorder.start();
      setElapsed(0);
      setStatus('listening');
      timerRef.current = setInterval(() => {
        const seconds = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setElapsed(seconds);
        if (seconds >= maxSeconds) stop();
      }, 250);
    } catch (e) {
      release();
      setError(toError(e));
      setStatus('error');
    }
  }, [finish, maxSeconds, release, stop]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelledRef.current = true;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      release();
    };
  }, [release]);

  return { status, elapsed, error, start, stop, cancel };
}
