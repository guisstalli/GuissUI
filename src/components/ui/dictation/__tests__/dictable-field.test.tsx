import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw';

import { env } from '@/config/env';
import { dicteeConfigDisponible } from '@/testing/mocks/handlers/dictee';
import { server } from '@/testing/mocks/server';
import { render, screen, userEvent, waitFor } from '@/testing/test-utils';

import { DictableField } from '../dictable-field';
import {
  DicteeReviewProvider,
  useDicteeReview,
} from '../dictee-review-context';

class FakeMediaRecorder {
  static isTypeSupported = () => true;
  static instances: FakeMediaRecorder[] = [];
  /** Vrai : `onstop` n'arrive qu'à l'appel de `flush()` (comme dans un vrai navigateur, où l'arrêt est asynchrone). */
  static deferStop = false;
  pendingStop: (() => void) | null = null;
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
    const finish = () => {
      this.ondataavailable?.({
        data: new Blob(['voix'], { type: this.mimeType }),
      });
      this.onstop?.();
    };
    if (FakeMediaRecorder.deferStop) this.pendingStop = finish;
    else finish();
  }
  flush() {
    this.pendingStop?.();
    this.pendingStop = null;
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

function NonRelus() {
  const { dicteeNonRelue } = useDicteeReview();
  return <output aria-label="non relus">{dicteeNonRelue.join(',')}</output>;
}

function renderReviewForm(onSave: () => void) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <DicteeReviewProvider>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave();
          }}
        >
          <DictableField champ="conclusion.observation" label="Observation">
            <textarea
              aria-label="Observation"
              defaultValue="Allergie oculaire"
            />
          </DictableField>
          <NonRelus />
          <button type="submit">Enregistrer</button>
        </form>
      </DicteeReviewProvider>
    </QueryClientProvider>,
  );
}

async function dicter() {
  server.use(
    dicteeConfigDisponible(),
    http.post(`${env.API_URL}/dictee/transcrire/`, () =>
      HttpResponse.json({ texte: 'conjonctivite', avertissements: [] }),
    ),
  );
  await userEvent.click(
    await screen.findByRole('button', { name: 'Dicter dans Observation' }),
  );
  await userEvent.click(
    await screen.findByRole('button', {
      name: 'Arrêter la dictée dans Observation',
    }),
  );
  await screen.findByText('Dicté — à relire');
}

describe('Dictée non relue (D19)', () => {
  const surligne = () =>
    document
      .querySelector('[data-dictable]')
      ?.hasAttribute('data-dictee-non-relue');

  it('surligne le champ après l insertion, avec un libellé texte, et l expose au formulaire', async () => {
    renderReviewForm(vi.fn());
    await dicter();

    expect(surligne()).toBe(true);
    expect(screen.getByLabelText('non relus')).toHaveTextContent(
      'conclusion.observation',
    );
  });

  it('« Relu » lève l état, au clavier aussi', async () => {
    renderReviewForm(vi.fn());
    await dicter();

    await userEvent.tab();
    const relu = screen.getByRole('button', { name: 'Relu : Observation' });
    relu.focus();
    await userEvent.keyboard('{Enter}');

    expect(surligne()).toBe(false);
    expect(screen.queryByText('Dicté — à relire')).not.toBeInTheDocument();
    expect(screen.getByLabelText('non relus')).toHaveTextContent('');
  });

  it('une frappe manuelle dans le champ lève l état', async () => {
    renderReviewForm(vi.fn());
    await dicter();

    await userEvent.type(screen.getByLabelText('Observation'), '!');

    expect(surligne()).toBe(false);
    expect(screen.queryByText('Dicté — à relire')).not.toBeInTheDocument();
    expect(screen.getByLabelText('non relus')).toHaveTextContent('');
  });

  it('n empêche jamais l enregistrement', async () => {
    const onSave = vi.fn();
    renderReviewForm(onSave);
    await dicter();

    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(onSave).toHaveBeenCalledOnce();
    expect(surligne()).toBe(true);
  });
});

beforeEach(() => {
  FakeMediaRecorder.instances = [];
  FakeMediaRecorder.deferStop = false;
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
    expect(screen.getByText('Dicté — à relire')).toBeInTheDocument();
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

  it('un double clic sur le micro n ouvre qu un seul flux', async () => {
    server.use(dicteeConfigDisponible());
    const getUserMedia = navigator.mediaDevices.getUserMedia as ReturnType<
      typeof vi.fn
    >;
    let release: (stream: unknown) => void = () => {};
    getUserMedia.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    renderField();

    const micro = await screen.findByRole('button', {
      name: 'Dicter dans Observation',
    });
    await userEvent.dblClick(micro);
    release({ getTracks: () => [{ stop: stopTrack }] });

    await screen.findByRole('button', {
      name: 'Arrêter la dictée dans Observation',
    });
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(FakeMediaRecorder.instances).toHaveLength(1);
  });

  it('borne la durée envoyée à la durée maximale du réglage', async () => {
    let duree = '';
    const append = FormData.prototype.append;
    vi.spyOn(FormData.prototype, 'append').mockImplementation(function (
      this: FormData,
      name: string,
      ...rest: [string | Blob, string?]
    ) {
      if (name === 'duree_s') duree = String(rest[0]);
      return (append as (...args: unknown[]) => void).call(this, name, ...rest);
    });
    server.use(
      dicteeConfigDisponible(),
      http.post(`${env.API_URL}/dictee/transcrire/`, () =>
        HttpResponse.json({ texte: 'ok', avertissements: [] }),
      ),
    );
    const now = vi.spyOn(Date, 'now');
    renderField();

    now.mockReturnValue(1_000_000);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Dicter dans Observation' }),
    );
    now.mockReturnValue(1_000_000 + 120_400);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Arrêter la dictée dans Observation',
      }),
    );

    await waitFor(() => expect(duree).toBe('120.0'));
    now.mockRestore();
    vi.mocked(FormData.prototype.append).mockRestore();
  });

  it('une prise abandonnée puis relancée n envoie jamais l audio abandonné', async () => {
    FakeMediaRecorder.deferStop = true;
    const envoye = vi.fn();
    server.use(
      dicteeConfigDisponible(),
      http.post(`${env.API_URL}/dictee/transcrire/`, () => {
        envoye();
        return HttpResponse.json({ texte: 'x', avertissements: [] });
      }),
    );
    renderField();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Dicter dans Observation' }),
    );
    await userEvent.keyboard('{Escape}');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Dicter dans Observation' }),
    );
    await screen.findByRole('button', {
      name: 'Arrêter la dictée dans Observation',
    });
    FakeMediaRecorder.instances[0].flush();

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(envoye).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', {
        name: 'Arrêter la dictée dans Observation',
      }),
    ).toBeInTheDocument();
  });

  it('Échap abandonne la prise sans atteindre les écouteurs du document (fenêtre parente)', async () => {
    server.use(dicteeConfigDisponible());
    const ecouteur = vi.fn();
    document.addEventListener('keydown', ecouteur, true);
    renderField();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Dicter dans Observation' }),
    );
    await screen.findByRole('button', {
      name: 'Arrêter la dictée dans Observation',
    });
    await userEvent.keyboard('{Escape}');
    document.removeEventListener('keydown', ecouteur, true);

    await screen.findByRole('button', { name: 'Dicter dans Observation' });
    expect(ecouteur).not.toHaveBeenCalled();
  });

  it('dit qu aucune parole n a été reconnue quand la prise est silencieuse', async () => {
    server.use(
      dicteeConfigDisponible(),
      http.post(`${env.API_URL}/dictee/transcrire/`, () =>
        HttpResponse.json({ texte: '', avertissements: [] }),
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
      await screen.findByText(/Aucune parole reconnue\. Réessayez/),
    ).toBeInTheDocument();
  });

  it('un 403 garde le message du serveur, sans notification globale', async () => {
    server.use(
      dicteeConfigDisponible(),
      http.post(`${env.API_URL}/dictee/transcrire/`, () =>
        HttpResponse.json(
          { detail: "La dictée n'est pas disponible sur ce champ." },
          { status: 403 },
        ),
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

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /pas disponible sur ce champ/,
    );
  });
});
