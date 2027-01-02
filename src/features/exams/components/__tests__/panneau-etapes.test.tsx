import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { etapesExamen } from '../../utils/etapes-examen';
import { PanneauEtapes } from '../panneau-etapes';

const droits = {
  patient: true,
  technique: true,
  clinique: true,
  conclusion: true,
};

function monter(
  props: Partial<React.ComponentProps<typeof PanneauEtapes>> = {},
) {
  const onOuvrir = vi.fn();
  render(
    <PanneauEtapes
      patient={{
        nom: 'Fictif Essai',
        age: 41,
        sexe: 'H',
        enfant: false,
        conducteur: true,
      }}
      dateExamen="2026-10-26T09:00:00Z"
      site="Thiès"
      termine={false}
      etapes={etapesExamen({
        droits,
        conducteur: true,
        active: 'technical',
        avancement: { antecedents: 'fait', experience: 'fait' },
      })}
      active="technical"
      onOuvrir={onOuvrir}
      retour={{ href: '/patients/2', texte: 'Retour au patient' }}
      {...props}
    />,
  );
  return { onOuvrir };
}

it('montre le patient, l’avancement et l’état écrit de chaque étape', async () => {
  const { onOuvrir } = monter();

  expect(screen.getByText('Fictif Essai')).toBeVisible();
  expect(screen.getByText('41 ans · homme')).toBeVisible();
  expect(screen.getByText('Conducteur')).toBeVisible();
  expect(screen.getByText('Examen du 26/10/2026 · Thiès')).toBeVisible();
  expect(screen.getByText('2 sur 5')).toBeVisible();
  expect(
    screen.getByRole('progressbar', { name: "Avancement de l'examen" }),
  ).toHaveAttribute('aria-valuenow', '2');

  const etapes = within(
    screen.getByRole('navigation', { name: "Étapes de l'examen" }),
  ).getAllByRole('button');
  expect(etapes.map((e) => e.textContent)).toEqual([
    'AntécédentsFaite',
    'ConduiteFaite',
    '3TechniqueEn cours',
    '4CliniqueÀ faire',
    '5ConclusionÀ faire',
  ]);
  expect(etapes[2]).toHaveAttribute('aria-current', 'step');

  await userEvent.click(etapes[3]);
  expect(onOuvrir).toHaveBeenCalledWith('clinical');
});

it('écran étroit : les étapes se déplient à la demande', async () => {
  const { onOuvrir } = monter({ etroit: true });
  const bascule = screen.getByRole('button', {
    name: 'Étape 3 sur 5 : Technique',
  });
  expect(bascule).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

  await userEvent.click(bascule);
  await userEvent.click(screen.getByRole('button', { name: /Conclusion/ }));
  expect(onOuvrir).toHaveBeenCalledWith('conclusion');
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
});

it('enfant, sans site ni sexe connus : n’invente rien', () => {
  monter({
    site: null,
    termine: true,
    patient: {
      nom: 'Essai',
      age: 6,
      sexe: 'A',
      enfant: true,
      conducteur: false,
    },
  });
  expect(screen.getByText('6 ans')).toBeVisible();
  expect(screen.getByText('Examen du 26/10/2026')).toBeVisible();
  expect(screen.getByText('Terminé')).toBeVisible();
  expect(screen.queryByText('Conducteur')).not.toBeInTheDocument();
});
