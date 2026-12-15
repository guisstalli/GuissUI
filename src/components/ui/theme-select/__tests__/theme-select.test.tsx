import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import userEvent from '@testing-library/user-event';
import { ThemeProvider } from 'next-themes';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useSoleilStore } from '@/stores/soleil-store';
import { rtlRender, screen } from '@/testing/test-utils';

import { ThemeSelect } from '../theme-select';

function installerMatchMedia(sombre: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('dark') ? sombre : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    onchange: null,
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

function afficher() {
  rtlRender(
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <ThemeSelect />
    </ThemeProvider>,
  );
}

describe('Choix du thème', () => {
  beforeEach(() => {
    document.documentElement.className = '';
    document.documentElement.removeAttribute('style');
    window.localStorage.clear();
    useSoleilStore.setState({ actif: false });
    installerMatchMedia(false);
  });

  test('suit le système par défaut : sombre si le système est sombre', async () => {
    installerMatchMedia(true);
    afficher();

    expect(await screen.findByRole('radio', { name: 'Système' })).toBeChecked();
    expect(document.documentElement).toHaveClass('dark');
  });

  test('suit le système par défaut : clair si le système est clair', async () => {
    afficher();

    expect(await screen.findByRole('radio', { name: 'Système' })).toBeChecked();
    expect(document.documentElement).not.toHaveClass('dark');
  });

  test("l'interrupteur bascule en sombre puis en clair, et garde le choix", async () => {
    const user = userEvent.setup();
    afficher();

    await user.click(await screen.findByRole('radio', { name: 'Sombre' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(window.localStorage.getItem('theme')).toBe('dark');

    await user.click(screen.getByRole('radio', { name: 'Clair' }));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(window.localStorage.getItem('theme')).toBe('light');
    expect(screen.getByRole('radio', { name: 'Clair' })).toBeChecked();
  });

  test("un choix clair l'emporte sur un système sombre", async () => {
    installerMatchMedia(true);
    const user = userEvent.setup();
    afficher();

    await user.click(await screen.findByRole('radio', { name: 'Clair' }));
    expect(document.documentElement).not.toHaveClass('dark');
  });

  test('le plein soleil reste prioritaire : la note le rappelle et la classe soleil est conservée', async () => {
    document.documentElement.classList.add('soleil');
    useSoleilStore.setState({ actif: true });
    const user = userEvent.setup();
    afficher();

    await user.click(await screen.findByRole('radio', { name: 'Sombre' }));
    expect(document.documentElement).toHaveClass('dark', 'soleil');
    expect(screen.getByText(/plein soleil est actif/)).toBeVisible();
  });
});

describe('Priorité du plein soleil sur le sombre (feuilles de style)', () => {
  test('les jetons sombres et la variante dark: ignorent la classe soleil', () => {
    const css = readFileSync(
      resolve(process.cwd(), 'src/styles/globals.css'),
      'utf8',
    );
    const tailwind = readFileSync(
      resolve(process.cwd(), 'tailwind.config.cjs'),
      'utf8',
    );

    expect(css).toContain('.dark:not(.soleil) {');
    expect(css).not.toMatch(/^\.dark \{/m);
    expect(tailwind).toContain('.dark:not(.soleil)');
  });

  test('chaque jeton de série clair a son jeton sombre', () => {
    const css = readFileSync(
      resolve(process.cwd(), 'src/styles/globals.css'),
      'utf8',
    );
    const sombre = css.slice(css.indexOf('.dark:not(.soleil) {'));
    for (const jeton of [
      'serie-adulte',
      'serie-enfant',
      'serie-conducteur',
      'serie-ocre',
      'serie-autre',
      'filet',
      'vert-dossier',
    ]) {
      expect(sombre).toContain(`--${jeton}:`);
    }
  });
});
