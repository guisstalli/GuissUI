'use client';

import dayjs from 'dayjs';
import { Pencil } from 'lucide-react';
import Link from 'next/link';

import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';

import { useDriver } from '../api/get-driver';
import type { Driver } from '../types/schemas';

import { AccidentsEditForm } from './accidents-edit-form';

/**
 * Âge minimal du permis : valeur de départ du réglage `age_minimal_permis`
 * (C31). Seuls les administrateurs lisent ce réglage.
 */
const AGE_MINIMAL_PERMIS = 18;

const TYPES_PERMIS: Record<Driver['type_permis'], string> = {
  Leger: 'Léger',
  Lourd: 'Lourd',
  Autres: 'Autres',
};

const jour = (date: string | null | undefined): string =>
  date ? dayjs(date).format('DD/MM/YYYY') : 'Non renseigné';

/** Avis sur les dates du permis : ils signalent, sans rien bloquer. */
export function avisPermis(
  { date_delivrance_permis, date_peremption_permis, patient }: Driver,
  aujourdhui: string = dayjs().format('YYYY-MM-DD'),
): string[] {
  const avis: string[] = [];
  if (date_peremption_permis && date_peremption_permis < aujourdhui) {
    avis.push(`Permis expiré le ${jour(date_peremption_permis)}.`);
  }
  if (
    date_delivrance_permis &&
    patient.date_de_naissance &&
    dayjs(date_delivrance_permis).isBefore(
      dayjs(patient.date_de_naissance).add(AGE_MINIMAL_PERMIS, 'year'),
      'day',
    )
  ) {
    avis.push(
      `Permis délivré avant ${AGE_MINIMAL_PERMIS} ans : vérifiez la date dans la fiche.`,
    );
  }
  return avis;
}

/** Permis rappelé en lecture à l'étape « Conduite » : il se saisit dans la fiche. */
export function PermisConducteur({ driverId }: { driverId: number }) {
  const { data: conducteur, isError } = useDriver(driverId);

  const lignes = conducteur && [
    [
      'Type de permis',
      conducteur.type_permis === 'Autres' && conducteur.autre_type_permis
        ? conducteur.autre_type_permis
        : (TYPES_PERMIS[conducteur.type_permis] ?? 'Non renseigné'),
    ],
    ['Délivré le', jour(conducteur.date_delivrance_permis)],
    ['Valable jusqu’au', jour(conducteur.date_peremption_permis)],
  ];

  return (
    <section
      aria-label="Permis"
      className="space-y-2.5 rounded-xl bg-conducteur-subtle px-4 py-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LibelleSection>Permis · fiche du conducteur</LibelleSection>
        {conducteur && (
          <Link
            href={paths.patients.detail.getHref(
              conducteur.patient.id,
              'identite',
            )}
            className="cible inline-flex items-center gap-1.5 rounded text-[13px] font-medium text-primary hover:underline"
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            Modifier dans la fiche
          </Link>
        )}
      </div>
      {lignes ? (
        <>
          <dl className="grid gap-3 sm:grid-cols-3">
            {lignes.map(([titre, valeur]) => (
              <div key={titre}>
                <dt className="text-xs font-medium text-text-secondary">
                  {titre}
                </dt>
                <dd className="text-sm font-semibold tabular-nums text-foreground">
                  {valeur}
                </dd>
              </div>
            ))}
          </dl>
          {!conducteur.type_permis && (
            <p role="alert" className="text-xs font-medium text-danger">
              Type de permis manquant : complétez la fiche du conducteur.
            </p>
          )}
          {avisPermis(conducteur).map((avis) => (
            <p key={avis} className="text-xs font-medium text-warning">
              {avis}
            </p>
          ))}
        </>
      ) : isError ? (
        <p className="text-[13px] text-danger">
          Le permis n&apos;a pas pu être chargé.
        </p>
      ) : (
        <Skeleton className="h-10 w-full" />
      )}
    </section>
  );
}

/** Accidents de la fiche, corrigés depuis l'examen. */
export function SaisieAccidents({
  driverId,
  onDone,
}: {
  driverId: number;
  onDone: (enregistre: boolean) => void;
}) {
  const { data: conducteur } = useDriver(driverId);
  if (!conducteur) return <Skeleton className="h-32 w-full" />;
  return (
    <AccidentsEditForm
      driverId={driverId}
      accidents={conducteur}
      onDone={onDone}
    />
  );
}
