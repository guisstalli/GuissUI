import { describe, expect, test, vi } from 'vitest';

import { SITE_PUBLIC } from '@/config/site-public';
import { rtlRender, screen, userEvent, within } from '@/testing/test-utils';

import { CoquePublique } from '../coque-publique';

describe('CoquePublique', () => {
  test('marque la rubrique ouverte et renvoie vers le site public', () => {
    rtlRender(<CoquePublique rubrique="journees">contenu</CoquePublique>);

    const menu = screen.getByRole('navigation', { name: 'Menu principal' });
    expect(
      within(menu).getByRole('link', { current: 'page' }),
    ).toHaveTextContent('Journées');
    expect(
      within(menu).getByRole('link', { name: 'Journées' }),
    ).toHaveAttribute('href', 'https://site.exemple.test/fr/journees');
    expect(within(menu).getByRole('link', { name: 'Contact' })).toHaveAttribute(
      'href',
      SITE_PUBLIC.contact,
    );
    expect(SITE_PUBLIC.contact).toBe('https://site.exemple.test/fr/contact');
    expect(screen.getByRole('main')).toHaveTextContent('contenu');
    expect(
      screen.getByRole('link', { name: '+221 78 175 30 30' }),
    ).toHaveAttribute('href', 'tel:+221781753030');
  });

  test('sans rubrique, aucun lien n’est marqué', () => {
    rtlRender(<CoquePublique>contenu</CoquePublique>);
    expect(
      screen.queryByRole('link', { current: 'page' }),
    ).not.toBeInTheDocument();
  });

  test('le menu du téléphone s’ouvre, se ferme avec Échap et rend le focus', async () => {
    const user = userEvent.setup();
    rtlRender(<CoquePublique rubrique="rendez-vous">contenu</CoquePublique>);
    const bouton = screen.getByRole('button', { name: 'Ouvrir le menu' });
    expect(bouton).toHaveAttribute('aria-expanded', 'false');

    await user.click(bouton);
    const menu = screen.getByRole('navigation', { name: 'Menu du téléphone' });
    expect(within(menu).getAllByRole('link')).toHaveLength(6);
    expect(bouton).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('a{Escape}');
    expect(menu).not.toBeInTheDocument();
    expect(bouton).toHaveFocus();
  });

  test('choisir une page referme le menu du téléphone', async () => {
    const user = userEvent.setup();
    rtlRender(<CoquePublique>contenu</CoquePublique>);
    await user.click(screen.getByRole('button', { name: 'Ouvrir le menu' }));
    const menu = screen.getByRole('navigation', { name: 'Menu du téléphone' });
    const lien = within(menu).getByRole('link', { name: 'Journées' });
    lien.addEventListener('click', (e) => e.preventDefault());
    await user.click(lien);
    expect(menu).not.toBeInTheDocument();
  });
});

describe('adresse du site public', () => {
  test.each([
    ['', undefined],
    ['https://site.exemple.test/', 'https://site.exemple.test'],
  ])('« %s » donne %s', async (valeur, attendue) => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_SITE_PUBLIC_URL', valeur);
    const { clientEnv } = await import('@/config/env');
    expect(clientEnv.SITE_PUBLIC_URL).toBe(attendue);
    vi.unstubAllEnvs();
  });

  test('sans adresse, le menu ne garde que les pages de l’application', async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_SITE_PUBLIC_URL', '');
    const { ACCUEIL_PUBLIC, MENU_PUBLIC } = await import(
      '@/config/site-public'
    );
    expect(MENU_PUBLIC.map(({ href }) => href)).toEqual([
      '/public/evenements',
      '/public/rendez-vous',
    ]);
    expect(ACCUEIL_PUBLIC).toBe('/public/rendez-vous');
    vi.unstubAllEnvs();
  });
});
