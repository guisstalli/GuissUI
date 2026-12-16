import { getSession } from 'next-auth/react';

import { env } from '@/config/env';

/** Échec HTTP d'un téléchargement : le statut permet un message adapté. */
export class DownloadError extends Error {
  constructor(public readonly status: number) {
    super(`Échec du téléchargement (${status})`);
    this.name = 'DownloadError';
  }
}

export async function downloadPdf(
  apiPath: string,
  filename: string,
  options: { method?: 'GET' | 'POST'; body?: unknown } = {},
): Promise<void> {
  const session = await getSession();
  const { method = 'GET', body } = options;

  const response = await fetch(`${env.API_URL}${apiPath}`, {
    method,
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
    throw new DownloadError(response.status);
  }

  const blob = await response.blob();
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
