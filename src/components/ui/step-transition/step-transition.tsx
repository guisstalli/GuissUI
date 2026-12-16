'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

/** Décalage horizontal de l'étape qui entre ou sort, en pixels. */
const DECALAGE_PX = 16;
const DUREE_ENTREE_S = 0.24;
const DUREE_SORTIE_S = 0.18;
const COURBE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type StepTransitionProps = Omit<
  ComponentProps<'div'>,
  'children' | 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
> & {
  /** Identifiant de l'étape : un changement déclenche la transition. */
  stepKey: string | number;
  /** 1 = on avance (l'étape arrive par la droite), -1 = on recule. */
  direction?: 1 | -1;
  children: ReactNode;
};

/**
 * Transition d'une étape de formulaire à la suivante : sortie puis entrée,
 * courte et sobre. Avec `prefers-reduced-motion`, plus aucun déplacement :
 * l'étape est remplacée sans animation.
 */
export function StepTransition({
  stepKey,
  direction = 1,
  className,
  children,
  ...props
}: StepTransitionProps) {
  const reduit = useReducedMotion() ?? false;
  const decalage = reduit ? 0 : DECALAGE_PX * direction;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={stepKey}
        className={cn(className)}
        data-slot="step-transition"
        data-reduced-motion={reduit ? 'true' : 'false'}
        initial={{ opacity: 0, x: decalage }}
        animate={{
          opacity: 1,
          x: 0,
          transition: { duration: reduit ? 0 : DUREE_ENTREE_S, ease: COURBE },
        }}
        exit={{
          opacity: 0,
          x: -decalage,
          transition: { duration: reduit ? 0 : DUREE_SORTIE_S, ease: COURBE },
        }}
        {...props}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
