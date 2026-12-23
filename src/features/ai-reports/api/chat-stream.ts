import { getSession } from 'next-auth/react';

import { DELAIS } from '@/config/delais';
import { env } from '@/config/env';
import { DelaiDepasseError, avecDelai } from '@/lib/delai';
import { messageLimite, secondesAvantReprise } from '@/utils/limite-debit';

import type { ChatResponse } from '../types';

type StreamEvent =
  | { type: 'start'; conversation_id: number }
  | { type: 'step'; index: number }
  | { type: 'tools'; index: number; tools: string[] }
  | { type: 'done'; payload: ChatResponse }
  | { type: 'error'; message: string };

type StreamChatInput = {
  question: string;
  filters?: Record<string, unknown>;
  conversation_id?: number;
  attachments?: File[];
  onEvent: (event: StreamEvent) => void;
  signal?: AbortSignal;
};

/**
 * Chat agentique en STREAMING (SSE via fetch). Émet les événements de
 * progression (start/step/tools) puis résout avec le payload `done` (même forme
 * que postChat). Lève sur `error` ou échec réseau — l'appelant peut alors se
 * rabattre sur le chat synchrone.
 */
export async function streamChat({
  question,
  filters,
  conversation_id,
  attachments,
  onEvent,
  signal,
}: StreamChatInput): Promise<ChatResponse> {
  const token = (await getSession())?.accessToken ?? null;
  const url = `${env.API_URL}/ai-reports/chat/stream/`;

  let body: BodyInit;
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  if (attachments && attachments.length > 0) {
    const form = new FormData();
    form.append('question', question);
    form.append('filters', JSON.stringify(filters ?? {}));
    if (conversation_id !== undefined) {
      form.append('conversation_id', String(conversation_id));
    }
    for (const f of attachments) form.append('attachments', f);
    body = form; // le navigateur pose le Content-Type multipart
  } else {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify({
      question,
      filters: filters ?? {},
      ...(conversation_id !== undefined ? { conversation_id } : {}),
    });
  }

  // Le délai porte sur chaque SILENCE du serveur, pas sur la réponse entière :
  // une longue réponse qui avance n'est jamais coupée. Le contrôleur vit
  // jusqu'à la fin de la lecture, qui suit l'arrivée des en-têtes.
  const controleur = new AbortController();
  const relayer = () => controleur.abort();
  if (signal?.aborted) relayer();
  signal?.addEventListener('abort', relayer, { once: true });
  const sansSilence = <T>(attente: () => Promise<T>): Promise<T> =>
    avecDelai(DELAIS.IA_MS, attente).catch((erreur) => {
      controleur.abort();
      // Le serveur travaille peut-être encore : `business` évite que l'appelant
      // se rabatte sur le chat synchrone et paie deux fois la même question.
      if (erreur instanceof DelaiDepasseError) {
        throw Object.assign(erreur, { business: true });
      }
      throw erreur;
    });

  const response = await sansSilence(() =>
    fetch(url, {
      method: 'POST',
      headers,
      body,
      credentials: 'include',
      signal: controleur.signal,
    }),
  );

  if (!response.ok || !response.body) {
    let msg = `Streaming indisponible (${response.status})`;
    if (
      response.status >= 400 &&
      response.status < 500 &&
      response.status !== 404 &&
      response.status !== 405
    ) {
      try {
        const payload = await response.json();
        msg = payload?.message || payload?.detail || msg;
        if (response.status === 429) {
          msg = messageLimite(
            secondesAvantReprise(response.headers.get('Retry-After'), msg),
          );
        }
      } catch {
        // corps non JSON
      }
      const err = new Error(msg) as Error & {
        business?: boolean;
        status?: number;
      };
      err.business = true;
      err.status = response.status;
      throw err;
    }
    throw new Error(msg);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let done: ChatResponse | null = null;
  let started = false;

  // Parse SSE : blocs séparés par une ligne vide, lignes `event:`/`data:`.
  const handleBlock = (block: string) => {
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
    }
    if (dataLines.length === 0) return;
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
    } catch {
      return;
    }
    if (eventName === 'done') {
      done = data as unknown as ChatResponse;
      onEvent({ type: 'done', payload: data as unknown as ChatResponse });
    } else if (eventName === 'error') {
      const errMsg =
        typeof data.message === 'string' && data.message
          ? data.message
          : 'Erreur du service IA.';
      onEvent({ type: 'error', message: errMsg });
      // Erreur MÉTIER (budget, quota, indisponibilité) émise par le backend :
      // à afficher telle quelle, PAS de repli synchrone (éviter un double run).
      const err = new Error(errMsg) as Error & {
        business?: boolean;
      };
      err.business = true;
      throw err;
    } else if (eventName === 'start') {
      started = true;
      onEvent({
        type: 'start',
        conversation_id: Number(data.conversation_id),
      });
    } else if (eventName === 'step') {
      onEvent({ type: 'step', index: Number(data.index) });
    } else if (eventName === 'tools') {
      onEvent({
        type: 'tools',
        index: Number(data.index),
        tools: Array.isArray(data.tools) ? (data.tools as string[]) : [],
      });
    }
  };

  try {
    for (;;) {
      const { value, done: streamDone } = await sansSilence(() =>
        reader.read(),
      );
      if (streamDone) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let sep: number;
      while ((sep = buffer.indexOf('\n\n')) !== -1) {
        const block = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);
        if (block.trim()) handleBlock(block);
      }
    }
    buffer += decoder.decode().replace(/\r\n/g, '\n');
    if (buffer.trim()) {
      handleBlock(buffer);
    }
  } finally {
    reader.releaseLock();
    signal?.removeEventListener('abort', relayer);
  }

  if (!done) {
    const err = new Error(
      'Flux interrompu avant la réponse finale.',
    ) as Error & {
      business?: boolean;
    };
    // Si le flux a déjà démarré côté backend, ne pas relancer postChat (évite double run LLM — P1-36/P1-65)
    if (started) err.business = true;
    throw err;
  }
  return done;
}
