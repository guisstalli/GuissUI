import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { signIn } from 'next-auth/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LoginForm } from '../login-form';

vi.mock('next-auth/react', async () => ({
  ...(await vi.importActual<typeof import('next-auth/react')>(
    'next-auth/react',
  )),
  signIn: vi.fn(),
}));

async function soumettreAvec(error: string) {
  vi.mocked(signIn).mockResolvedValue({
    error,
    status: 401,
    ok: false,
    url: null,
  });
  render(<LoginForm />);
  await userEvent.type(screen.getByLabelText(/e-mail/i), 'a@exemple.sn');
  await userEvent.type(
    screen.getByLabelText(/mot de passe/i, { selector: 'input' }),
    'motdepasse',
  );
  await userEvent.click(screen.getByRole('button', { name: /connect/i }));
  return screen.findByRole('alert');
}

describe('LoginForm — message selon la cause', () => {
  beforeEach(() => vi.mocked(signIn).mockReset());

  it.each([
    ['CredentialsSignin', /identifiants incorrects/i],
    ['LIMITE_ATTEINTE:42', /trop de tentatives.*42 secondes/i],
    ['LIMITE_ATTEINTE:', /trop de tentatives.*quelques instants/i],
    ['SERVICE_INDISPONIBLE', /service.*indisponible/i],
  ])('%s', async (code, attendu) => {
    expect(await soumettreAvec(code)).toHaveTextContent(attendu);
  });
});
