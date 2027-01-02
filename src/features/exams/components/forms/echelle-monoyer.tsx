'use client';

import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { useId, useState } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** Lettres du tableau mural, de plus en plus petites et nombreuses. */
const LIGNES = [
  'U',
  'R X',
  'D F N',
  'H Z U O',
  'C X D E U',
  'F N V E Z',
  'O E N U R C',
  'D Z X H V F',
  'V E C U N Z R',
  'R F O H E D N X',
].map((lettres, i) => ({ dixiemes: i + 1, lettres, corps: 22 - i * 1.6 }));

/** Un vingtième : sous la première ligne, tapé au clavier. */
const UN_VINGTIEME = 0.05;

const ACUITE_TAPEE = /^\d{0,2}([.,]\d{0,3})?$/;
const MESSAGE_REFUS =
  'Valeur non reconnue : un nombre de 0 à 10, 0 si rien n’est lu, 0,05 pour 1/20.';

/**
 * Nombre tapé, de 0 à 10 au millième comme dans l'API : une valeur entre deux
 * lignes reste possible. `null` si rien n'est écrit, `undefined` si refusé.
 */
export function lireAcuite(texte: string): number | null | undefined {
  if (!ACUITE_TAPEE.test(texte)) return undefined;
  if (!/\d/.test(texte)) return null;
  const lue = Number(texte.replace(',', '.'));
  return lue <= 10 ? lue : undefined;
}

const surEchelle = (v: number): boolean =>
  Number.isInteger(v) && v >= 1 && v <= 10;

/** « 8/10 », « 1/20 », « 0 » ; une valeur entre deux lignes reste telle quelle. */
export function ecrireAcuite(valeur: number | null | undefined): string {
  if (typeof valeur !== 'number') return '—';
  if (surEchelle(valeur)) return `${valeur}/10`;
  if (valeur === UN_VINGTIEME) return '1/20';
  return String(valeur).replace('.', ',');
}

const ecrireTape = (valeur: number | null | undefined): string =>
  typeof valeur === 'number' ? String(valeur).replace('.', ',') : '';

interface EchelleMonoyerProps {
  /** « Œil droit (OD) ». */
  oeil: string;
  /** Ce que mesure le groupe : « Sans lunettes ». Dit aux lecteurs d'écran. */
  groupe: string;
  /** Ligne lue, de 1 à 10, ou valeur entre deux lignes ; 0 si rien n'est lu ; `null` si pas de mesure. */
  valeur: number | null | undefined;
  onChange: (valeur: number | null) => void;
  invalide?: boolean;
  /** Identifiant du message d'erreur ou d'alerte. */
  decritPar?: string;
}

/**
 * Acuité d'un œil : on touche la ligne lue, ou on la tape. Toucher de nouveau
 * la ligne choisie la retire, et la mesure redevient absente.
 */
export function EchelleMonoyer({
  oeil,
  groupe,
  valeur,
  onChange,
  invalide = false,
  decritPar,
}: EchelleMonoyerProps) {
  const id = useId();
  const [tape, setTape] = useState(() => ecrireTape(valeur));
  const [refus, setRefus] = useState(false);
  // La valeur a changé sans passer par le clavier : le champ la suit.
  const [vue, setVue] = useState(valeur);
  if (!Object.is(vue, valeur)) {
    setVue(valeur);
    setTape(ecrireTape(valeur));
  }

  const poser = (v: number | null) => {
    setRefus(false);
    setVue(v);
    setTape(ecrireTape(v));
    onChange(v);
  };

  const classeChoix =
    'cible w-full cursor-pointer text-left transition-colors hover:bg-surface-muted focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-55 data-[state=checked]:bg-info-subtle data-[state=checked]:shadow-[inset_3px_0_0_var(--primary)]';

  return (
    <div
      className={cn(
        'min-w-0 overflow-hidden rounded-lg border bg-card',
        invalide ? 'border-destructive' : 'border-border',
      )}
    >
      <div className="flex items-baseline justify-between gap-2 border-b border-border px-3 py-2">
        <span id={`${id}-oeil`} className="text-[13px] font-semibold">
          <span className="sr-only">{groupe}, </span>
          {oeil}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'text-[22px] font-semibold leading-7 tabular-nums',
            typeof valeur !== 'number' && 'text-text-disabled',
          )}
        >
          {ecrireAcuite(valeur)}
        </span>
      </div>

      <RadioGroupPrimitive.Root
        aria-labelledby={`${id}-oeil`}
        aria-invalid={invalide}
        aria-describedby={decritPar}
        value={typeof valeur === 'number' ? String(valeur) : ''}
        onValueChange={(v) => poser(Number(v))}
      >
        {LIGNES.map(({ dixiemes, lettres, corps }) => (
          <RadioGroupPrimitive.Item
            key={dixiemes}
            value={String(dixiemes)}
            aria-label={`${dixiemes}/10`}
            onClick={() => valeur === dixiemes && poser(null)}
            className={cn(
              classeChoix,
              'group grid h-6 grid-cols-[44px_minmax(0,1fr)] items-center px-2.5',
            )}
          >
            <span className="text-[11px] font-semibold tabular-nums text-muted-foreground group-data-[state=checked]:text-info">
              {dixiemes}/10
            </span>
            <span
              aria-hidden="true"
              className="overflow-hidden whitespace-nowrap text-center font-bold leading-none tracking-[.28em] text-foreground"
              style={{ fontSize: `${corps}px` }}
            >
              {lettres}
            </span>
          </RadioGroupPrimitive.Item>
        ))}
        <RadioGroupPrimitive.Item
          value="0"
          onClick={() => valeur === 0 && poser(null)}
          className={cn(
            classeChoix,
            'min-h-[30px] border-t border-border px-2.5 py-1 text-xs text-text-secondary data-[state=checked]:font-semibold data-[state=checked]:text-info',
          )}
        >
          Ne lit pas la plus grosse lettre
        </RadioGroupPrimitive.Item>
      </RadioGroupPrimitive.Root>

      <div className="flex flex-wrap items-center gap-2 border-t border-border px-2.5 py-1.5 text-xs text-muted-foreground">
        <label htmlFor={`${id}-clavier`}>Au clavier, ligne lue</label>
        <Input
          id={`${id}-clavier`}
          inputMode="decimal"
          autoComplete="off"
          aria-describedby={`${id}-aide`}
          className="h-7 w-14 px-1.5 font-semibold tabular-nums"
          value={tape}
          onChange={(e) => {
            const texte = e.target.value.trim();
            const lu = lireAcuite(texte);
            if (lu === undefined) {
              setRefus(true);
              return;
            }
            setRefus(false);
            setVue(lu);
            onChange(lu);
            // Après `onChange` : le texte tapé (« 0, ») prime sur la valeur lue.
            setTape(texte);
          }}
          onBlur={() => setTape(ecrireTape(valeur))}
        />
        <span id={`${id}-aide`}>1 à 10, 0 si rien</span>
      </div>
      <div role="status">
        {refus && (
          <p className="px-2.5 pb-2 text-xs font-medium text-danger">
            {MESSAGE_REFUS}
          </p>
        )}
      </div>
    </div>
  );
}
