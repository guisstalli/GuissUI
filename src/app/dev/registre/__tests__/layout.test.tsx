import { render, screen } from '@testing-library/react';

import RegistreLayout from '../layout';

const notFoundMock = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
);
vi.mock('next/navigation', () => ({ notFound: notFoundMock }));

describe('layout /dev/registre', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    notFoundMock.mockClear();
  });

  test('affiche la page hors production', () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(
      <RegistreLayout>
        <p>contenu</p>
      </RegistreLayout>,
    );
    expect(screen.getByText('contenu')).toBeInTheDocument();
  });

  test('renvoie un 404 en production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => RegistreLayout({ children: null })).toThrow('NEXT_NOT_FOUND');
    expect(notFoundMock).toHaveBeenCalled();
  });

  test('reste accessible en production avec le drapeau explicite', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_ENABLE_DEV_PAGES', 'true');
    expect(() => RegistreLayout({ children: null })).not.toThrow();
  });
});
