import { render, screen } from '@testing-library/react';

import { BlocVu } from '../bloc-vu';

const BLOCS = ['od.bp_sg_anterieur', 'og.bp_sg_anterieur'] as const;

test('signale une seule fois les blocs affichés', () => {
  const onVu = vi.fn();
  const contenu = (
    <BlocVu blocs={BLOCS} onVu={onVu}>
      <p>Segment antérieur</p>
    </BlocVu>
  );
  const { rerender } = render(contenu);
  rerender(contenu);

  expect(screen.getByText('Segment antérieur')).toBeInTheDocument();
  expect(onVu.mock.calls.map(([bloc]) => bloc)).toEqual([...BLOCS]);
});
