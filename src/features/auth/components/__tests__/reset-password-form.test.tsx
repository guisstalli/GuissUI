import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { server } from '@/testing/mocks/server';

// Suppress next-auth telemetry fetch that causes URLSearchParams errors in jsdom
vi.mock('next-auth/react', async () => {
  const actual =
    await vi.importActual<typeof import('next-auth/react')>('next-auth/react');
  return {
    ...actual,
    getSession: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
  };
});

// next/navigation is already mocked globally in setup-tests.ts with:
//   useRouter: () => ({ push: vi.fn(), replace: vi.fn() })
//   useSearchParams: () => ({ get: vi.fn() })
// We override useSearchParams per-describe to control the token value.
const adresse = vi.hoisted(() => ({ token: 'valid-token-abc' }));

vi.mock('next/navigation', async () => {
  const actual = await vi.importActual('next/navigation');
  return {
    ...actual,
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    usePathname: () => '/auth/reset-password',
    // Default: provide a valid token
    useSearchParams: () => ({
      get: (key: string) => (key === 'token' ? adresse.token : null),
    }),
  };
});

import { ResetPasswordForm } from '../reset-password-form';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

function renderForm() {
  return render(<ResetPasswordForm />, { wrapper: createWrapper() });
}

describe('ResetPasswordForm — with valid token', () => {
  test('renders the password fields and submit button when a token is present', () => {
    renderForm();

    expect(screen.getByLabelText(/^nouveau mot de passe/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/le même, une seconde fois/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^changer le mot de passe/i }),
    ).toBeInTheDocument();
  });

  test('shows a validation error when the new password is too short', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText(/^nouveau mot de passe/i), 'short');
    await user.type(
      screen.getByLabelText(/le même, une seconde fois/i),
      'short',
    );
    await user.click(
      screen.getByRole('button', { name: /^changer le mot de passe/i }),
    );

    expect(
      await screen.findByText('Trop court : il faut 8 caractères au moins.'),
    ).toBeInTheDocument();
  });

  test('shows a validation error when passwords do not match', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(
      screen.getByLabelText(/^nouveau mot de passe/i),
      'Secure@123',
    );
    await user.type(
      screen.getByLabelText(/le même, une seconde fois/i),
      'Different@999',
    );
    await user.click(
      screen.getByRole('button', { name: /^changer le mot de passe/i }),
    );

    expect(
      await screen.findByText('Les deux mots de passe sont différents.'),
    ).toBeInTheDocument();
  });

  test('sends token and new_password to the confirm endpoint', async () => {
    let capturedBody: Record<string, unknown> | null = null;
    server.use(
      http.post(
        'http://localhost:8000/users/password/reset/confirm/',
        async ({ request }) => {
          capturedBody = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({ detail: 'Password reset successful.' });
        },
      ),
    );

    const user = userEvent.setup();
    renderForm();

    await user.type(
      screen.getByLabelText(/^nouveau mot de passe/i),
      'Secure@123',
    );
    await user.type(
      screen.getByLabelText(/le même, une seconde fois/i),
      'Secure@123',
    );
    await user.click(
      screen.getByRole('button', { name: /^changer le mot de passe/i }),
    );

    await waitFor(() => {
      expect(capturedBody).not.toBeNull();
    });

    const body = capturedBody as {
      token?: string;
      new_password?: string;
    } | null;
    expect(body?.token).toBe('valid-token-abc');
    expect(body?.new_password).toBe('Secure@123');

    // Réussite dite sur place : la page de connexion ne la montrait pas.
    const reussite = await screen.findByRole('status');
    expect(reussite).toHaveTextContent('Mot de passe changé.');
    expect(reussite).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/auth/login',
    );
  });

  const soumettre = async (detail: string) => {
    server.use(
      http.post('http://localhost:8000/users/password/reset/confirm/', () =>
        HttpResponse.json({ detail }, { status: 400 }),
      ),
    );
    const user = userEvent.setup();
    renderForm();
    await user.type(
      screen.getByLabelText(/^nouveau mot de passe/i),
      'Secure@123',
    );
    await user.type(
      screen.getByLabelText(/le même, une seconde fois/i),
      'Secure@123',
    );
    await user.click(
      screen.getByRole('button', { name: /^changer le mot de passe/i }),
    );
    return screen.findByRole('alert');
  };

  test('lien périmé : propose d’en demander un autre', async () => {
    expect(
      await soumettre('Lien de réinitialisation invalide ou expiré.'),
    ).toHaveTextContent('Ce lien ne marche plus. Demandez-en un nouveau.');
    expect(
      screen.getByRole('link', { name: 'Demander un nouveau lien' }),
    ).toHaveAttribute('href', '/auth/forgot-password');
    expect(
      screen.queryByLabelText(/^nouveau mot de passe/i),
    ).not.toBeInTheDocument();
  });

  test('mot de passe refusé : le formulaire reste, avec la raison', async () => {
    expect(
      await soumettre('Ce mot de passe est trop courant.'),
    ).toHaveTextContent('Ce mot de passe est trop courant.');
    expect(screen.getByLabelText(/^nouveau mot de passe/i)).toBeInTheDocument();
  });

  test("l'œil montre les deux mots de passe", async () => {
    const user = userEvent.setup();
    renderForm();
    const champs = [
      screen.getByLabelText(/^nouveau mot de passe/i),
      screen.getByLabelText(/le même, une seconde fois/i),
    ];
    const oeil = screen.getByRole('button', {
      name: 'Afficher le mot de passe',
    });

    champs.forEach((champ) =>
      expect(champ).toHaveAttribute('type', 'password'),
    );
    await user.click(oeil);
    expect(oeil).toHaveAttribute('aria-pressed', 'true');
    champs.forEach((champ) => expect(champ).toHaveAttribute('type', 'text'));
    await user.click(oeil);
    champs.forEach((champ) =>
      expect(champ).toHaveAttribute('type', 'password'),
    );
  });

  test('disables the submit button while the request is pending', async () => {
    let resolveRequest!: (r: Response) => void;
    server.use(
      http.post(
        'http://localhost:8000/users/password/reset/confirm/',
        () =>
          new Promise<Response>((resolve) => {
            resolveRequest = resolve;
          }),
      ),
    );

    const user = userEvent.setup();
    renderForm();

    await user.type(
      screen.getByLabelText(/^nouveau mot de passe/i),
      'Secure@123',
    );
    await user.type(
      screen.getByLabelText(/le même, une seconde fois/i),
      'Secure@123',
    );
    await user.click(
      screen.getByRole('button', { name: /^changer le mot de passe/i }),
    );

    await waitFor(() => {
      const btn = screen.getByRole('button', { name: /changement…/i });
      expect(btn).toBeDisabled();
    });

    resolveRequest(HttpResponse.json({ detail: 'ok' }) as unknown as Response);
  });
});

test('adresse sans jeton : lien mort, sans formulaire', () => {
  adresse.token = '';
  renderForm();
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Ce lien ne marche plus. Demandez-en un nouveau.',
  );
  expect(
    screen.getByRole('link', { name: 'Demander un nouveau lien' }),
  ).toBeInTheDocument();
  adresse.token = 'valid-token-abc';
});
