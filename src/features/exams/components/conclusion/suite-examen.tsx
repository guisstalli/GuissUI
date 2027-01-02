'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { paths } from '@/config/paths';
import { useUser } from '@/lib/auth';
import { accueilDuRole } from '@/lib/authorization';

import { useExamenSuivant } from '../../api/examen-suivant';
import type { TypeExamen } from '../../api/valider-conclusion';
import { estMedecin } from '../../utils/conclusion-status';

interface SuiteExamenProps {
  type: TypeExamen;
  examId: number;
  /** Fiche du patient, ou du conducteur. */
  retourHref: string;
  /** Technicien et saisie enchaînent les patients ; l'accueil revient au sien. */
  terrain: boolean;
}

/** La suite du travail, une fois l'examen quitté. */
export function SuiteExamen({
  type,
  examId,
  retourHref,
  terrain,
}: SuiteExamenProps) {
  const { user } = useUser();
  const { data: suivant } = useExamenSuivant({
    type,
    examId,
    enabled: estMedecin(user?.role),
  });

  const suite = suivant
    ? {
        href: paths.exams[
          suivant.type_examen === 'adulte' ? 'adult' : 'child'
        ].conclusion.getHref(suivant.examen_id),
        nom: `Examen suivant à lire : ${suivant.patient_nom} ${suivant.patient_prenom}`,
      }
    : terrain
      ? { href: accueilDuRole(user?.role).href, nom: 'Patient suivant' }
      : null;

  return (
    <>
      <Button variant={suite ? 'ghost' : 'default'} asChild>
        <Link href={retourHref}>Retour au patient</Link>
      </Button>
      {suite && (
        <Button asChild className="h-auto min-h-9 whitespace-normal">
          <Link href={suite.href}>
            {suite.nom}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      )}
    </>
  );
}
