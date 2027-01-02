'use client';

import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can/can';
import { Initiales } from '@/components/ui/initiales/initiales';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { paths } from '@/config/paths';
import { useDebounce } from '@/hooks/use-debounce';
import { typePatient } from '@/utils/fiche-patient';

import { useRestorePatient } from '../api/delete-patient';
import {
  LOOKUP_TELEPHONE_DEBOUNCE_MS,
  useLookupTelephone,
} from '../api/lookup-telephone';
import type { PatientExistant } from '../types/types';

/** Fiche qui porte déjà ce numéro, corbeille comprise (`phone_number` est unique). */
export function useTelephoneConnu(
  telephone: string | null | undefined,
  saufPatientId?: number,
): PatientExistant | null {
  const stable = useDebounce(telephone ?? '', LOOKUP_TELEPHONE_DEBOUNCE_MS);
  const { data } = useLookupTelephone({ phoneNumber: stable });
  const patient = data?.patient_existant ?? null;
  // Pendant l'attente, la réponse du numéro précédent ne vaut plus.
  if (!patient || stable !== telephone || patient.id === saufPatientId) {
    return null;
  }
  return patient;
}

interface TelephoneConnuProps {
  patient: PatientExistant;
  /** Après une restauration réussie : la fiche est de nouveau ouvrable. */
  onRestaure: (patientId: number) => void;
  onAutrePersonne: () => void;
}

/** « Ce numéro est déjà enregistré » : ouvrir, restaurer, ou retirer le numéro. */
export function TelephoneConnu({
  patient,
  onRestaure,
  onAutrePersonne,
}: TelephoneConnuProps) {
  const restaurer = useRestorePatient({
    mutationConfig: { onSuccess: () => onRestaure(patient.id) },
  });
  return (
    <div
      role="status"
      className="flex flex-col gap-1 rounded-[10px] border border-warning bg-warning-subtle px-2.5 py-2"
    >
      <LibelleSection>Ce numéro est déjà enregistré</LibelleSection>
      <div className="flex flex-wrap items-center gap-2.5 py-1 text-sm">
        <Initiales
          nom={patient.full_name}
          type={patient.is_deleted ? 'neutre' : typePatient(patient)}
          className="size-7 text-[11px]"
        />
        <span className="min-w-0 flex-1 font-medium">
          {patient.full_name}
          {patient.is_deleted
            ? ', à la corbeille'
            : `, ${patient.sex === 'F' ? 'née' : patient.sex === 'H' ? 'né' : 'né(e)'} en ${patient.date_de_naissance.slice(0, 4)}`}
        </span>
        {patient.is_deleted ? (
          <Can
            permission="patients:restore"
            fallback={
              <span className="text-xs text-muted-foreground">
                À la corbeille : demandez sa restauration
              </span>
            }
          >
            <Button
              type="button"
              variant="outline"
              aria-label={`Restaurer la fiche de ${patient.full_name}`}
              isLoading={restaurer.isPending}
              disabled={restaurer.isPending}
              onClick={() => restaurer.mutate(patient.id)}
            >
              Restaurer
            </Button>
          </Can>
        ) : (
          <Button variant="outline" asChild>
            <Link
              href={paths.patients.detail.getHref(patient.id)}
              aria-label={`Ouvrir la fiche de ${patient.full_name}`}
            >
              Ouvrir sa fiche
            </Link>
          </Button>
        )}
      </div>
      <button
        type="button"
        onClick={onAutrePersonne}
        className="min-h-6 self-start text-[13px] underline"
      >
        C&apos;est une autre personne
      </button>
    </div>
  );
}
