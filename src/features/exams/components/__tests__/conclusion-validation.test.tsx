/**
 * PRE-8 : l'agent de saisie PRÉPARE la conclusion, un médecin la VALIDE.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { FormProvider, useForm } from 'react-hook-form';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';

import type { ConclusionApi } from '../../types/api-schemas';
import {
  actionConclusionPourRole,
  conclusionAViser,
  conclusionARevalider,
  conclusionEstAValider,
  extraireConclusionNonValidee,
  libelleValidation,
} from '../../utils/conclusion-status';
import { AdultExamConclusionPanel } from '../adult-exam-conclusion-panel';
import { ChildExamConclusionPanel } from '../child-exam-conclusion-panel';

const utilisateur = vi.hoisted(() => ({ role: 'DATA_ENTRY' }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { role: utilisateur.role } }),
}));
vi.mock('@/components/ui/icd-selector', () => ({ ICDSelector: () => null }));
vi.mock('@/components/ui/dictation/dictable-field', () => ({
  DictableField: () => null,
}));

function Cadre({ children }: { children: React.ReactNode }) {
  const form = useForm();
  return (
    <QueryWrapper>
      <FormProvider {...form}>{children}</FormProvider>
    </QueryWrapper>
  );
}

const preparee: ConclusionApi = {
  observation: 'Myopie légère',
  statut_validation: 'a_valider',
};
const ancienne: ConclusionApi = {
  observation: 'Normal',
  statut_validation: 'validee',
  valide_par: null,
  a_viser: true,
};
const revalidation: ConclusionApi = {
  ...preparee,
  valide_par: { id: 7, nom_affiche: 'Dr Aïssatou Wane' },
};
const validee: ConclusionApi = {
  observation: 'Normal',
  statut_validation: 'validee',
  valide_par: { id: 7, nom_affiche: 'Dr Aïssatou Wane' },
  a_viser: false,
  valide_le: '2026-12-16T10:00:00Z',
};

describe('statut d’une conclusion', () => {
  test('« à valider » se lit sur statut_validation seul', () => {
    expect(conclusionEstAValider(preparee)).toBe(true);
    expect(conclusionEstAValider({ statut_validation: 'a_valider' })).toBe(
      true,
    );
    expect(conclusionEstAValider(validee)).toBe(false);
    // Rétrocompatibilité : une conclusion sans statut n'est jamais invalidée.
    expect(conclusionEstAValider({ observation: 'Normal' })).toBe(false);
    expect(conclusionEstAValider(null)).toBe(false);
  });

  test('« à viser » : se lit sur le booléen a_viser de l’API', () => {
    expect(conclusionAViser(ancienne)).toBe(true);
    expect(conclusionAViser(validee)).toBe(false);
    // `valide_par` vide ne suffit plus : seul l'API sait si la saisie en est l'auteur.
    expect(conclusionAViser({ observation: 'Normal', valide_par: null })).toBe(
      false,
    );
  });

  test('« à revalider » : déjà visée, repassée à valider', () => {
    expect(conclusionARevalider(revalidation)).toBe(true);
    expect(conclusionARevalider(preparee)).toBe(false);
  });

  test('libellé de validation : « Validée par Dr X le … »', () => {
    expect(libelleValidation(validee)).toMatch(
      /^Validée par Dr Aïssatou Wane le \d{2}\/\d{2}\/2026$/,
    );
    expect(libelleValidation(preparee)).toBeNull();
  });

  test('le libellé affiche nom_affiche tel quel, sans « Dr » ajouté', () => {
    expect(
      libelleValidation({
        ...validee,
        valide_par: { id: 9, nom_affiche: 'Médecin #9' },
      }),
    ).toMatch(/^Validée par Médecin #9 le /);
    expect(
      libelleValidation({
        ...validee,
        valide_par: { id: 9, nom_affiche: 'Aïssatou Wane' },
      }),
    ).toMatch(/^Validée par Aïssatou Wane le /);
  });

  test('erreur 400 conclusion_non_validee reconnue', () => {
    expect(
      extraireConclusionNonValidee({
        data: { code: 'conclusion_non_validee' },
      }),
    ).toBe('La conclusion doit être validée par un médecin');
    expect(
      extraireConclusionNonValidee({
        data: { code: 'conclusion_non_validee', detail: 'Validez d’abord.' },
      }),
    ).toBe('Validez d’abord.');
    expect(
      extraireConclusionNonValidee({ data: { code: 'autre' } }),
    ).toBeNull();
  });

  test.each([
    ['DATA_ENTRY', 'preparer'],
    ['DOCTEUR', 'valider'],
    ['SUPERUSER', 'valider'],
    ['TECHNICIEN', 'sauvegarder'],
    ['ADMIN', 'sauvegarder'],
  ])('le rôle %s a l’action « %s »', (role, action) => {
    expect(actionConclusionPourRole(role)).toBe(action);
  });
});

describe('panneau de conclusion adulte', () => {
  beforeEach(() => {
    utilisateur.role = 'DATA_ENTRY';
  });

  const rendre = (conclusion: ConclusionApi | null = null) =>
    render(
      <Cadre>
        <AdultExamConclusionPanel
          handleSaveSection={vi.fn()}
          isSaving={false}
          conclusion={conclusion}
          examId={12}
        />
      </Cadre>,
    );

  test('l’agent de saisie « prépare » la conclusion', () => {
    rendre();
    expect(
      screen.getByRole('button', { name: 'Préparer la conclusion' }),
    ).toBeInTheDocument();
  });

  test('après enregistrement par la saisie : « Enregistré — à valider par un médecin »', () => {
    rendre(preparee);
    expect(
      screen.getByText('Enregistré — à valider par un médecin'),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      /aucun certificat ni aucune aptitude/i,
    );
    expect(
      screen.queryByRole('button', { name: 'Valider la conclusion' }),
    ).not.toBeInTheDocument();
  });

  test('au médecin, le bandeau demande de relire puis valider', () => {
    utilisateur.role = 'DOCTEUR';
    rendre(preparee);
    expect(screen.getByText('À valider par un médecin')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/relisez/i);
  });

  test('D39 : une conclusion déjà visée puis modifiée est « à revalider »', () => {
    rendre(revalidation);
    expect(
      screen.getByText('Conclusion à revalider par un médecin'),
    ).toBeInTheDocument();
  });

  test('« à viser » : jamais le bandeau bloquant « aucune aptitude ne sort »', () => {
    // Pour la saisie : simple information (validée), aucun blocage.
    rendre(ancienne);
    expect(screen.queryByText(/aucune aptitude/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/aucun certificat/i)).not.toBeInTheDocument();
  });

  test('« à viser » : le médecin voit une simple information, avec le bouton pour viser', () => {
    utilisateur.role = 'DOCTEUR';
    rendre(ancienne);
    expect(screen.getByText('À viser par un médecin')).toBeInTheDocument();
    expect(screen.queryByText(/aucune aptitude/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/aucun certificat/i)).not.toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: 'Valider la conclusion' }).length,
    ).toBeGreaterThan(0);
  });

  test('sans conclusion en attente, aucun bandeau d’alerte', () => {
    rendre(null);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('conclusion validée : « Validée par Dr … le … » et pas de bouton de validation', () => {
    utilisateur.role = 'DOCTEUR';
    rendre(validee);
    expect(screen.getByRole('status')).toHaveTextContent(
      /Validée par Dr Aïssatou Wane le/,
    );
    expect(
      screen.getAllByRole('button', { name: /valider la conclusion/i }),
    ).toHaveLength(1); // le bouton d'enregistrement du médecin
  });

  test('le médecin voit le bouton dédié et il appelle l’API, puis recharge', async () => {
    utilisateur.role = 'DOCTEUR';
    const appels: string[] = [];
    server.use(
      http.post(
        `${env.API_URL}/depistage/examens/adultes/12/conclusion/valider/`,
        () => {
          appels.push('valider');
          return HttpResponse.json({});
        },
      ),
    );
    rendre(preparee);
    const boutons = screen.getAllByRole('button', {
      name: 'Valider la conclusion',
    });
    expect(boutons).toHaveLength(2); // dédié + enregistrement du médecin
    await userEvent.click(boutons[0]);
    await waitFor(() => expect(appels).toEqual(['valider']));
  });

  test('conclusion « à viser » : le médecin peut la valider, la saisie non', () => {
    utilisateur.role = 'DOCTEUR';
    const { unmount } = rendre(ancienne);
    expect(
      screen.getAllByRole('button', { name: 'Valider la conclusion' }),
    ).toHaveLength(2);
    unmount();
    utilisateur.role = 'DATA_ENTRY';
    rendre(ancienne);
    expect(
      screen.queryByRole('button', { name: 'Valider la conclusion' }),
    ).not.toBeInTheDocument();
  });
});

describe('panneau de conclusion enfant', () => {
  test('même vocabulaire que l’adulte', () => {
    utilisateur.role = 'DATA_ENTRY';
    render(
      <Cadre>
        <ChildExamConclusionPanel
          examId="12"
          isSaving={false}
          onRequestSave={vi.fn()}
          conclusion={preparee}
        />
      </Cadre>,
    );
    expect(
      screen.getByRole('button', { name: 'Préparer la conclusion' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Enregistré — à valider par un médecin'),
    ).toBeInTheDocument();
  });
});
