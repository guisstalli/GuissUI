import { getSession } from 'next-auth/react';

import { DELAIS } from '@/config/delais';
import { env } from '@/config/env';
import { DelaiDepasseError, avecDelai } from '@/lib/delai';

import { messageLimite, secondesAvantReprise } from './limite-debit';

/** Échec HTTP d'un téléchargement : le statut permet un message adapté. */
export class DownloadError extends Error {
  constructor(
    public readonly status: number,
    message = `Échec du téléchargement (${status})`,
  ) {
    super(message);
    this.name = 'DownloadError';
  }
}

/** Message d'un téléchargement raté : la cause quand l'utilisateur peut agir dessus. */
export function messageEchecPdf(erreur: unknown, defaut: string): string {
  const causeUtile =
    erreur instanceof DelaiDepasseError ||
    (erreur instanceof DownloadError && erreur.status === 429);
  return causeUtile ? erreur.message : defaut;
}

export async function downloadPdf(
  apiPath: string,
  filename: string,
  options: { method?: 'GET' | 'POST'; body?: unknown } = {},
): Promise<void> {
  const session = await getSession();
  const { method = 'GET', body } = options;

  const blob = await avecDelai(DELAIS.PDF_MS, async (signal) => {
    const response = await fetch(`${env.API_URL}${apiPath}`, {
      method,
      signal,
      headers: {
        Accept: 'application/pdf, */*',
        ...(session?.accessToken
          ? { Authorization: `Bearer ${session.accessToken}` }
          : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'include',
    });

    if (!response.ok) {
      throw new DownloadError(
        response.status,
        response.status === 429
          ? messageLimite(
              secondesAvantReprise(
                response.headers.get('Retry-After'),
                await response.text(),
              ),
            )
          : undefined,
      );
    }

    return response.blob();
  });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  // Ancre dans le DOM et libération différée : Firefox/Safari annulent sinon le téléchargement.
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
}
