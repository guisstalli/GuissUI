import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, test, vi } from 'vitest';

import { rtlRender, screen, userEvent, waitFor } from '@/testing/test-utils';
import { DownloadError } from '@/utils/download-pdf';

import { messageExportImpossible } from '../../../api/export-message-table';
import type { ChatMessage as ChatMessageType } from '../../../types';
import { ChatMessage } from '../chat-message';
import { ExportTableButtons } from '../export-table-buttons';

const telecharger = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('@/utils/download-pdf', async () => {
  const actual = await vi.importActual<typeof import('@/utils/download-pdf')>(
    '@/utils/download-pdf',
  );
  return { ...actual, downloadPdf: telecharger };
});

vi.mock('next-auth/react', async () => {
  const actual =
    await vi.importActual<typeof import('next-auth/react')>('next-auth/react');
  return { ...actual, getSession: vi.fn().mockResolvedValue(null) };
});

const releve = {
  tool: 'get_overview',
  label: 'Vue d’ensemble',
  filters: [],
  cell_count: 120,
};

const avecClient = (ui: React.ReactElement) =>
  rtlRender(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {ui}
    </QueryClientProvider>,
  );

describe('Exporter le tableau d’une réponse', () => {
  test('Excel déclenche le téléchargement du bon fichier', async () => {
    const user = userEvent.setup();
    avecClient(
      <ExportTableButtons
        conversationId={42}
        messageId={7}
        sources={[releve]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Exporter en Excel' }));

    await waitFor(() =>
      expect(telecharger).toHaveBeenCalledWith(
        '/ai-reports/conversations/42/messages/7/export/?export_format=xlsx',
        'guiss-assistant-42-7.xlsx',
      ),
    );
  });

  test('CSV demande le format csv', async () => {
    const user = userEvent.setup();
    avecClient(
      <ExportTableButtons
        conversationId={42}
        messageId={7}
        sources={[releve]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Exporter en CSV' }));

    await waitFor(() =>
      expect(telecharger).toHaveBeenLastCalledWith(
        expect.stringContaining('export_format=csv'),
        'guiss-assistant-42-7.csv',
      ),
    );
  });

  test('sans relevé chiffré, aucun bouton n’est proposé', () => {
    avecClient(
      <ExportTableButtons conversationId={42} messageId={7} sources={[]} />,
    );

    expect(
      screen.queryByRole('button', { name: 'Exporter en Excel' }),
    ).not.toBeInTheDocument();
  });

  test('une réponse non encore persistée ne propose pas l’export', () => {
    const enVol = {
      id: 'in-flight-assistant',
      role: 'assistant',
      content: 'Réponse',
      timestamp: Date.now(),
      sources_display: [releve],
    } as unknown as ChatMessageType;

    avecClient(<ChatMessage message={enVol} conversationId={42} />);

    expect(
      screen.queryByRole('button', { name: 'Exporter en Excel' }),
    ).not.toBeInTheDocument();
  });

  test('une réponse persistée propose l’export dans le fil', () => {
    const persistee = {
      id: '7',
      role: 'assistant',
      content: 'Réponse',
      timestamp: Date.now(),
      sources_display: [releve],
    } as unknown as ChatMessageType;

    avecClient(<ChatMessage message={persistee} conversationId={42} />);

    expect(
      screen.getByRole('button', { name: 'Exporter en Excel' }),
    ).toBeInTheDocument();
  });
});

describe('Message d’échec de l’export', () => {
  test.each([
    [403, "L'export des tableaux est désactivé."],
    [404, 'Cette réponse ne contient aucun tableau à exporter.'],
    [500, "Le tableau de cette réponse n'a pas pu être exporté."],
  ])('statut %s', (statut, attendu) => {
    expect(messageExportImpossible(new DownloadError(statut))).toBe(attendu);
  });

  test('une panne réseau garde le message générique', () => {
    expect(messageExportImpossible(new TypeError('network'))).toBe(
      "Le tableau de cette réponse n'a pas pu être exporté.",
    );
  });
});
