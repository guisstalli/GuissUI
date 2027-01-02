import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getSession, signIn } from 'next-auth/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LoginForm } from '../login-form';

vi.mock('next-auth/react', async () => ({
  ...(await vi.importActual<typeof import('next-auth/react')>(
    'next-auth/react',
  )),
  signIn: vi.fn(),
  getSession: vi.fn(),
}));

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  returnTo: null as string | null,
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push }),
  useSearchParams: () => ({ get: () => navigation.returnTo }),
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
    [
      'CredentialsSignin',
      /^Adresse ou mot de passe incorrect\. Vérifiez les deux/,
    ],
    ['LIMITE_ATTEINTE:42', /trop de tentatives.*42 secondes/i],
    ['LIMITE_ATTEINTE:', /trop de tentatives.*quelques instants/i],
    ['SERVICE_INDISPONIBLE', /service.*indisponible/i],
  ])('%s', async (code, attendu) => {
    expect(await soumettreAvec(code)).toHaveTextContent(attendu);
  });
});

describe('LoginForm — champs', () => {
  it('dit ce qui manque, sans appeler le serveur', async () => {
    vi.mocked(signIn).mockReset();
    render(<LoginForm />);
    await userEvent.click(screen.getByRole('button', { name: /connect/i }));
    expect(
      await screen.findByText('Écrivez votre adresse e-mail.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Écrivez votre mot de passe.')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/e-mail/i), 'awa@exemple');
    expect(
      await screen.findByText('Adresse incomplète. Exemple : nom@exemple.sn'),
    ).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
  });
});

describe("LoginForm — page d'arrivée", () => {
  const connecter = async (role: string) => {
    navigation.push.mockReset();
    vi.mocked(signIn).mockResolvedValue({
      error: null,
      status: 200,
      ok: true,
      url: null,
    });
    vi.mocked(getSession).mockResolvedValue({
      user: { id: '1', role },
      expires: '',
    });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText(/e-mail/i), 'a@exemple.sn');
    await userEvent.type(
      screen.getByLabelText(/mot de passe/i, { selector: 'input' }),
      'motdepasse',
    );
    await userEvent.click(screen.getByRole('button', { name: /connect/i }));
    await waitFor(() => expect(navigation.push).toHaveBeenCalledTimes(1));
    return navigation.push.mock.calls[0][0];
  };

  it.each([
    ['DOCTEUR', '/tableau-de-bord'],
    ['STAFF', '/tableau-de-bord'],
    ['TECHNICIEN', '/ma-journee'],
    ['DATA_ENTRY', '/ma-journee'],
    ['ADMIN', '/administration'],
    ['SUPERUSER', '/administration'],
  ])('%s arrive sur %s', async (role, chemin) => {
    navigation.returnTo = null;
    expect(await connecter(role)).toBe(chemin);
  });

  it.each([
    ['/patients/12', '/patients/12'],
    ['//ailleurs.example', '/tableau-de-bord'],
    ['https://ailleurs.example', '/tableau-de-bord'],
  ])('page demandée %s : ouvre %s', async (demandee, chemin) => {
    navigation.returnTo = demandee;
    expect(await connecter('DOCTEUR')).toBe(chemin);
  });
});
