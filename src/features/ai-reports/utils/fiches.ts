import type { FicheDuCarnet } from '../components/carnet/fiche';
import type { ChatMessage } from '../types';

/** Range le fil en fiches : chaque question, puis la réponse qui la suit. */
export function enFiches(messages: ChatMessage[]): FicheDuCarnet[] {
  const fiches: FicheDuCarnet[] = [];
  for (const message of messages) {
    const derniere = fiches.at(-1);
    if (message.role === 'user') {
      fiches.push({
        cle: message.id,
        question: message.content,
        posee: message.timestamp,
      });
    } else if (derniere) {
      derniere.reponse = message;
    }
  }
  return fiches;
}
