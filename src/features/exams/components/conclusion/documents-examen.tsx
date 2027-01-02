'use client';

import { Download, FileText, Share2 } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { paths } from '@/config/paths';

import {
  useDownloadAdultConclusion,
  useDownloadAdultReport,
} from '../../api/adult/download-report';
import {
  useDownloadChildConclusion,
  useDownloadChildReport,
} from '../../api/child/download-report';
import type { OrdonnanceListItem } from '../../api/ordonnances';
import type { TypeExamen } from '../../api/valider-conclusion';

import { OrdonnanceVue } from './ordonnance-vue';
import { classeLibelleSection } from './styles';

interface DocumentsExamenProps {
  type: TypeExamen;
  examId: number;
  conducteur: boolean;
  /** Droit d'exporter un dossier (médecin, super-utilisateur). */
  exporte: boolean;
  /** Une conclusion non validée ne sort pas (PRE-8). */
  conclusionAValider: boolean;
  ordonnances: OrdonnanceListItem[];
}

/**
 * Documents d'un examen TERMINÉ. Pour un conducteur, ni dossier complet ni
 * partage (P20) : seule la conclusion sort.
 */
export function DocumentsExamen({
  type,
  examId,
  conducteur,
  exporte,
  conclusionAValider,
  ordonnances,
}: DocumentsExamenProps) {
  const id = useId();
  const [ordonnanceOuverte, setOrdonnanceOuverte] = useState(false);
  const dossierAdulte = useDownloadAdultReport();
  const dossierEnfant = useDownloadChildReport();
  const conclusionAdulte = useDownloadAdultConclusion();
  const conclusionEnfant = useDownloadChildConclusion();
  const dossier = type === 'adulte' ? dossierAdulte : dossierEnfant;
  const conclusion = type === 'adulte' ? conclusionAdulte : conclusionEnfant;

  if (!exporte && ordonnances.length === 0) return null;

  return (
    <>
      <div
        role="group"
        aria-labelledby={id}
        className="flex flex-wrap items-center gap-2"
      >
        <span id={id} className={classeLibelleSection}>
          Documents
        </span>
        {exporte && !conducteur && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={dossier.isPending}
            onClick={() => dossier.mutate(examId)}
          >
            <Download className="size-4" aria-hidden="true" />
            Dossier PDF
          </Button>
        )}
        {exporte && !conclusionAValider && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={conclusion.isPending}
            onClick={() => conclusion.mutate(examId)}
          >
            <FileText className="size-4" aria-hidden="true" />
            Conclusion PDF
          </Button>
        )}
        {ordonnances.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={ordonnanceOuverte}
            onClick={() => setOrdonnanceOuverte((ouverte) => !ouverte)}
          >
            <FileText className="size-4" aria-hidden="true" />
            Ordonnance
          </Button>
        )}
        {exporte && !conducteur && (
          <Button variant="outline" size="sm" asChild>
            <Link
              href={paths.exams[
                type === 'adulte' ? 'adult' : 'child'
              ].partager.getHref(examId)}
            >
              <Share2 className="size-4" aria-hidden="true" />
              Partager
            </Link>
          </Button>
        )}
      </div>
      {ordonnanceOuverte && (
        <div className="basis-full">
          <OrdonnanceVue
            ordonnances={ordonnances}
            sortie={exporte ? 'pdf' : undefined}
            onFermer={() => setOrdonnanceOuverte(false)}
          />
        </div>
      )}
    </>
  );
}
