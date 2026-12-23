import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent } from '@testing-library/react';
import { useState } from 'react';

import {
  eventsHandlers,
  mockImageEvenement,
  mockStaffEvents,
} from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import {
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';

import { photoDe, valeursDe } from '../../utils/valeurs-formulaire';
import { ApercuEvenement } from '../apercu-evenement';
import { CadragePhoto } from '../cadrage-photo';

beforeEach(() => server.use(...eventsHandlers));

const VALEURS = {
  ...valeursDe({
    ...mockStaffEvents[0],
    titre: 'Journée de Thiès',
    date_event: '2027-01-05',
    affiche: mockImageEvenement,
    gratuit: true,
    ville: 'Thiès',
  }),
  description_html: '<p>Venez<script>x()</script></p>',
};

const rendre = (props: { eventId?: number; lien?: string }) =>
  rtlRender(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ApercuEvenement valeurs={VALEURS} {...props} />
    </QueryClientProvider>,
  );

test('Site puis WhatsApp suivent la saisie', async () => {
  rendre({ lien: 'https://app.test/public/evenements/x' });
  expect(screen.getByText('Gratuit')).toBeVisible();
  expect(screen.getByText('Venez')).toBeVisible();
  expect(screen.queryByText(/x\(\)/)).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('tab', { name: 'WhatsApp' }));
  expect(screen.getByText('Mardi 5 janvier, 8 h à 17 h')).toBeVisible();
  expect(
    screen.getByText('https://app.test/public/evenements/x'),
  ).toBeVisible();
});

test('imprime une feuille avec le QR code', async () => {
  URL.createObjectURL = vi.fn(() => 'blob:qr');
  HTMLImageElement.prototype.decode = () => Promise.resolve();
  window.print = vi.fn();
  rendre({ eventId: 1 });
  await userEvent.click(screen.getByRole('tab', { name: 'À imprimer' }));
  const bouton = screen.getByRole('button', { name: 'Imprimer en A4' });
  await waitFor(() => expect(bouton).toBeEnabled());
  await userEvent.click(bouton);

  await waitFor(() => expect(window.print).toHaveBeenCalled());
  const feuille = screen.getByTestId('feuille-a4');
  expect(feuille).toHaveTextContent('Journée de Thiès');
  expect(within(feuille).getByAltText('QR code')).toHaveAttribute(
    'src',
    'blob:qr',
  );
});

test('pas d’impression avant le premier enregistrement', async () => {
  rendre({});
  await userEvent.click(screen.getByRole('tab', { name: 'À imprimer' }));
  expect(screen.getByRole('button', { name: 'Imprimer en A4' })).toBeDisabled();
  expect(screen.getByText(/après l’enregistrement/)).toBeVisible();
});

describe('Cadrage', () => {
  function Hote() {
    const [cadrage, setCadrage] = useState({ x: 50, y: 50 });
    return (
      <>
        <CadragePhoto
          photo={{
            ...photoDe(mockImageEvenement),
            largeur: 2000,
            hauteur: 1000,
          }}
          cadrage={cadrage}
          onChange={setCadrage}
        />
        <output>{`${cadrage.x},${cadrage.y}`}</output>
      </>
    );
  }

  test('glisser vers la gauche montre la droite, sans sortir de la photo', () => {
    rtlRender(<Hote />);
    const cadre = screen.getByTestId('cadre-photo');
    // Photo 2:1 dans un cadre de 300 × 200 : 100 px dépassent en largeur.
    cadre.getBoundingClientRect = () => new DOMRect(0, 0, 300, 200);
    fireEvent(
      cadre,
      new MouseEvent('pointerdown', { bubbles: true, clientX: 200 }),
    );
    fireEvent(
      cadre,
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: 180,
        clientY: 90,
      }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('70,50');
    fireEvent(
      cadre,
      new MouseEvent('pointermove', { bubbles: true, clientX: 0 }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('100,50');
    fireEvent(cadre, new MouseEvent('pointerup', { bubbles: true }));
    fireEvent(
      cadre,
      new MouseEvent('pointermove', { bubbles: true, clientX: 250 }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('100,50');
  });

  test('au clavier, avec le seul curseur utile', () => {
    rtlRender(<Hote />);
    const curseur = screen.getByRole('slider', { name: 'De gauche à droite' });
    fireEvent.change(curseur, { target: { value: '20' } });
    expect(screen.getByRole('status')).toHaveTextContent('20,50');
    expect(
      screen.queryByRole('slider', { name: 'De haut en bas' }),
    ).not.toBeInTheDocument();
  });
});
