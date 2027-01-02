import { Download } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';

import type { ReportDetail } from '../../types';

/** Un seul bouton ; il demande le format quand le rapport existe en deux. */
export function TelechargerRapport({ report }: { report: ReportDetail }) {
  const fichiers = [
    { format: 'PDF', adresse: report.pdf_url },
    { format: 'Word', adresse: report.docx_url },
  ].flatMap(({ format, adresse }) => (adresse ? [{ format, adresse }] : []));

  const libelle = (
    <>
      <Download className="mr-1.5 size-4" aria-hidden="true" />
      Télécharger
    </>
  );

  if (fichiers.length === 0) return null;
  if (fichiers.length === 1) {
    return (
      <Button asChild variant="outline">
        <a href={fichiers[0].adresse} target="_blank" rel="noreferrer">
          {libelle}
        </a>
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">{libelle}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {fichiers.map(({ format, adresse }) => (
          <DropdownMenuItem key={format} asChild>
            <a href={adresse} target="_blank" rel="noreferrer">
              {format}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
