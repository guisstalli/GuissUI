import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import ConfirmerReplanificationPage from '../page';

const CONFIRM_URL = `${env.API_URL}/rendez-vous/replanifier/confirmer/reschedule-token-xyz/`;

/** Ce que l'API rend vraiment : jamais le nom du patient. */
const RDV = {
  numero_rdv: 'RDV-2024-009',
  date: '2027-07-15',
  heure_debut: '11:00:00',
  heure_fin: '11:30:00',
  statut: 'en_attente',
  token_annulation: 'jeton',
};

function ouvrir() {
  rtlRender(
    <QueryWrapper>
      <ConfirmerReplanificationPage
        params={{ token: 'reschedule-token-xyz' }}
      />
    </QueryWrapper>,
  );
  return screen.getByRole('button', { name: 'Prendre la nouvelle heure' });
}

describe('page Prendre la nouvelle heure', () => {
  test('ne déplace RIEN au chargement, seulement après un appui', async () => {
    let appels = 0;
    server.use(
      http.post(CONFIRM_URL, () => {
        appels += 1;
        return HttpResponse.json(RDV);
      }),
    );
    const bouton = ouvrir();
    expect(appels).toBe(0);
    await userEvent.click(bouton);

    expect(await screen.findByText('Nouvelle heure prise')).toHaveFocus();
    expect(appels).toBe(1);
    expect(screen.getByText('RDV-2024-009')).toBeInTheDocument();
    expect(screen.getByText(/15 juillet 2027 à 11 h/)).toBeInTheDocument();
    expect(
      screen.getByText(/Le centre doit encore le confirmer/),
    ).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('undefined');
  });

  test('ne demande plus de confirmation quand le centre a déjà confirmé', async () => {
    server.use(
      http.post(CONFIRM_URL, () =>
        HttpResponse.json({ ...RDV, statut: 'confirme' }),
      ),
    );
    await userEvent.click(ouvrir());
    await screen.findByText('Nouvelle heure prise');
    expect(screen.queryByText(/doit encore/)).not.toBeInTheDocument();
  });

  test('un refus donne la raison, sans affirmer l’heure du rendez-vous', async () => {
    server.use(
      http.post(CONFIRM_URL, () =>
        HttpResponse.json({ message: 'Ce lien a expiré.' }, { status: 400 }),
      ),
    );
    await userEvent.click(ouvrir());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ce lien a expiré.',
    );
    expect(screen.getByText('Ce lien n’a pas marché')).toHaveFocus();
    expect(screen.queryByText(/ancienne heure/)).not.toBeInTheDocument();
    expect(screen.queryByText(/n’a pas changé/)).not.toBeInTheDocument();
    expect(
      screen.getByText(/Pour connaître l’heure de votre rendez-vous/),
    ).toBeVisible();
    // Réessayer un lien refusé ne sert à rien.
    expect(
      screen.queryByRole('button', { name: 'Réessayer' }),
    ).not.toBeInTheDocument();
  });

  test.each([
    ['réseau coupé', () => HttpResponse.error()],
    ['panne du serveur', () => new HttpResponse(null, { status: 502 })],
  ])(
    '%s : dit qu’on ne sait pas, et propose de réessayer',
    async (_, panne) => {
      server.use(http.post(CONFIRM_URL, panne));
      await userEvent.click(ouvrir());
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Nous ne savons pas si l’heure a changé.',
      );
      expect(screen.queryByText(/ancienne heure/)).not.toBeInTheDocument();
      expect(screen.getByText(/Réessayez, ou appelez le centre/)).toBeVisible();

      server.use(http.post(CONFIRM_URL, () => HttpResponse.json(RDV)));
      await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
      expect(await screen.findByText('Nouvelle heure prise')).toBeVisible();
    },
  );
});
