'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useNotifications } from '@/components/ui/notifications';
import { erreursParChamp } from '@/utils/erreurs-formulaire';

import { useCreateDriverForPatient } from '../api/create-driver-for-patient';
import {
  type ChampPermis,
  CHAMPS_PERMIS,
  erreursPermis,
  PERMIS_VIDE,
  permisPourApi,
  PermisSaisieSchema,
} from '../types/permis';

import { ChampsPermis, type FormulaireAvecPermis } from './champs-permis';

const schema = z
  .object({ permis: PermisSaisieSchema })
  .superRefine(({ permis }, ctx) =>
    Object.entries(erreursPermis(permis)).forEach(([champ, message]) =>
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['permis', champ],
        message,
      }),
    ),
  );

/** Les quatre champs recueillis auprès du public sur un événement conducteurs. */
export type DriverEssentials = {
  numero_permis?: string | null;
  type_permis?: string | null;
  service?: string | null;
  zone_de_residence?: string | null;
};

type DriverRecordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: number;
  patientNom: string;
  /** Ce que la personne a saisi en ligne. Null si l'événement n'était pas
   *  « pour conducteurs » ou si elle n'a rien renseigné. */
  driverData: DriverEssentials | null;
  onCreated?: () => void;
};

/**
 * Complète le dossier conducteur d'un patient issu d'un check-in d'événement.
 *
 * Le formulaire public ne recueille que quatre champs — le dossier complet en
 * exige onze. Le staff complète le reste ici, sans ressaisir ce qui a déjà été
 * fourni en ligne : `driver_data` remonte jusqu'à l'écran et pré-remplit le
 * formulaire. Sans ce câblage, ces données arrivaient jusqu'en base et
 * n'étaient jamais lues.
 *
 * L'état civil est masqué : le patient existe déjà, créé au check-in. C'est
 * aussi pourquoi la soumission passe par `patient_id` et non par un patient
 * imbriqué, qui produirait un doublon.
 */
export function DriverRecordDialog({
  open,
  onOpenChange,
  patientId,
  patientNom,
  driverData,
  onCreated,
}: DriverRecordDialogProps) {
  const { addNotification } = useNotifications();

  const { mutate, isPending } = useCreateDriverForPatient({
    mutationConfig: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: 'Dossier conducteur créé',
          message: `Le dossier de ${patientNom} est enregistré.`,
        });
        onOpenChange(false);
        onCreated?.();
      },
    },
  });

  // Une chaîne vide venue du serveur ne compte pas comme une réponse :
  // `allow_blank=True` côté API rend ce cas courant.
  const recus = Object.fromEntries(
    Object.entries(driverData ?? {}).flatMap(([champ, valeur]) =>
      valeur?.trim() && CHAMPS_PERMIS.includes(champ as ChampPermis)
        ? [[champ, valeur.trim()]]
        : [],
    ),
  );
  const nbPreremplis = Object.keys(recus).length;

  const form = useForm<FormulaireAvecPermis>({
    resolver: zodResolver(schema),
    defaultValues: { permis: { ...PERMIS_VIDE, ...recus } },
  });

  const soumettre = form.handleSubmit(({ permis }) =>
    mutate(
      { ...permisPourApi(permis), patient_id: patientId },
      {
        // Le message général est déjà affiché par le client d'API.
        onError: (erreur) =>
          Object.entries(erreursParChamp(erreur)).forEach(
            ([champ, message]) => {
              if (CHAMPS_PERMIS.includes(champ as ChampPermis)) {
                form.setError(`permis.${champ as ChampPermis}`, { message });
              }
            },
          ),
      },
    ),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-screen-md">
        <DialogHeader>
          <DialogTitle>Dossier conducteur — {patientNom}</DialogTitle>
          <DialogDescription>
            {nbPreremplis > 0
              ? `${nbPreremplis} champ${nbPreremplis > 1 ? 's' : ''} pré-rempli${nbPreremplis > 1 ? 's' : ''} depuis l'inscription en ligne. Vérifiez-les sur pièce, puis complétez.`
              : "Aucune donnée conducteur n'a été fournie en ligne. Renseignez le dossier complet."}
          </DialogDescription>
        </DialogHeader>

        <FormProvider {...form}>
          <form onSubmit={soumettre} noValidate className="space-y-4">
            <ChampsPermis patientId={patientId} />
            <DialogFooter>
              <Button type="submit" isLoading={isPending} disabled={isPending}>
                Créer le dossier conducteur
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}
