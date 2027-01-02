import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender } from '@/testing/test-utils';

import type { ExamComment } from '../../api/comments';
import { CommentThread } from '../comment-thread';

vi.mock('@/lib/auth', () => ({ useUser: () => ({ user: { id: '7' } }) }));

const FIL = `${env.API_URL}/depistage/examens/adult/10/comments/`;

const message = (
  id: number,
  corps: string,
  plus: Partial<ExamComment> = {},
): ExamComment => ({
  id,
  corps,
  auteur_id: 7,
  auteur_email: 'agent@exemple.test',
  parent_id: null,
  attachments: [],
  is_deleted: false,
  is_edited: false,
  created: '2026-10-26T11:30:00Z',
  edited_at: null,
  replies: [],
  ...plus,
});

let fils: ExamComment[];
const envois: unknown[] = [];
const suppressions: string[] = [];

beforeEach(() => {
  fils = [];
  envois.length = 0;
  suppressions.length = 0;
  server.use(
    http.get(FIL, () => HttpResponse.json(fils)),
    http.post(FIL, async ({ request }) => {
      const envoi = (await request.json()) as { corps: string };
      envois.push(envoi);
      fils = [...fils, message(50, envoi.corps)];
      return HttpResponse.json(fils.at(-1), { status: 201 });
    }),
    http.delete(`${env.API_URL}/depistage/comments/:id/`, ({ params }) => {
      suppressions.push(String(params.id));
      fils = fils.map((f) => ({ ...f, corps: null, is_deleted: true }));
      return new HttpResponse(null, { status: 204 });
    }),
  );
});

const monter = () =>
  rtlRender(<CommentThread examenType="adult" examenId={10} />, {
    wrapper: QueryWrapper,
  });
const bouton = (name: string | RegExp) => screen.getByRole('button', { name });

describe('Commentaires', () => {
  it('se publie sous le fil, jamais vide, 5 000 caractères au plus', async () => {
    monter();
    expect(
      await screen.findByText('Aucun commentaire sur cet examen.'),
    ).toBeInTheDocument();
    const saisie = screen.getByRole('textbox', { name: 'Nouveau commentaire' });
    expect(saisie).toHaveAttribute('maxlength', '5000');
    expect(bouton('Publier')).toBeDisabled();

    await userEvent.type(saisie, ' À revoir ');
    await userEvent.click(bouton('Publier'));

    expect(await screen.findByText('À revoir')).toBeInTheDocument();
    expect(envois).toEqual([{ corps: 'À revoir' }]);
    expect(saisie).toHaveValue('');
    expect(screen.getByText('1 fil · 1 message')).toBeInTheDocument();
  });

  it('garde le texte tapé si la publication échoue', async () => {
    server.use(
      http.post(FIL, () => HttpResponse.json({ detail: 'x' }, { status: 500 })),
    );
    monter();
    const saisie = await screen.findByRole('textbox', {
      name: 'Nouveau commentaire',
    });
    await userEvent.type(saisie, 'À revoir');
    await userEvent.click(bouton('Publier'));
    await vi.waitFor(() => expect(bouton('Publier')).toBeEnabled());
    expect(saisie).toHaveValue('À revoir');
  });

  it('répond au premier message, et compte fils et messages', async () => {
    fils = [message(1, 'Premier', { replies: [message(2, 'Réponse')] })];
    monter();
    expect(await screen.findByText('1 fil · 2 messages')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Répondre' })).toHaveLength(1);

    await userEvent.click(bouton('Répondre'));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Votre réponse' }),
      'Vu',
    );
    await userEvent.click(bouton('Publier la réponse'));
    await vi.waitFor(() =>
      expect(envois).toEqual([{ corps: 'Vu', parent_id: 1 }]),
    );
  });

  it('demande confirmation avant de supprimer, puis garde la trace', async () => {
    fils = [message(1, 'Premier')];
    monter();
    await screen.findByText('Premier');
    await userEvent.click(bouton(/Supprimer mon commentaire/));
    const confirmation = screen.getByRole('group', {
      name: 'Confirmer la suppression',
    });
    expect(confirmation).toHaveTextContent('Supprimer ce commentaire ?');
    expect(suppressions).toEqual([]);

    await userEvent.click(
      within(confirmation).getByRole('button', { name: 'Supprimer' }),
    );
    expect(
      await screen.findByText(/le propos a existé, son texte n’est plus/),
    ).toBeInTheDocument();
    expect(suppressions).toEqual(['1']);
    expect(
      screen.queryByRole('button', { name: 'Répondre' }),
    ).not.toBeInTheDocument();
  });

  it('on ne supprime que ses propres messages', async () => {
    fils = [message(1, 'Premier', { auteur_id: 8 })];
    monter();
    await screen.findByText('Premier');
    expect(
      screen.queryByRole('button', { name: /Supprimer/ }),
    ).not.toBeInTheDocument();
  });
});
