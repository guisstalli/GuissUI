import { DELAIS } from '@/config/delais';
import { api } from '@/lib/api-client';

import type { ChatResponse } from '../types';

type ChatInput = {
  question: string;
  filters?: Record<string, unknown>;
  conversation_id?: number;
  signal?: AbortSignal;
};

/**
 * Question à l'assistant sans flux (`POST /ai-reports/chat/`) : le secours de
 * `streamChat`. Jusqu'à une minute, plusieurs lectures de données s'enchaînant.
 * Le 429 reste silencieux : l'écran l'affiche à la place de la réponse.
 */
export const postChat = ({
  question,
  filters,
  conversation_id,
  signal,
}: ChatInput): Promise<ChatResponse> =>
  api.post(
    '/ai-reports/chat/',
    {
      question,
      filters: filters ?? {},
      ...(conversation_id !== undefined ? { conversation_id } : {}),
    },
    { silentStatusCodes: [429], signal, delaiMs: DELAIS.IA_MS },
  );
