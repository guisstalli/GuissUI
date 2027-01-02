import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Notification } from '../notification';
import { Notifications } from '../notifications';
import { useNotifications } from '../notifications-store';

describe('Notification charte v13', () => {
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

describe('Notifications', () => {
  test('les messages s’empilent en bas de l’écran, à droite', () => {
    useNotifications.setState({
      notifications: [
        { id: '1', type: 'success', title: 'Examen enregistré' },
        { id: '2', type: 'info', title: 'Liste à jour' },
      ],
    });
    render(<Notifications />);

    const messages = screen.getAllByRole('status');
    expect(messages).toHaveLength(2);
    // eslint-disable-next-line testing-library/no-node-access
    expect(messages[0].parentElement).toHaveClass('bottom-0', 'items-end');
  });
});
