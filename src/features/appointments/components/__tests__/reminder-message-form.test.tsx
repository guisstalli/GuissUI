import { http, HttpResponse } from 'msw';
import { expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import { ReminderMessageForm } from '../reminder-message-form';

const CHAMP = 'Texte de l’e-mail de rappel';

// Envoyer aussi l'activation, le canal ou l'heure réécrirait, avec une copie
// ancienne, ce qui se règle désormais sur l'écran des notifications.
test('n’envoie que le texte du message', async () => {
  const recus: unknown[] = [];
  server.use(
    http.put(
      `${env.API_URL}/rendez-vous/config/rappels/`,
      async ({ request }) => {
        recus.push(await request.json());
        return HttpResponse.json({});
      },
    ),
  );
  rtlRender(
    <QueryWrapper>
      <ReminderMessageForm message="Ancien" />
    </QueryWrapper>,
  );

  await userEvent.clear(screen.getByLabelText(CHAMP));
  await userEvent.type(screen.getByLabelText(CHAMP), 'Nouveau');
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

  await vi.waitFor(() =>
    expect(recus).toEqual([{ message_template: 'Nouveau' }]),
  );
});

test('en lecture seule, le texte se lit sans bouton', () => {
  rtlRender(
    <QueryWrapper>
      <ReminderMessageForm message="Ancien" readOnly />
    </QueryWrapper>,
  );

  expect(screen.getByLabelText(CHAMP)).toBeDisabled();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
