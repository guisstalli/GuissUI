import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw';

import { env } from '@/config/env';
import { dicteeConfigDisponible } from '@/testing/mocks/handlers/dictee';
import { server } from '@/testing/mocks/server';
import { render, screen, userEvent, waitFor } from '@/testing/test-utils';

import { DictableField } from '../dictable-field';

class FakeMediaRecorder {
  static isTypeSupported = () => true;
  static instances: FakeMediaRecorder[] = [];
  state: 'inactive' | 'recording' = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor() {
    FakeMediaRecorder.instances.push(this);
  }
  start() {
    this.state = 'recording';
  }
  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({
      data: new Blob(['voix'], { type: this.mimeType }),
    });
    this.onstop?.();
  }
}

const stopTrack = vi.fn();

function renderField(
  champ: 'conclusion.observation' | 'plaintes.autre' = 'conclusion.observation',
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <DictableField champ={champ} label="Observation">
        <textarea aria-label="Observation" defaultValue="Allergie oculaire" />
      </DictableField>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  FakeMediaRecorder.instances = [];
  stopTrack.mockClear();
  vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: vi
        .fn()
        .mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] }),
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DictableField', () => {
  it('n affiche aucun micro quand la dictée est indisponible', async () => {
    renderField();

    await screen.findByLabelText('Observation');
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /dicter/i }),
      ).not.toBeInTheDocument(),
    );
  });

  it('n affiche pas le micro sur un champ absent de la liste du serveur', async () => {
    server.use(dicteeConfigDisponible(['conclusion.observation']));
    renderField('plaintes.autre');

    await screen.findByLabelText('Observation');
    expect(
      screen.queryByRole('button', { name: /dicter/i }),
    ).not.toBeInTheDocument();
  });

  it('insère le texte dicté au curseur, sans écraser le champ, et le signale à relire', async () => {
    server.use(
      dicteeConfigDisponible(),
      http.post(`${env.API_URL}/dictee/transcrire/`, () =>
        HttpResponse.json({ texte: 'conjonctivite', avertissements: [] }),
      ),
    );
    renderField();
    const champ = screen.getByLabelText('Observation') as HTMLTextAreaElement;
    champ.setSelectionRange(champ.value.length, champ.value.length);

    await userEvent.click(
      await screen.findByRole('button', { name: 'Dicter dans Observation' }),
    );
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Arrêter la dictée dans Observation',
      }),
    );

    await waitFor(() =>
      expect(champ.value).toBe('Allergie oculaire conjonctivite'),
    );
    expect(screen.getByText('Dicté, à relire')).toBeInTheDocument();
    expect(stopTrack).toHaveBeenCalled();
  });

  it('prévient quand le texte semble contenir un téléphone', async () => {
    server.use(
      dicteeConfigDisponible(),
      http.post(`${env.API_URL}/dictee/transcrire/`, () =>
        HttpResponse.json({
          texte: 'rappeler 771234567',
          avertissements: ['téléphone'],
        }),
      ),
    );
    renderField();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Dicter dans Observation' }),
    );
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Arrêter la dictée dans Observation',
      }),
    );

    expect(
      await screen.findByText(/un numéro de téléphone/),
    ).toBeInTheDocument();
  });

  it('annuler n envoie rien et laisse le champ intact', async () => {
    const envoye = vi.fn();
    server.use(
      dicteeConfigDisponible(),
      http.post(`${env.API_URL}/dictee/transcrire/`, () => {
        envoye();
        return HttpResponse.json({ texte: 'x', avertissements: [] });
      }),
    );
    renderField();
    const champ = screen.getByLabelText('Observation') as HTMLTextAreaElement;

    await userEvent.click(
      await screen.findByRole('button', { name: 'Dicter dans Observation' }),
    );
    await userEvent.keyboard('{Escape}');

    await screen.findByRole('button', { name: 'Dicter dans Observation' });
    expect(envoye).not.toHaveBeenCalled();
    expect(champ.value).toBe('Allergie oculaire');
    expect(stopTrack).toHaveBeenCalled();
  });

  it('un échec de transcription affiche un message et ne modifie pas le champ', async () => {
    server.use(
      dicteeConfigDisponible(),
      http.post(`${env.API_URL}/dictee/transcrire/`, () =>
        HttpResponse.json(
          { detail: 'Le moteur de transcription n’a pas répondu à temps.' },
          { status: 502 },
        ),
      ),
    );
    renderField();
    const champ = screen.getByLabelText('Observation') as HTMLTextAreaElement;

    await userEvent.click(
      await screen.findByRole('button', { name: 'Dicter dans Observation' }),
    );
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Arrêter la dictée dans Observation',
      }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /n’a pas répondu à temps/,
    );
    expect(champ.value).toBe('Allergie oculaire');
  });

  it('explique comment débloquer un micro refusé', async () => {
    server.use(dicteeConfigDisponible());
    (
      navigator.mediaDevices.getUserMedia as ReturnType<typeof vi.fn>
    ).mockRejectedValue(new DOMException('refusé', 'NotAllowedError'));
    renderField();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Dicter dans Observation' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /micro est bloqué/,
    );
  });
});
