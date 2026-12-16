/**
 * PRE-8 : l'agent de saisie PRÉPARE la conclusion, un médecin la VALIDE.
 */
import { render, screen } from '@testing-library/react';
import { FormProvider, useForm } from 'react-hook-form';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { ConclusionApi } from '../../types/api-schemas';
import {
  actionConclusionPourRole,
  conclusionEstAValider,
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
  return <FormProvider {...form}>{children}</FormProvider>;
}

const preparee: ConclusionApi = {
  observation: 'Myopie légère',
  statut_validation: 'a_valider',
};

describe('statut d’une conclusion', () => {
  test('« à valider » seulement si elle est remplie ET marquée à valider', () => {
    expect(conclusionEstAValider(preparee)).toBe(true);
    expect(conclusionEstAValider({ statut_validation: 'a_valider' })).toBe(
      false,
    );
    expect(
      conclusionEstAValider({ ...preparee, statut_validation: 'validee' }),
    ).toBe(false);
    // Rétrocompatibilité : une conclusion sans statut n'est jamais invalidée.
    expect(conclusionEstAValider({ observation: 'Normal' })).toBe(false);
    expect(conclusionEstAValider(null)).toBe(false);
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

  const rendre = (aValider = false) =>
    render(
      <Cadre>
        <AdultExamConclusionPanel
          handleSaveSection={vi.fn()}
          isSaving={false}
          conclusionAValider={aValider}
        />
      </Cadre>,
    );

  test('l’agent de saisie « prépare » la conclusion', () => {
    rendre();
    expect(
      screen.getByRole('button', { name: 'Préparer la conclusion' }),
    ).toBeInTheDocument();
  });

  test('le médecin « valide » la conclusion', () => {
    utilisateur.role = 'DOCTEUR';
    rendre();
    expect(
      screen.getByRole('button', { name: 'Valider la conclusion' }),
    ).toBeInTheDocument();
  });

  test('une conclusion préparée affiche « À valider par un médecin » et dit que rien ne sort', () => {
    rendre(true);
    expect(screen.getByText('À valider par un médecin')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      /aucun certificat ni aucune aptitude/i,
    );
  });

  test('au médecin, le bandeau demande de relire puis valider', () => {
    utilisateur.role = 'DOCTEUR';
    rendre(true);
    expect(screen.getByRole('status')).toHaveTextContent(/relisez-la/i);
  });

  test('sans conclusion en attente, aucun bandeau', () => {
    rendre(false);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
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
          conclusionAValider
        />
      </Cadre>,
    );
    expect(
      screen.getByRole('button', { name: 'Préparer la conclusion' }),
    ).toBeInTheDocument();
    expect(screen.getByText('À valider par un médecin')).toBeInTheDocument();
  });
});
