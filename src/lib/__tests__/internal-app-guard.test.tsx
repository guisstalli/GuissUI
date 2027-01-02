import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { InternalAppGuard } from '../internal-app-guard';

const mockPathname = vi.fn(() => '/');
const mockReplace = vi.fn();
const mockSession = vi.fn(() => ({ data: null, status: 'unauthenticated' }));

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname(),
  useRouter: () => ({ replace: mockReplace }),
}));

vi.mock('next-auth/react', () => ({
  useSession: () => mockSession(),
}));

describe('InternalAppGuard — visiteur sans session', () => {
  it.each(['/', '/patients', '/landing'])('protège %s', (chemin) => {
    mockPathname.mockReturnValue(chemin);

    render(
      <InternalAppGuard>
        <p>Page interne</p>
      </InternalAppGuard>,
    );

    expect(screen.queryByText('Page interne')).not.toBeInTheDocument();
    expect(screen.getByText(/Redirection vers la connexion/)).toBeVisible();
  });

  it('laisse passer les pages publiques', () => {
    mockPathname.mockReturnValue('/public/rendez-vous');

    render(
      <InternalAppGuard>
        <p>Prendre rendez-vous</p>
      </InternalAppGuard>,
    );

    expect(screen.getByText('Prendre rendez-vous')).toBeVisible();
  });
});

/**
 * P27 ter : l'agent de saisie n'a plus ni rendez-vous, ni facturation, ni
 * événements, ni assistant IA. Le menu les masque ; la garde ferme aussi
 * l'adresse tapée à la main.
 */
describe('InternalAppGuard — agent de saisie', () => {
  function connecte(role: string) {
    mockSession.mockReturnValue({
      data: { user: { id: '1', email: 'a@guiss.sn', name: 'A', role } },
      status: 'authenticated',
    } as never);
  }

  it.each([
    ['/facturation', 'billing.view'],
    ['/gestion/rendez-vous', 'appointments.read'],
    ['/gestion/evenements', 'events.gestion'],
    ['/assistant-ia', 'ai.chat.access'],
  ])('refuse %s à DATA_ENTRY et nomme le droit %s', (chemin, droit) => {
    mockReplace.mockClear();
    mockPathname.mockReturnValue(chemin);
    connecte('DATA_ENTRY');

    render(
      <InternalAppGuard>
        <p>Contenu fermé</p>
      </InternalAppGuard>,
    );

    expect(screen.queryByText('Contenu fermé')).not.toBeInTheDocument();
    expect(mockReplace).toHaveBeenCalledWith(`/unauthorized?droit=${droit}`);
  });

  it('renvoie un compte sans rôle interne vers la page de refus', () => {
    mockReplace.mockClear();
    mockPathname.mockReturnValue('/patients');
    connecte('AUTRE');

    render(
      <InternalAppGuard>
        <p>Contenu fermé</p>
      </InternalAppGuard>,
    );

    expect(mockReplace).toHaveBeenCalledWith('/unauthorized');
  });

  it("renvoie l'ADMIN hors de son espace vers sa vue d'ensemble", () => {
    mockReplace.mockClear();
    mockPathname.mockReturnValue('/patients');
    connecte('ADMIN');

    render(
      <InternalAppGuard>
        <p>Contenu fermé</p>
      </InternalAppGuard>,
    );

    expect(screen.queryByText('Contenu fermé')).not.toBeInTheDocument();
    expect(mockReplace).toHaveBeenCalledWith('/administration');
  });

  it("laisse l'ADMIN ouvrir son profil", () => {
    mockPathname.mockReturnValue('/profil');
    connecte('ADMIN');

    render(
      <InternalAppGuard>
        <p>Mon profil</p>
      </InternalAppGuard>,
    );

    expect(screen.getByText('Mon profil')).toBeVisible();
  });

  it('laisse DATA_ENTRY sur les patients et sur ses examens', () => {
    mockPathname.mockReturnValue('/patients');
    connecte('DATA_ENTRY');

    render(
      <InternalAppGuard>
        <p>Liste des patients</p>
      </InternalAppGuard>,
    );

    expect(screen.getByText('Liste des patients')).toBeVisible();
  });

  it("laisse l'accueil sur la facturation", () => {
    mockPathname.mockReturnValue('/facturation');
    connecte('STAFF');

    render(
      <InternalAppGuard>
        <p>Facturation</p>
      </InternalAppGuard>,
    );

    expect(screen.getByText('Facturation')).toBeVisible();
  });

  it("laisse l'ADMIN lire l'agenda", () => {
    mockPathname.mockReturnValue('/gestion/rendez-vous');
    connecte('ADMIN');

    render(
      <InternalAppGuard>
        <p>Agenda</p>
      </InternalAppGuard>,
    );

    expect(screen.getByText('Agenda')).toBeVisible();
  });
});
