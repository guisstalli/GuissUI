import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import AnnulerRendezVousPage from '../page';

const CANCEL_URL = `${env.API_URL}/rendez-vous/annuler/cancel-token-abc/`;

function ouvrir() {
  rtlRender(
    <QueryWrapper>
      <AnnulerRendezVousPage params={{ token: 'cancel-token-abc' }} />
    </QueryWrapper>,
  );
  return screen.getByRole('button', { name: 'Annuler ce rendez-vous' });
}

describe('page Annuler un rendez-vous', () => {
  test('n’annule RIEN au chargement, seulement après un appui', async () => {
    let suppressions = 0;
    server.use(
      http.delete(CANCEL_URL, () => {
        suppressions += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const bouton = ouvrir();
    expect(suppressions).toBe(0);
    await userEvent.click(bouton);
    expect(await screen.findByText('Rendez-vous annulé')).toHaveFocus();
    expect(suppressions).toBe(1);
  });

  test('affiche la raison quand le lien est invalide', async () => {
    server.use(
      http.delete(CANCEL_URL, () =>
        HttpResponse.json(
          { detail: "Ce lien d'annulation n'est plus valide." },
          { status: 400 },
        ),
      ),
    );
    await userEvent.click(ouvrir());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /n'est plus valide/i,
    );
    expect(screen.queryByText('Rendez-vous annulé')).not.toBeInTheDocument();
  });
});
