import { Info, RefreshCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  MODE_LABELS,
  OrdonnanceMode,
} from '@/features/exams/utils/ordonnance-schema';

interface OrdonnanceModeBannerProps {
  mode: OrdonnanceMode;
  wasPrefilled: boolean;
  onClear: () => void;
}

export function OrdonnanceModeBanner({
  mode,
  wasPrefilled,
  onClear,
}: OrdonnanceModeBannerProps) {
  return (
    <>
      {/* ---------------------------------------------------------------- */}
      {/* Badge mode (verrouillé par le bouton qui a ouvert le dialog)     */}
      {/* ---------------------------------------------------------------- */}
      <div className="bg-muted/40 flex items-center justify-between rounded-md border border-border p-3">
        <div className="flex items-center gap-2">
          <span
            className={
              mode === 'medicamenteuse'
                ? 'rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
                : 'rounded-full bg-sky-500/10 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-400/15 dark:text-sky-300'
            }
          >
            {MODE_LABELS[mode]}
          </span>
          <span className="text-xs text-muted-foreground">
            Verrouillé — fermez et rouvrez avec l&apos;autre bouton pour
            changer.
          </span>
        </div>
      </div>

      {/* Prefill banner (only on first generation) */}
      {wasPrefilled && (
        <div className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-400/20 dark:bg-amber-400/[0.06]">
          <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="flex-1">
            <p className="font-medium text-amber-900 dark:text-amber-200">
              Valeurs pré-remplies depuis la réfraction objective.
            </p>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Vérifiez chaque valeur avant signature — le médecin reste
              responsable des valeurs finales.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="shrink-0 text-amber-700 hover:bg-amber-100 dark:text-amber-300"
          >
            <RefreshCcw className="mr-1 size-3.5" />
            Effacer
          </Button>
        </div>
      )}
    </>
  );
}
