import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender } from '@/testing/test-utils';

import { ExamAttachmentsSection } from '../exam-attachments-section';

const LISTE = `${env.API_URL}/depistage/clinical-examens/:volet/attachments/`;

const fichier = (id: number, titre: string) => ({
  id,
  original_filename: `document-${id}.pdf`,
  file_url: null,
  file_type: 'application/pdf',
  file_size: 1_258_291,
  description: titre,
  is_image: false,
  is_pdf: true,
  created: '2026-10-26T10:00:00Z',
});

let fichiers: ReturnType<typeof fichier>[];
const envois: { volet: string; titre: string }[] = [];
/** jsdom et MSW ne partagent pas FormData : on lit ce qui y est ajouté. */
const champs = new Map<string, unknown>();
const retraits: string[] = [];

beforeEach(() => {
  fichiers = [];
  envois.length = 0;
  retraits.length = 0;
  champs.clear();
  vi.spyOn(FormData.prototype, 'append').mockImplementation((nom, valeur) => {
    champs.set(nom, valeur);
  });
  server.use(
    http.get(LISTE, () => HttpResponse.json(fichiers)),
    http.post(LISTE, ({ params }) => {
      const titre = String(champs.get('description'));
      envois.push({ volet: String(params.volet), titre });
      fichiers = [...fichiers, fichier(99, titre)];
      return HttpResponse.json(fichiers.at(-1), { status: 201 });
    }),
    http.delete(`${env.API_URL}/depistage/attachments/:id/`, ({ params }) => {
      retraits.push(String(params.id));
      fichiers = fichiers.filter(({ id }) => String(id) !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
});

afterEach(() => vi.restoreAllMocks());

const monter = (
  props: Partial<React.ComponentProps<typeof ExamAttachmentsSection>> = {},
) => {
  const ouvrirClinique = vi.fn(async () => 7 as number | null);
  const onEnAttente = vi.fn();
  rtlRender(
    <ExamAttachmentsSection
      clinicalExamId={5}
      lectureSeule={false}
      ouvrirClinique={ouvrirClinique}
      onEnAttente={onEnAttente}
      {...props}
    />,
    { wrapper: QueryWrapper },
  );
  return { ouvrirClinique, onEnAttente };
};

const depot = () =>
  screen.getByLabelText(/Déposez un fichier ici/) as HTMLInputElement;
const choisir = (nom = 'oeil.png', octets = 2048) => {
  const choisi = new File(['x'], nom, { type: 'image/png' });
  Object.defineProperty(choisi, 'size', { value: octets });
  return userEvent.setup({ applyAccept: false }).upload(depot(), choisi);
};

describe('Fichiers joints', () => {
  it('joint un fichier à la fois, avec son titre', async () => {
    const { ouvrirClinique, onEnAttente } = monter();
    expect(await screen.findByText('Aucun fichier joint.')).toBeInTheDocument();

    await choisir();
    expect(depot).toThrow();
    expect(onEnAttente).toHaveBeenLastCalledWith(true);
    const joindre = screen.getByRole('button', { name: 'Joindre' });
    expect(joindre).toBeDisabled();

    await userEvent.type(
      screen.getByRole('textbox', { name: /Titre du document/ }),
      'OCT OD',
    );
    await userEvent.click(joindre);

    expect(await screen.findByText('OCT OD')).toBeInTheDocument();
    expect(screen.getByText('1 fichier sur 5')).toBeInTheDocument();
    expect(envois).toEqual([{ volet: '5', titre: 'OCT OD' }]);
    expect(ouvrirClinique).not.toHaveBeenCalled();
    expect(onEnAttente).toHaveBeenLastCalledWith(false);
  });

  it('joint tout de suite sur un examen sans volet clinique', async () => {
    const { ouvrirClinique } = monter({ clinicalExamId: null });
    await choisir();
    await userEvent.type(
      screen.getByRole('textbox', { name: /Titre du document/ }),
      'OCT OD',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Joindre' }));

    await waitFor(() =>
      expect(envois).toEqual([{ volet: '7', titre: 'OCT OD' }]),
    );
    expect(ouvrirClinique).toHaveBeenCalledOnce();
  });

  it('garde le fichier choisi si le volet n’a pas pu s’ouvrir', async () => {
    monter({ clinicalExamId: null, ouvrirClinique: async () => null });
    await choisir();
    await userEvent.type(
      screen.getByRole('textbox', { name: /Titre du document/ }),
      'OCT OD',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Joindre' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Joindre' })).toBeEnabled(),
    );
    expect(envois).toEqual([]);
  });

  it.each([
    ['notes.docx', 10, /seuls les fichiers PDF, JPG, PNG ou WebP/],
    ['scan.pdf', 10 * 1024 * 1024 + 1, /dépasse 10 Mo/],
  ])('refuse %s avant l’envoi', async (nom, octets, message) => {
    monter();
    await choisir(nom, octets);
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(
      screen.queryByRole('button', { name: 'Joindre' }),
    ).not.toBeInTheDocument();
  });

  it('ne propose plus d’ajout à cinq fichiers', async () => {
    fichiers = [1, 2, 3, 4, 5].map((n) => fichier(n, `Document ${n}`));
    monter();
    expect(await screen.findByText('5 fichiers sur 5')).toBeInTheDocument();
    expect(screen.getByText(/5 fichiers au plus/)).toBeInTheDocument();
    expect(depot).toThrow();
  });

  it('demande confirmation avant de retirer', async () => {
    fichiers = [fichier(1, 'Fond d’œil OD')];
    monter();
    await screen.findByText('Fond d’œil OD');
    const ligne = screen.getByRole('listitem');
    expect(ligne).toHaveTextContent('document-1.pdf · 1,2 Mo');

    await userEvent.click(
      within(ligne).getByRole('button', { name: 'Retirer Fond d’œil OD' }),
    );
    expect(screen.getByText('Retirer ce fichier ?')).toBeInTheDocument();
    expect(retraits).toEqual([]);

    await userEvent.click(screen.getByRole('button', { name: 'Retirer' }));
    expect(await screen.findByText('Aucun fichier joint.')).toBeInTheDocument();
    expect(retraits).toEqual(['1']);
  });

  it('en lecture seule, on télécharge seulement', async () => {
    fichiers = [fichier(1, 'Fond d’œil OD')];
    monter({ lectureSeule: true });
    expect(
      await screen.findByRole('button', { name: 'Télécharger Fond d’œil OD' }),
    ).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: /Retirer/ }),
    ).not.toBeInTheDocument();
    expect(depot).toThrow();
  });
});
