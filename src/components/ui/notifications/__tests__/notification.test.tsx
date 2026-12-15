import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Notification } from '../notification';

describe('Notification Registre', () => {
  test('affiche titre et message et se ferme', async () => {
    const onDismiss = vi.fn();
    render(
      <Notification
        notification={{
          id: '1',
          type: 'success',
          title: 'Enregistré',
          message: 'Examen sauvegardé',
        }}
        onDismiss={onDismiss}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Enregistré');
    expect(screen.getByText('Examen sauvegardé')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button'));
    expect(onDismiss).toHaveBeenCalledWith('1');
  });

  test('la couleur dit l état : filet danger pour une erreur', () => {
    render(
      <Notification
        notification={{ id: '2', type: 'error', title: 'Échec' }}
        onDismiss={vi.fn()}
      />,
    );
    expect(screen.getByRole('alert')).toHaveClass('border-l-danger');
  });

  test('le bouton Fermer est de type button et les erreurs sont des alertes', () => {
    render(
      <Notification
        notification={{ id: '3', type: 'warning', title: 'Attention' }}
        onDismiss={vi.fn()}
      />,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });
});
