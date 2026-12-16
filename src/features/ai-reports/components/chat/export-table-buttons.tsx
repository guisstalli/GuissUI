'use client';

import { Download } from 'lucide-react';

import { cn } from '@/utils/cn';

import {
  useExportMessageTable,
  type ExportFormat,
} from '../../api/export-message-table';
import type { SourceDisplay } from '../../types';

type ExportTableButtonsProps = {
  conversationId: number;
  messageId: number;
  sources: SourceDisplay[] | undefined;
};

const FORMATS: { id: ExportFormat; label: string; aria: string }[] = [
  { id: 'xlsx', label: 'Excel', aria: 'Exporter en Excel' },
  { id: 'csv', label: 'CSV', aria: 'Exporter en CSV' },
];

/** Une réponse n'a un tableau à exporter que si elle cite au moins un relevé. */
export const aUnTableauExportable = (
  sources: SourceDisplay[] | undefined,
): boolean => (sources ?? []).length > 0;

/**
 * Exporter le tableau chiffré d'une réponse (Excel ou CSV). Le fichier est
 * construit par le serveur à partir des agrégats déjà calculés, jamais à
 * partir du texte affiché.
 */
export function ExportTableButtons({
  conversationId,
  messageId,
  sources,
}: ExportTableButtonsProps) {
  const exportation = useExportMessageTable();

  if (!aUnTableauExportable(sources)) return null;

  return (
    <div
      className="flex items-center gap-1 text-xs text-muted-foreground"
      role="group"
      aria-label="Exporter le tableau de cette réponse"
    >
      <Download className="size-3" aria-hidden />
      Exporter
      {FORMATS.map(({ id, label, aria }) => (
        <button
          key={id}
          type="button"
          disabled={exportation.isPending}
          aria-label={aria}
          aria-busy={exportation.isPending}
          onClick={() =>
            exportation.mutate({ conversationId, messageId, format: id })
          }
          className={cn(
            'rounded px-1.5 py-0.5 hover:bg-muted',
            'disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          {exportation.isPending && exportation.variables?.format === id
            ? 'Export…'
            : label}
        </button>
      ))}
    </div>
  );
}
