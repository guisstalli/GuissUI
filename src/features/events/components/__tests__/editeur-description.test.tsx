import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent } from '@testing-library/react';
import { useState } from 'react';

import {
  eventsHandlers,
  mockImageEvenement,
} from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import { rtlRender, screen, userEvent, waitFor } from '@/testing/test-utils';

import EditeurDescription from '../editeur-description';

// ProseMirror mesure le texte ; jsdom ne sait pas le faire.
beforeAll(() => {
  const rect = new DOMRect(0, 0, 10, 10);
  Range.prototype.getClientRects = () => [rect] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => rect;
  Element.prototype.getClientRects = () => [rect] as unknown as DOMRectList;
  document.elementFromPoint = () => null;
});

// Parcours complets au clavier : lents quand la machine est chargée.
vi.setConfig({ testTimeout: 20_000 });

beforeEach(() => server.use(...eventsHandlers));

let html = '';
function Hote({ depart }: { depart: string }) {
  const [valeur, setValeur] = useState(depart);
  html = valeur;
  return <EditeurDescription valeur={valeur} onChange={setValeur} />;
}

async function ouvrir(depart: string) {
  rtlRender(
    <QueryClientProvider client={new QueryClient()}>
      <Hote depart={depart} />
    </QueryClientProvider>,
  );
  const zone = await screen.findByRole('textbox', {
    name: 'Description de l’événement',
  });
  return { zone, user: userEvent.setup({ pointerEventsCheck: 0 }) };
}

/** Sélectionne tout le texte, comme Ctrl+A. */
const toutSelectionner = (zone: HTMLElement) => {
  zone.focus();
  fireEvent.keyDown(zone, { key: 'a', code: 'KeyA', ctrlKey: true });
};

test.each([
  ['Gras', '<p><strong>Venez</strong></p>'],
  ['Italique', '<p><em>Venez</em></p>'],
  ['Souligné', '<p><u>Venez</u></p>'],
  ['Liste à puces', '<ul><li><p>Venez</p></li></ul>'],
  ['Liste numérotée', '<ol><li><p>Venez</p></li></ol>'],
  ['Centrer', '<p class="ta-center">Venez</p>'],
  ['Aligner à droite', '<p class="ta-right">Venez</p>'],
])('le bouton %s donne le bon HTML', async (bouton, attendu) => {
  const { zone, user } = await ouvrir('<p>Venez</p>');
  toutSelectionner(zone);
  await user.click(screen.getByRole('button', { name: bouton }));
  await waitFor(() => expect(html).toBe(attendu));
  expect(screen.getByRole('button', { name: bouton })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('titre, sous-titre, citation et texte', async () => {
  const { zone, user } = await ouvrir('<p>Venez</p>');
  zone.focus();
  const style = screen.getByRole('combobox', { name: 'Style du paragraphe' });

  await user.selectOptions(style, 'Titre');
  expect(html).toBe('<h2>Venez</h2>');
  await user.selectOptions(style, 'Citation');
  expect(html).toBe('<blockquote><p>Venez</p></blockquote>');
  await user.selectOptions(style, 'Sous-titre');
  expect(html).toBe('<h3>Venez</h3>');
  await user.selectOptions(style, 'Texte');
  expect(html).toBe('<p>Venez</p>');
});

test('annuler puis refaire', async () => {
  const { zone, user } = await ouvrir('<p>Venez</p>');
  toutSelectionner(zone);
  expect(screen.getByRole('button', { name: 'Annuler' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Gras' }));
  await user.click(screen.getByRole('button', { name: 'Annuler' }));
  expect(html).toBe('<p>Venez</p>');
  await user.click(screen.getByRole('button', { name: 'Refaire' }));
  expect(html).toBe('<p><strong>Venez</strong></p>');
});

test('un lien : refuse une adresse fausse, complète https, se retire', async () => {
  const { zone, user } = await ouvrir('<p>Venez</p>');
  toutSelectionner(zone);
  await user.click(screen.getByRole('button', { name: 'Lien' }));
  const adresse = await screen.findByLabelText('Adresse');
  await user.type(adresse, 'javascript:x()');
  await user.click(screen.getByRole('button', { name: 'Ajouter le lien' }));
  expect(screen.getByRole('alert')).toHaveTextContent('pas valable');

  await user.clear(adresse);
  await user.type(adresse, 'guisstalli.com');
  await user.click(screen.getByRole('button', { name: 'Ajouter le lien' }));
  await waitFor(() =>
    expect(html).toBe('<p><a href="https://guisstalli.com">Venez</a></p>'),
  );

  await user.click(screen.getByRole('button', { name: 'Lien' }));
  await user.click(
    await screen.findByRole('button', { name: 'Retirer le lien' }),
  );
  await waitFor(() => expect(html).toBe('<p>Venez</p>'));
});

test('sans sélection, le lien écrit son adresse', async () => {
  const { user } = await ouvrir('');
  await user.click(screen.getByRole('button', { name: 'Lien' }));
  await user.type(await screen.findByLabelText('Adresse'), 'info@guiss.sn');
  await user.click(screen.getByRole('button', { name: 'Ajouter le lien' }));
  await waitFor(() =>
    expect(html).toBe(
      '<p><a href="mailto:info@guiss.sn">info@guiss.sn</a></p>',
    ),
  );
});

test('une image est envoyée puis placée avec son auteur en légende', async () => {
  vi.stubGlobal('createImageBitmap', () =>
    Promise.resolve({ width: 900, height: 600, close: () => undefined }),
  );
  const { user } = await ouvrir('<p>Venez</p>');
  await user.click(screen.getByRole('button', { name: 'Image' }));
  const inserer = await screen.findByRole('button', {
    name: 'Insérer l’image',
  });
  await user.upload(
    screen.getByLabelText('Fichier'),
    new File(['x'], 'a.png', { type: 'image/png' }),
  );
  await user.type(screen.getByLabelText('Ce que montre l’image'), 'File');
  expect(inserer).toBeDisabled();
  await user.type(screen.getByLabelText('Auteur et licence'), 'Awa');
  await user.click(inserer);

  await waitFor(() =>
    expect(html).toContain(
      `<figure><img src="${mockImageEvenement.url_1600}" alt="${mockImageEvenement.alt}"><figcaption>Awa Ndiaye</figcaption></figure>`,
    ),
  );
});

test('un texte collé depuis Word arrive propre', async () => {
  const { zone } = await ouvrir('');
  zone.focus();
  fireEvent.paste(zone, {
    clipboardData: {
      types: ['text/html'],
      getData: (type: string) =>
        type === 'text/html'
          ? '<p class=MsoNormal style="color:red"><b>Bonjour</b><o:p></o:p> à tous</p>'
          : '',
    },
  });
  await waitFor(() =>
    expect(html).toBe('<p><strong>Bonjour</strong> à tous</p>'),
  );
  expect(screen.getByText(/3 mots/)).toBeVisible();
});

test('Ctrl+B met en gras sans replier le menu latéral', async () => {
  const menu = vi.fn();
  window.addEventListener('keydown', menu);
  const { zone } = await ouvrir('<p>Venez</p>');
  toutSelectionner(zone);
  menu.mockClear();
  fireEvent.keyDown(zone, { key: 'b', code: 'KeyB', ctrlKey: true });
  window.removeEventListener('keydown', menu);
  await waitFor(() => expect(html).toBe('<p><strong>Venez</strong></p>'));
  expect(menu).not.toHaveBeenCalled();
});
