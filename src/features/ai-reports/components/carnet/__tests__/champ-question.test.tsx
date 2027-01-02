import { describe, expect, test, vi } from 'vitest';

import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import { ChampQuestion } from '../champ-question';

const champ = () => screen.getByRole('textbox', { name: 'Votre question' });
const demander = () => screen.getByRole('button', { name: 'Demander' });

describe('Champ de question du carnet', () => {
  test('sans question, il dit quoi faire et ne demande rien', async () => {
    const onDemander = vi.fn();
    rtlRender(<ChampQuestion onDemander={onDemander} />);

    await userEvent.type(champ(), '   ');
    await userEvent.click(demander());

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Écrivez une question.',
    );
    expect(champ()).toHaveAttribute('aria-invalid', 'true');
    expect(onDemander).not.toHaveBeenCalled();
  });

  test('envoie la question sans ses espaces puis vide le champ', async () => {
    const onDemander = vi.fn();
    rtlRender(<ChampQuestion onDemander={onDemander} />);

    await userEvent.type(champ(), '  Combien de patients ?  ');
    await userEvent.click(demander());

    expect(onDemander.mock.calls).toEqual([['Combien de patients ?']]);
    expect(champ()).toHaveValue('');
  });

  test('Entrée envoie, Maj+Entrée passe à la ligne', async () => {
    const onDemander = vi.fn();
    rtlRender(<ChampQuestion onDemander={onDemander} />);

    await userEvent.type(champ(), 'Ligne 1');
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
    expect(onDemander).not.toHaveBeenCalled();

    await userEvent.keyboard('{Enter}');
    expect(onDemander.mock.calls).toEqual([['Ligne 1']]);
  });

  test('pendant un calcul, rien ne part', () => {
    rtlRender(<ChampQuestion onDemander={vi.fn()} occupe />);

    expect(champ()).toBeDisabled();
    expect(demander()).toBeDisabled();
  });
});
