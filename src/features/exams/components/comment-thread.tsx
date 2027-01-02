'use client';

import { MessageSquare, Paperclip, Send } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';
import { useUser } from '@/lib/auth';

import {
  type ExamComment,
  type ExamenType,
  useCreateExamComment,
  useDeleteExamComment,
  useExamComments,
} from '../api/comments';

/** Limite de l'API. */
const LONGUEUR_MAX = 5000;

const ecrireDate = (iso: string): string =>
  new Date(iso)
    .toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    .replace(' ', ' · ');

const compter = (fils: readonly ExamComment[]): string => {
  if (fils.length === 0) return 'Aucun commentaire';
  const messages = fils.reduce((n, fil) => n + 1 + fil.replies.length, 0);
  return `${fils.length} fil${fils.length > 1 ? 's' : ''} · ${messages} message${messages > 1 ? 's' : ''}`;
};

/** Zone de saisie d'un nouveau commentaire ou d'une réponse. */
function Saisie({
  libelle,
  placeholder,
  bouton,
  icone,
  enCours,
  onPublier,
  onAnnuler,
}: {
  libelle: string;
  placeholder?: string;
  bouton: string;
  icone?: ReactNode;
  enCours: boolean;
  /** Rend `true` une fois publié : le texte ne s'efface qu'alors. */
  onPublier: (corps: string) => Promise<boolean>;
  onAnnuler?: () => void;
}) {
  const id = useId();
  const [corps, setCorps] = useState('');
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {libelle}
      </label>
      <Textarea
        id={id}
        rows={3}
        maxLength={LONGUEUR_MAX}
        value={corps}
        placeholder={placeholder}
        onChange={(e) => setCorps(e.target.value)}
      />
      <div className="flex justify-end gap-2">
        {onAnnuler && (
          <Button type="button" size="sm" variant="outline" onClick={onAnnuler}>
            Annuler
          </Button>
        )}
        <Button
          type="button"
          size={onAnnuler ? 'sm' : 'default'}
          disabled={enCours || corps.trim() === ''}
          onClick={async () => {
            if (await onPublier(corps.trim())) setCorps('');
          }}
        >
          {icone}
          {bouton}
        </Button>
      </div>
    </div>
  );
}

/** Un message du fil : commentaire ou réponse. */
function Message({
  message,
  examenType,
  examenId,
  estReponse = false,
  onRepondre,
}: {
  message: ExamComment;
  examenType: ExamenType;
  examenId: number;
  estReponse?: boolean;
  onRepondre?: () => void;
}) {
  const { user } = useUser();
  const supprimer = useDeleteExamComment(examenType, examenId);
  const [aConfirmer, setAConfirmer] = useState(false);
  const quand = ecrireDate(message.created);
  const aMoi = !message.is_deleted && user?.id === String(message.auteur_id);

  return (
    <div className="flex flex-wrap items-start gap-3">
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
      >
        {message.auteur_email.slice(0, 2).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="break-all font-semibold">
            {message.auteur_email}
          </span>
          <time
            className="text-xs text-muted-foreground"
            dateTime={message.created}
          >
            {quand}
          </time>
        </p>
        {message.is_deleted ? (
          <p className="mt-1 text-sm italic text-muted-foreground">
            Commentaire supprimé : le propos a existé, son texte n’est plus
            affiché.
          </p>
        ) : (
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">
            {message.corps}
          </p>
        )}
        {message.attachments.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {message.attachments.map((piece) => (
              <li key={piece.id}>
                <a
                  href={piece.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-muted"
                >
                  <Paperclip className="size-3" aria-hidden="true" />
                  {piece.nom}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      {aConfirmer ? (
        <div
          role="group"
          aria-label="Confirmer la suppression"
          className="flex flex-wrap items-center gap-2"
        >
          <span className="text-sm">
            {estReponse
              ? 'Supprimer cette réponse ?'
              : 'Supprimer ce commentaire ?'}
          </span>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            disabled={supprimer.isPending}
            onClick={() =>
              supprimer.mutate(
                { commentId: message.id },
                { onSuccess: () => setAConfirmer(false) },
              )
            }
          >
            Supprimer
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={supprimer.isPending}
            onClick={() => setAConfirmer(false)}
          >
            Annuler
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          {onRepondre && !message.is_deleted && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onRepondre}
            >
              Répondre
            </Button>
          )}
          {aMoi && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label={`Supprimer ${estReponse ? 'ma réponse' : 'mon commentaire'} du ${quand}`}
              onClick={() => setAConfirmer(true)}
            >
              Supprimer
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Fil({
  fil,
  examenType,
  examenId,
}: {
  fil: ExamComment;
  examenType: ExamenType;
  examenId: number;
}) {
  const publier = useCreateExamComment(examenType, examenId);
  const [repond, setRepond] = useState(false);
  return (
    <li className="space-y-3 rounded-lg border border-border p-4">
      <Message
        message={fil}
        examenType={examenType}
        examenId={examenId}
        onRepondre={repond ? undefined : () => setRepond(true)}
      />
      {fil.replies.map((reponse) => (
        <div key={reponse.id} className="border-t border-border pt-3 sm:ml-11">
          <Message
            estReponse
            message={reponse}
            examenType={examenType}
            examenId={examenId}
          />
        </div>
      ))}
      {repond && (
        <div className="sm:ml-11">
          <Saisie
            libelle="Votre réponse"
            bouton="Publier la réponse"
            enCours={publier.isPending}
            onAnnuler={() => setRepond(false)}
            onPublier={async (corps) => {
              const publie = await reussir(
                publier.mutateAsync({ corps, parent_id: fil.id }),
              );
              if (publie) setRepond(false);
              return publie;
            }}
          />
        </div>
      )}
    </li>
  );
}

/** L'échec est déjà annoncé par le client de l'API : on garde le texte tapé. */
const reussir = (envoi: Promise<unknown>): Promise<boolean> =>
  envoi.then(
    () => true,
    () => false,
  );

/**
 * Commentaires de l'équipe sur un examen. Un seul niveau de réponse : un fil
 * plus profond ne dit plus à quoi une remarque répond.
 */
export function CommentThread({
  examenType,
  examenId,
  sansTitre = false,
}: {
  examenType: ExamenType;
  examenId: number;
  /** La fenêtre qui le contient porte déjà le titre. */
  sansTitre?: boolean;
}) {
  const {
    data: fils,
    isLoading,
    isError,
    refetch,
  } = useExamComments(examenType, examenId);
  const publier = useCreateExamComment(examenType, examenId);

  return (
    <section className="space-y-4">
      <header className="flex items-start justify-between gap-4">
        <div>
          {!sansTitre && (
            <h2 className="text-lg font-semibold text-foreground">
              Commentaires
            </h2>
          )}
          <p className="text-sm text-muted-foreground">
            Remarques de l’équipe sur cet examen ; une réponse se rattache
            toujours au premier message
          </p>
        </div>
        {fils && (
          <Badge variant="neutre" className="tabular-nums">
            {compter(fils)}
          </Badge>
        )}
      </header>

      {isLoading ? (
        <div className="flex justify-center py-6">
          <Spinner size="sm" />
        </div>
      ) : isError || !fils ? (
        <div role="alert" className="space-y-2 text-sm">
          <p className="font-medium text-danger">
            Les commentaires n’ont pas pu être chargés.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => refetch()}
          >
            Réessayer
          </Button>
        </div>
      ) : fils.length === 0 ? (
        <p className="flex flex-col items-center gap-2 py-6 text-sm text-muted-foreground">
          <MessageSquare className="size-5" aria-hidden="true" />
          Aucun commentaire sur cet examen.
        </p>
      ) : (
        <ul aria-label="Fil des commentaires" className="space-y-3">
          {fils.map((fil) => (
            <Fil
              key={fil.id}
              fil={fil}
              examenType={examenType}
              examenId={examenId}
            />
          ))}
        </ul>
      )}

      <div className="border-t border-border pt-4">
        <Saisie
          libelle="Nouveau commentaire"
          placeholder="Votre remarque sur cet examen"
          bouton="Publier"
          icone={<Send className="size-4" aria-hidden="true" />}
          enCours={publier.isPending}
          onPublier={(corps) => reussir(publier.mutateAsync({ corps }))}
        />
      </div>
    </section>
  );
}
