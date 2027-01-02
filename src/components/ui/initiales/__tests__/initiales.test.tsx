import { expect, test } from 'vitest';

import { rtlRender, screen } from '@/testing/test-utils';

import { Initiales } from '../initiales';

test("écrit les initiales, cachées aux lecteurs d'écran : le nom est à côté", () => {
  rtlRender(<Initiales nom="Awa Essai" type="enfant" />);
  const pastille = screen.getByText('AE');
  expect(pastille).toHaveAttribute('aria-hidden', 'true');
  expect(pastille).toHaveClass('bg-enfant-subtle');
});
