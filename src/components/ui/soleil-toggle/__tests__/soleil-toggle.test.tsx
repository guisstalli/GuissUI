import { beforeEach, describe, expect, test } from 'vitest';

import { useSoleilStore } from '@/stores/soleil-store';
import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import { SoleilToggle } from '../soleil-toggle';

beforeEach(() => {
  useSoleilStore.getState().set(false);
});

describe('SoleilToggle', () => {
  test('bascule le mode et le signale aux lecteurs d’écran', async () => {
    const user = userEvent.setup();
    rtlRender(<SoleilToggle />);
    const bouton = screen.getByRole('button', { name: 'Mode plein soleil' });
    expect(bouton).toHaveAttribute('aria-pressed', 'false');

    await user.click(bouton);

    expect(bouton).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement).toHaveClass('soleil');
  });

  test('se commande au clavier', async () => {
    const user = userEvent.setup();
    rtlRender(<SoleilToggle />);

    await user.tab();
    await user.keyboard('{Enter}');

    expect(document.documentElement).toHaveClass('soleil');
  });
});
