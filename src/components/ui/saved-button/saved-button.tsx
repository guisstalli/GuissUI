'use client';

import { Check } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import * as React from 'react';

import { Button, type ButtonProps } from '@/components/ui/button/button';

export type SavedStatus = 'idle' | 'saving' | 'saved';

/** Durée d'affichage de « Enregistré » avant de revenir au libellé d'origine. */
export const DUREE_ENREGISTRE_MS = 2_000;

/**
 * État d'un enregistrement, avec retour automatique au repos : le bouton qui
 * vient d'être cliqué confirme sur place, sans toast lointain.
 */
export function useSavedStatus(delaiMs: number = DUREE_ENREGISTRE_MS) {
  const [status, setStatus] = React.useState<SavedStatus>('idle');
  const minuterie = React.useRef<ReturnType<typeof setTimeout>>();

  React.useEffect(() => () => clearTimeout(minuterie.current), []);

  const markSaving = React.useCallback(() => {
    clearTimeout(minuterie.current);
    setStatus('saving');
  }, []);

  const markSaved = React.useCallback(() => {
    clearTimeout(minuterie.current);
    setStatus('saved');
    minuterie.current = setTimeout(() => setStatus('idle'), delaiMs);
  }, [delaiMs]);

  const reset = React.useCallback(() => {
    clearTimeout(minuterie.current);
    setStatus('idle');
  }, []);

  return { status, markSaving, markSaved, reset };
}

type SavedButtonProps = Omit<ButtonProps, 'isLoading' | 'variant'> & {
  status: SavedStatus;
  /** Libellé affiché après l'enregistrement. */
  savedLabel?: string;
};

/**
 * Bouton d'enregistrement : le libellé et l'icône se fondent en « Enregistré »
 * sur place. Annonce le résultat aux lecteurs d'écran via une région `status`.
 */
export function SavedButton({
  status,
  savedLabel = 'Enregistré',
  children,
  disabled,
  ...props
}: SavedButtonProps) {
  const reduit = useReducedMotion() ?? false;
  const enregistre = status === 'saved';

  return (
    <>
      <Button
        variant={enregistre ? 'saved' : 'default'}
        isLoading={status === 'saving'}
        disabled={disabled || status === 'saving'}
        {...props}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={enregistre ? 'saved' : 'label'}
            className="inline-flex items-center gap-1.5"
            initial={{ opacity: 0, y: reduit ? 0 : 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduit ? 0 : -4 }}
            transition={{ duration: reduit ? 0 : 0.15 }}
          >
            {enregistre ? (
              <>
                <Check className="size-4" aria-hidden="true" />
                {savedLabel}
              </>
            ) : (
              children
            )}
          </motion.span>
        </AnimatePresence>
      </Button>
      <span role="status" className="sr-only">
        {enregistre ? savedLabel : ''}
      </span>
    </>
  );
}
