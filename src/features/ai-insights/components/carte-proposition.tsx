'use client';

import { useId, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';
import { cn } from '@/lib/utils';

import { type Decision, useDeciderProposition } from '../api/decide-proposal';
import type { Proposal } from '../types';

const TITRES: Record<string, string> = {
  add: 'Ajouter une règle',
  edit: 'Reformuler une règle',
  remove: 'Retirer une règle',
  agree: 'Confirmer une règle',
};

const ETATS: Record<
  string,
  [string, React.ComponentProps<typeof Badge>['variant']]
> = {
  pending: ['En attente', 'alerte'],
  applied: ['Appliquée', 'succes'],
  rejected: ['Rejetée', 'danger'],
  quarantined: ['Mise de côté', 'neutre'],
  stale: ['Caduque', 'neutre'],
};

const FAIT: Record<Decision, string> = {
  apply: 'Leçon appliquée',
  reject: 'Proposition rejetée',
  quarantine: 'Proposition mise de côté',
  retract: 'Leçon retirée',
};

const A_MOTIVER = {
  reject: {
    question: 'Pourquoi rejeter ? Elle ne sera plus proposée.',
    action: 'Rejeter',
  },
  quarantine: {
    question: 'Pourquoi la mettre de côté ?',
    action: 'Mettre de côté',
  },
} as const;

function Texte({
  titre,
  propose = false,
  children,
}: {
  titre: string;
  propose?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-lg px-3 py-2.5',
        propose ? 'bg-primary-subtle' : 'bg-surface-muted',
      )}
    >
      <p className="mb-1 text-xs font-semibold text-muted-foreground">
        {titre}
      </p>
      <p className="whitespace-pre-wrap break-words text-sm">{children}</p>
    </div>
  );
}

/** Une leçon proposée : règle actuelle, texte proposé, raison et décision. */
export function CarteProposition({ proposition }: { proposition: Proposal }) {
  const id = useId();
  const { addNotification } = useNotifications();
  const [motivee, setMotivee] = useState<keyof typeof A_MOTIVER | null>(null);
  const [motif, setMotif] = useState('');
  const [manque, setManque] = useState(false);
  const fermer = () => {
    setMotivee(null);
    setMotif('');
    setManque(false);
  };
  const decision = useDeciderProposition({
    onSuccess: (prise) => {
      addNotification({ type: 'success', title: FAIT[prise] });
      fermer();
    },
  });

  const { operation, status, target_text, target_stale, is_retracted } =
    proposition;
  const enAttente = status === 'pending';
  const [etat, variante] = is_retracted
    ? (['Appliquée, puis retirée', 'neutre'] as const)
    : (ETATS[status] ?? ([status, 'neutre'] as const));
  const decider = (prise: Decision, texte?: string) =>
    decision.mutate({ id: proposition.id, decision: prise, motif: texte });

  return (
    <article
      aria-labelledby={`${id}-titre`}
      className="flex flex-col gap-2.5 rounded-xl border border-border px-4 py-3.5"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <h3 id={`${id}-titre`} className="flex-1 text-sm font-semibold">
          {TITRES[operation] ?? operation}
        </h3>
        <span className="text-xs tabular-nums text-muted-foreground">
          {new Date(proposition.created_at).toLocaleDateString('fr-FR')}
        </span>
        <Badge variant={variante}>{etat}</Badge>
      </div>

      <div className={cn('grid gap-3', target_text && 'sm:grid-cols-2')}>
        {target_text && <Texte titre="Règle actuelle">{target_text}</Texte>}
        <Texte
          titre={operation === 'remove' ? 'Proposé' : 'Texte proposé'}
          propose
        >
          {operation === 'remove'
            ? 'Retirer cette règle.'
            : proposition.proposed_text}
        </Texte>
      </div>

      {proposition.rationale && (
        <p className="text-[13px] text-muted-foreground">
          Pourquoi : {proposition.rationale}
        </p>
      )}
      {proposition.review_reason && (
        <p className="text-[13px]">Motif : {proposition.review_reason}</p>
      )}
      {enAttente && target_stale && (
        <Bandeau>
          La règle visée a changé depuis : cette proposition ne peut plus être
          appliquée.
        </Bandeau>
      )}
      {decision.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {decision.error.message || "La décision n'a pas pu être enregistrée."}
        </p>
      )}

      {enAttente && !motivee && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={decision.isPending}
            onClick={() => setMotivee('reject')}
          >
            Rejeter
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={decision.isPending}
            onClick={() => setMotivee('quarantine')}
          >
            Mettre de côté
          </Button>
          {!target_stale && (
            <Button
              size="sm"
              disabled={decision.isPending}
              onClick={() => decider('apply')}
            >
              Appliquer
            </Button>
          )}
        </div>
      )}
      {enAttente && motivee && (
        <form
          className="flex flex-col gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!motif.trim()) {
              setManque(true);
              return;
            }
            decider(motivee, motif.trim());
          }}
        >
          <label htmlFor={`${id}-motif`} className="text-sm font-medium">
            {A_MOTIVER[motivee].question}
          </label>
          <div className="flex flex-wrap gap-2">
            <Input
              id={`${id}-motif`}
              className="min-w-48 flex-1"
              maxLength={1000}
              value={motif}
              aria-required="true"
              aria-invalid={manque}
              aria-describedby={manque ? `${id}-erreur` : undefined}
              onChange={(event) => {
                setMotif(event.target.value);
                setManque(false);
              }}
            />
            <Button
              type="button"
              variant="outline"
              disabled={decision.isPending}
              onClick={fermer}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              variant={motivee === 'reject' ? 'destructive' : 'default'}
              disabled={decision.isPending}
            >
              {A_MOTIVER[motivee].action}
            </Button>
          </div>
          {manque && (
            <p
              id={`${id}-erreur`}
              role="alert"
              className="text-[13px] text-danger"
            >
              Écrivez le motif.
            </p>
          )}
        </form>
      )}
      {status === 'applied' && !is_retracted && (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="outline"
            disabled={decision.isPending}
            onClick={() => decider('retract')}
          >
            Retirer la leçon
          </Button>
        </div>
      )}
    </article>
  );
}
