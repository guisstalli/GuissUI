import { describe, expect, test } from 'vitest';

import { rtlRender, screen } from '@/testing/test-utils';

import { TruncationNotice } from '../truncation-notice';

describe('TruncationNotice', () => {
  test('annonce « N premiers sur TOTAL » quand la liste est tronquée', () => {
    rtlRender(<TruncationNotice shown={100} total={132} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      '100 premiers sur 132',
    );
  });

  test('ne montre rien quand tout est chargé', () => {
    rtlRender(<TruncationNotice shown={42} total={42} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('ne montre rien tant que le total est inconnu', () => {
    rtlRender(<TruncationNotice shown={10} total={undefined} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
