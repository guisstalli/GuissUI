import { expect, test, vi } from 'vitest';

import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import { ChampSaisie, LigneLue } from '../champ-saisie';

test('relie le champ à son libellé et à son refus', () => {
  rtlRender(
    <ChampSaisie
      libelle="Nom"
      obligatoire
      valeur=""
      onChange={vi.fn()}
      erreur="Écrivez le nom."
    />,
  );
  const champ = screen.getByRole('textbox', { name: 'Nom (obligatoire)' });
  expect(champ).toBeInvalid();
  expect(champ).toBeRequired();
  expect(champ).toHaveAccessibleDescription('Écrivez le nom.');
  expect(screen.getByRole('alert')).toHaveTextContent('Écrivez le nom.');
});

test('un avis se lit sans rendre le champ invalide', () => {
  rtlRender(
    <ChampSaisie
      libelle="Valable jusqu'au"
      type="date"
      valeur="2020-01-01"
      onChange={vi.fn()}
      avis="Permis expiré."
    />,
  );
  const champ = screen.getByLabelText("Valable jusqu'au");
  expect(champ).toBeValid();
  expect(champ).toHaveAccessibleDescription('Permis expiré.');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test("une liste n'a aucune réponse choisie d'avance", async () => {
  const onChange = vi.fn();
  rtlRender(
    <ChampSaisie
      libelle="Service"
      valeur=""
      onChange={onChange}
      options={[{ valeur: 'Prive', libelle: 'Privé' }]}
    />,
  );
  const liste = screen.getByRole('combobox', { name: 'Service' });
  expect(liste).toHaveDisplayValue('Choisir…');
  await userEvent.selectOptions(liste, 'Privé');
  expect(onChange).toHaveBeenCalledWith('Prive');
});

test('en lecture, une valeur absente se dit « Non renseigné »', () => {
  rtlRender(
    <dl>
      <LigneLue libelle="Téléphone" />
      <LigneLue libelle="Nom">Essai</LigneLue>
    </dl>,
  );
  expect(screen.getByText('Non renseigné')).toBeVisible();
  expect(screen.getByText('Essai')).toBeVisible();
});
