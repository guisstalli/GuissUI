'use client';

import { Eye, Lock, Mail } from 'lucide-react';
import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/utils/cn';

interface ChampAuthProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  libelle: string;
  erreur?: string;
  /** Lien posé en face du libellé. */
  aside?: ReactNode;
  /** Mot de passe : affiche l'œil, qui bascule `visible`. */
  onBasculer?: () => void;
  visible?: boolean;
}

/** Champ des pages de connexion : icône à gauche, erreur dessous et annoncée. */
export const ChampAuth = forwardRef<HTMLInputElement, ChampAuthProps>(
  (
    { id, libelle, erreur, aside, onBasculer, visible, className, ...input },
    ref,
  ) => {
    const Icone = input.type === 'email' ? Mail : Lock;

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={id}
            className="block text-[13px] font-semibold text-slate-900 dark:text-slate-200"
          >
            {libelle}
          </label>
          {aside}
        </div>
        <div className="relative">
          <Icone
            aria-hidden
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
          />
          <input
            ref={ref}
            id={id}
            aria-required
            aria-invalid={erreur ? true : undefined}
            aria-describedby={erreur ? `${id}-erreur` : undefined}
            className={cn(
              'h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 transition-colors placeholder:text-slate-500 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-400 dark:focus:border-cyan-400/60 dark:focus:bg-white/[0.06] dark:focus:ring-cyan-400/30',
              onBasculer && 'pr-11',
              erreur && 'border-red-700 dark:border-red-400',
              className,
            )}
            {...input}
          />
          {onBasculer && (
            <button
              type="button"
              onClick={onBasculer}
              aria-label="Afficher le mot de passe"
              aria-pressed={visible}
              className="absolute right-1 top-1 flex size-9 items-center justify-center rounded-md text-slate-600 transition-colors hover:text-slate-900 aria-pressed:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:aria-pressed:bg-white/10"
            >
              <Eye className="size-4" aria-hidden />
            </button>
          )}
        </div>
        {erreur && (
          <p
            id={`${id}-erreur`}
            className="text-xs text-red-700 dark:text-red-400"
            role="alert"
          >
            {erreur}
          </p>
        )}
      </div>
    );
  },
);

ChampAuth.displayName = 'ChampAuth';
