import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';

import { monterFormulaire } from '../../utils/__tests__/formulaire-examen';
import { AdultExamTechnicalPanel } from '../adult-exam-technical-panel';
import { ChildExamTechnicalPanel } from '../child-exam-technical-panel';

const RETINOSCOPIE = {
  retino_focale_h: 2,
  retino_focale_v: 3,
  retino_axe: 90,
};

const panneau = {
  adulte: (lecture: boolean) => (
    <AdultExamTechnicalPanel
      technicalSubsection="refraction"
      setTechnicalSubsection={vi.fn()}
      sectionStatus={{
        technical: {
          acuity: false,
          refraction: true,
          tension: false,
          pachymetry: false,
        },
        clinical: {
          plaintes: false,
          biomicroscopy: false,
          perimetry: false,
          attachments: false,
        },
        conclusion: false,
      }}
      lectureSeule={lecture}
      pied={null}
    />
  ),
  enfant: (lecture: boolean) => (
    <ChildExamTechnicalPanel
      technicalSubsection="refraction"
      setTechnicalSubsection={vi.fn()}
      faits={undefined}
      alertes={[]}
      lecture={lecture}
      isSaving={false}
      handleSaveTechnical={vi.fn(async () => true)}
      onContinuer={vi.fn()}
    />
  ),
};
const bouton = () => screen.getByRole('button', { name: /^Rétinoscopie/ });
const focale = () =>
  screen.queryByRole('textbox', { name: 'Sans cycloplégie, focale H (D)' });

test.each(['adulte', 'enfant'] as const)(
  '%s : une rétinoscopie arrivée après l’ouverture se montre',
  async (type) => {
    const { form } = monterFormulaire(panneau[type](false), { refraction: {} });
    expect(bouton()).toHaveAttribute('aria-expanded', 'false');
    expect(bouton()).not.toHaveTextContent('Renseigné');

    // Le serveur répond après le premier affichage, champ par champ.
    act(() => {
      Object.entries(RETINOSCOPIE).forEach(([champ, valeur]) =>
        form.setValue(`refraction.${champ}` as never, valeur as never),
      );
    });

    expect(bouton()).toHaveTextContent('Renseigné');
    expect(focale()).toHaveValue('2');

    // Vider les champs ne referme pas le bloc sous les doigts ; la personne, si.
    await userEvent.clear(focale()!);
    expect(focale()).toBeInTheDocument();
    await userEvent.click(bouton());
    expect(focale()).not.toBeInTheDocument();
    expect(bouton()).toHaveTextContent('Renseigné');
  },
);

test.each(['adulte', 'enfant'] as const)(
  '%s terminé : la rétinoscopie se lit, se referme et se rouvre, sans se changer',
  async (type) => {
    monterFormulaire(panneau[type](true), { refraction: RETINOSCOPIE });
    expect(focale()).toHaveValue('2');
    expect(focale()).toBeDisabled();
    await userEvent.click(bouton());
    expect(focale()).not.toBeInTheDocument();
    await userEvent.click(bouton());
    expect(focale()).toBeDisabled();

    for (const champ of screen.getAllByRole('textbox')) {
      expect(champ).toBeDisabled();
    }
    for (const choix of screen.getAllByRole('radio')) {
      expect(choix).toBeDisabled();
    }
  },
);
