/**
 * Bandeau de validation : le message de revalidation dit que la CONCLUSION ou une mesure a changé.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import type { ConclusionApi } from '../../types/api-schemas';
import { ConclusionValidationBandeau } from '../conclusion-validation-bandeau';

const utilisateur = vi.hoisted(() => ({ role: 'DOCTEUR' }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { role: utilisateur.role } }),
}));

const aRevalider: ConclusionApi = {
  observation: 'Normal',
  statut_validation: 'a_valider',
  valide_par: { id: 7, nom_affiche: 'Dr Aïssatou Wane' },
};

describe('ConclusionValidationBandeau', () => {
  test('le médecin lit que la conclusion ou une mesure a été modifiée depuis sa validation', () => {
    utilisateur.role = 'DOCTEUR';
    render(<ConclusionValidationBandeau conclusion={aRevalider} />);

    expect(
      screen.getByText(
        /La conclusion ou une mesure a été modifiée depuis votre validation/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/^Une mesure a été modifiée/),
    ).not.toBeInTheDocument();
  });
});
