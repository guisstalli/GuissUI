import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent, waitFor } from '@/testing/test-utils';
import { DownloadError } from '@/utils/download-pdf';

import { messageExportImpossible } from '../../../api/export-message-table';
import type { ChatMessage, SourceDisplay } from '../../../types';
import { Fiche, type FicheDuCarnet } from '../fiche';

const telecharger = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('@/utils/download-pdf', async () => ({
  ...(await vi.importActual<typeof import('@/utils/download-pdf')>(
    '@/utils/download-pdf',
  )),
  downloadPdf: telecharger,
}));

const droits = vi.hoisted(() => ({ rapports: true }));
vi.mock('@/components/ui/can', () => ({
  Can: ({
    children,
    fallback,
  }: {
    children: React.ReactNode;
    fallback?: React.ReactNode;
  }) => <>{droits.rapports ? children : fallback}</>,
}));

const ENSEMBLE: SourceDisplay = {
  tool: 'get_overview',
  label: "Vue d'ensemble de la cohorte",
  filters: [{ label: 'Sites', value: 'Site A' }],
  cell_count: 120,
  distributions: [
    {
      cle: 'sex_distribution',
      valeurs: [
        { label: 'Femmes', valeur: 70 },
        { label: 'Hommes', valeur: 50 },
      ],
    },
  ],
};
const GLAUCOME: SourceDisplay = {
  tool: 'get_glaucoma',
  label: 'Dépistage du glaucome',
  filters: [{ label: 'Sites', value: 'Site A' }],
  cell_count: 12,
};

const reponse = (plus: Partial<ChatMessage> = {}): ChatMessage => ({
  id: '7',
  role: 'assistant',
  content: '120 [1] examens, dont 12 [2] suspects.',
  sources_display: [ENSEMBLE, GLAUCOME],
  timestamp: Date.now(),
  ...plus,
});

const afficher = (
  plus: Partial<FicheDuCarnet> = {},
  props: Partial<React.ComponentProps<typeof Fiche>> = {},
) =>
  rtlRender(
    <QueryWrapper>
      <Fiche
        fiche={{
          cle: '6',
          question: "Combien d'examens ?",
          posee: Date.now(),
          reponse: reponse(),
          ...plus,
        }}
        conversationId={42}
        {...props}
      />
    </QueryWrapper>,
  );

beforeEach(() => {
  telecharger.mockClear();
  droits.rapports = true;
});

describe('Fiche du carnet', () => {
  test('la question titre la fiche, le périmètre lu suit la réponse', () => {
    afficher();

    expect(
      screen.getByRole('article', { name: "Combien d'examens ?" }),
    ).toBeInTheDocument();
    expect(screen.getByText('Sites : Site A')).toBeInTheDocument();
  });

  test('des étapes au périmètre différent sont signalées, pas résumées', () => {
    afficher({
      reponse: reponse({
        sources_display: [ENSEMBLE, { ...GLAUCOME, filters: [] }],
      }),
    });

    expect(
      screen.getByText(/n’ont pas toutes le même périmètre/),
    ).toBeInTheDocument();
  });

  test('« Comment j’ai compté » est replié et détaille chaque lecture', async () => {
    afficher();

    const resume = screen.getByText(/Comment j'ai compté \(2 étapes\)/);
    const repli = resume.closest('details');
    expect(repli).not.toHaveAttribute('open');

    await userEvent.click(resume);
    expect(repli).toHaveTextContent(
      "Vue d'ensemble de la cohorte · Sites : Site A · sur 120 examens",
    );
    expect(screen.getByRole('row', { name: 'Femmes 70' })).toBeInTheDocument();
    // Aucun nom technique d'outil.
    expect(repli).not.toHaveTextContent('get_overview');
  });

  test('un renvoi du texte ouvre le calcul sur la bonne étape', async () => {
    afficher();

    await userEvent.click(
      screen.getByRole('button', { name: 'Voir la source 2' }),
    );

    await waitFor(() =>
      expect(
        screen.getByText('Dépistage du glaucome').closest('li'),
      ).toHaveAttribute('aria-current', 'true'),
    );
    expect(
      screen.getByText(/Comment j'ai compté/).closest('details'),
    ).toHaveAttribute('open');
  });

  test('Copier met le texte de la réponse dans le presse-papiers', async () => {
    const user = userEvent.setup();
    afficher({ reponse: reponse({ content: '80 patients examinés.' }) });

    await user.click(screen.getByRole('button', { name: 'Copier' }));

    await expect(navigator.clipboard.readText()).resolves.toBe(
      '80 patients examinés.',
    );
    expect(await screen.findByText('Copié')).toBeInTheDocument();
  });

  test.each([
    ['Excel', 'xlsx'],
    ['CSV', 'csv'],
  ])('%s télécharge le tableau de la réponse', async (nom, format) => {
    afficher();

    await userEvent.click(
      screen.getByRole('button', { name: `Exporter en ${nom}` }),
    );

    await waitFor(() =>
      expect(telecharger).toHaveBeenCalledWith(
        `/ai-reports/conversations/42/messages/7/export/?export_format=${format}`,
        `guiss-assistant-42-7.${format}`,
      ),
    );
  });

  test('sans lecture de données, ni export ni calcul à montrer', () => {
    afficher({
      reponse: reponse({ content: 'Bonjour.', sources_display: [] }),
    });

    expect(
      screen.queryByRole('button', { name: /Exporter/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Comment j'ai compté/)).not.toBeInTheDocument();
  });

  test('pendant le calcul, les étapes sont dites en mots simples', () => {
    afficher(
      { reponse: undefined },
      {
        etapes: [
          { index: 0, outils: ['get_overview'], terminee: true },
          { index: 1, outils: [], terminee: false },
        ],
      },
    );

    const etapes = screen.getByRole('list', { name: 'Étapes du calcul' });
    expect(etapes).toHaveTextContent('Lecture des données');
    expect(etapes).toHaveTextContent('Analyse de la question');
    expect(etapes).not.toHaveTextContent('get_overview');
  });

  test('un échec est annoncé à la place de la réponse', () => {
    afficher({ reponse: reponse({ isError: true, content: 'Échec.' }) });

    expect(screen.getByRole('alert')).toHaveTextContent('Échec.');
    expect(
      screen.queryByRole('button', { name: 'Copier' }),
    ).not.toBeInTheDocument();
  });
});

describe('Rapport lancé depuis une réponse', () => {
  const avecRapport = reponse({
    artifacts: [
      {
        type: 'report',
        report_id: 3,
        status: 'PENDING',
        report_type: 'comparative_sites',
      },
    ],
  });

  test('mène au rapport, avec son état du moment', async () => {
    server.use(
      http.get(`${env.API_URL}/ai-reports/3/`, () =>
        HttpResponse.json({
          id: 3,
          status: 'DRAFT',
          report_type: 'comparative_sites',
        }),
      ),
    );
    afficher({ reponse: avecRapport });

    expect(
      screen.getByRole('link', { name: /Comparatif des sites/ }),
    ).toHaveAttribute('href', '/rapports-ia/3');
    expect(await screen.findByText('À relire')).toBeInTheDocument();
  });

  test('sans le droit de lire les rapports, aucun lien ni appel', () => {
    droits.rapports = false;
    const lu = vi.fn();
    server.use(
      http.get(`${env.API_URL}/ai-reports/3/`, () => {
        lu();
        return new HttpResponse(null, { status: 403 });
      }),
    );
    afficher({ reponse: avecRapport });

    expect(screen.getByText(/Rapport demandé/)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(lu).not.toHaveBeenCalled();
  });
});

describe("Message d'échec de l'export", () => {
  test.each([
    [403, "L'export des tableaux est désactivé."],
    [404, 'Cette réponse ne contient aucun tableau à exporter.'],
    [500, "Le tableau de cette réponse n'a pas pu être exporté."],
  ])('statut %s', (statut, attendu) => {
    expect(messageExportImpossible(new DownloadError(statut))).toBe(attendu);
  });
});
