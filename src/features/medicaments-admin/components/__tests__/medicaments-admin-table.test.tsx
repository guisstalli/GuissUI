import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { mockMedicaments } from '@/testing/mocks/handlers/medicaments-admin';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import {
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';

import { MedicamentsAdminTable } from '../medicaments-admin-table';

const API = `${env.API_URL}/depistage/medicaments/`;
const [timolol, , prednisolone] = mockMedicaments;

let listes: URLSearchParams[];
let envois: { appel: string; corps: unknown }[];

const noter = async ({ request }: { request: Request }) => {
  const texte = await request.text();
  envois.push({
    appel: `${request.method} ${new URL(request.url).pathname}`,
    corps: texte ? JSON.parse(texte) : null,
  });
  return HttpResponse.json(timolol);
};
const rendre = () => {
  rtlRender(
    <QueryWrapper>
      <MedicamentsAdminTable />
    </QueryWrapper>,
  );
  return userEvent.setup();
};

beforeEach(() => {
  useNotifications.setState({ notifications: [] });
  listes = [];
  envois = [];
  server.use(
    http.get(API, ({ request }) => {
      const params = new URL(request.url).searchParams;
      listes.push(params);
      const results = mockMedicaments.filter(
        ({ actif, dci }) =>
          (!params.get('actif') || actif) &&
          dci.includes(params.get('q') ?? ''),
      );
      return HttpResponse.json({
        count: results.length,
        next: null,
        previous: null,
        limit: 20,
        offset: 0,
        results,
      });
    }),
    http.post(API, noter),
    http.patch(`${API}:id/`, noter),
  );
});

describe('Médicaments proposés à la prescription', () => {
  test('nom, forme, posologie habituelle, et le nombre proposé', async () => {
    rendre();
    const ligne = (await screen.findByText(timolol.dci)).closest(
      'tr',
    ) as HTMLElement;
    expect(ligne).toHaveTextContent(timolol.forme_galenique_label);
    expect(
      within(ligne).getAllByText(timolol.posologie_defaut)[0],
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('columnheader').map((c) => c.textContent),
    ).toEqual(['Nom', 'Forme', 'Posologie habituelle', 'Action']);
    // Trois médicaments, dont un désactivé.
    expect(await screen.findByText('2')).toBeVisible();
    expect(screen.getByText('Désactivé')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Supprimer/ }),
    ).not.toBeInTheDocument();
  });

  test('cherche', async () => {
    const user = rendre();
    await screen.findByText(timolol.dci);
    await user.type(screen.getByLabelText('Chercher un médicament'), 'zzz');
    expect(await screen.findByText('Aucun médicament trouvé.')).toBeVisible();
    expect(listes.at(-1)?.get('q')).toBe('zzz');
  });

  test('ajout : nom et forme exigés, aucune forme choisie d’avance', async () => {
    const user = rendre();
    await screen.findByText(timolol.dci);
    await user.click(
      screen.getByRole('button', { name: 'Ajouter un médicament' }),
    );
    const fenetre = await screen.findByRole('dialog');
    const forme = within(fenetre).getByLabelText(/^Forme/);
    expect(forme).toHaveValue('');
    const ajouter = within(fenetre).getByRole('button', { name: 'Ajouter' });
    await user.click(ajouter);
    expect(
      await within(fenetre).findByText('Écrivez le nom du médicament.'),
    ).toBeVisible();
    expect(within(fenetre).getByText('Choisissez la forme.')).toBeVisible();
    expect(envois).toEqual([]);

    await user.type(within(fenetre).getByLabelText(/^Nom \(DCI\)/), 'essai');
    await user.selectOptions(forme, 'GEL');
    await user.click(ajouter);
    await waitFor(() =>
      expect(envois).toEqual([
        {
          appel: 'POST /depistage/medicaments/',
          corps: {
            dci: 'essai',
            nom_commercial: '',
            forme_galenique: 'GEL',
            dosage_defaut: '',
            posologie_defaut: '',
            duree_defaut_jours: null,
          },
        },
      ]),
    );
  });

  test('modifier corrige sans toucher au code ATC', async () => {
    const user = rendre();
    await user.click(
      await screen.findByRole('button', { name: `Modifier ${timolol.dci}` }),
    );
    const fenetre = await screen.findByRole('dialog');
    const duree = within(fenetre).getByLabelText(/^Durée/);
    await user.clear(duree);
    await user.type(duree, '400');
    const bouton = within(fenetre).getByRole('button', { name: 'Enregistrer' });
    await user.click(bouton);
    expect(
      await within(fenetre).findByText('Un nombre de jours, de 1 à 365.'),
    ).toBeVisible();
    await user.clear(duree);
    await user.type(duree, '12');
    await user.click(bouton);
    await waitFor(() => expect(envois).toHaveLength(1));
    expect(envois[0].appel).toBe('PATCH /depistage/medicaments/1/');
    expect(envois[0].corps).toMatchObject({
      dci: timolol.dci,
      duree_defaut_jours: 12,
    });
    expect(envois[0].corps).not.toHaveProperty('atc_code');
  });

  describe('désactiver et réactiver', () => {
    const bouton = (geste: string, dci: string) =>
      screen.findByRole('button', { name: `${geste} ${dci}` });
    const annonces = () =>
      useNotifications.getState().notifications.map(({ title }) => title);
    const repondre = (actif: boolean) =>
      server.use(
        http.patch(`${API}:id/`, async ({ request }) => {
          await noter({ request });
          return HttpResponse.json({ ...timolol, actif });
        }),
      );

    test('envoie l’état voulu, jamais « l’inverse »', async () => {
      const user = rendre();
      await user.click(await bouton('Désactiver', timolol.dci));
      await waitFor(() => expect(envois).toHaveLength(1));
      await user.click(await bouton('Réactiver', prednisolone.dci));
      await waitFor(() =>
        expect(envois).toEqual([
          {
            appel: 'PATCH /depistage/medicaments/1/',
            corps: { actif: false },
          },
          { appel: 'PATCH /depistage/medicaments/3/', corps: { actif: true } },
        ]),
      );
    });

    test.each([
      [false, `${timolol.dci} : n'est plus proposé`],
      [true, `${timolol.dci} : de nouveau proposé`],
    ])(
      'annonce ce que l’API a enregistré (actif : %s)',
      async (actif, titre) => {
        repondre(actif);
        const user = rendre();
        await user.click(await bouton('Désactiver', timolol.dci));
        await waitFor(() => expect(annonces()).toEqual([titre]));
      },
    );

    test('le bouton attend la liste relue', async () => {
      repondre(false);
      const user = rendre();
      const desactiver = await bouton('Désactiver', timolol.dci);
      let relire = () => {};
      server.use(
        http.get(API, async () => {
          await new Promise<void>((fin) => (relire = fin));
          return HttpResponse.json({
            count: 1,
            next: null,
            previous: null,
            limit: 20,
            offset: 0,
            results: [{ ...timolol, actif: false }],
          });
        }),
      );
      await user.click(desactiver);
      await waitFor(() => expect(annonces()).toHaveLength(1));
      expect(desactiver).toBeDisabled();
      relire();
    });
  });

  test('panne : le dit et propose de réessayer', async () => {
    server.use(http.get(API, () => new HttpResponse(null, { status: 500 })));
    rendre();
    expect(
      await screen.findByText("Les médicaments n'ont pas pu être chargés."),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  });
});
