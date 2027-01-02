'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { classeChamp, Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';

import {
  useCreateMedicament,
  useUpdateMedicament,
} from '../api/medicament-mutations';
import {
  FORME_LABELS,
  FormeGalenique,
  type MedicamentAdmin,
  type MedicamentInput,
  MedicamentInputSchema,
  type MedicamentSaisie,
} from '../types/schemas';

interface MedicamentEditDialogProps {
  /** Absent : ajout. */
  medicament?: MedicamentAdmin;
  onFermer: () => void;
}

type Attributs = Parameters<
  NonNullable<Parameters<typeof ChampSaisie>[0]['rendre']>
>[0];

export function MedicamentEditDialog({
  medicament,
  onFermer,
}: MedicamentEditDialogProps) {
  const { addNotification } = useNotifications();
  const fini = (title: string) => ({
    onSuccess: () => {
      addNotification({ type: 'success', title });
      onFermer();
    },
  });
  const ajouter = useCreateMedicament(fini('Médicament ajouté'));
  const modifier = useUpdateMedicament(fini('Médicament modifié'));
  const enCours = ajouter.isPending || modifier.isPending;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MedicamentSaisie, unknown, MedicamentInput>({
    resolver: zodResolver(MedicamentInputSchema),
    defaultValues: {
      dci: medicament?.dci ?? '',
      nom_commercial: medicament?.nom_commercial ?? '',
      // Aucune forme choisie d'avance.
      forme_galenique: medicament?.forme_galenique,
      dosage_defaut: medicament?.dosage_defaut ?? '',
      posologie_defaut: medicament?.posologie_defaut ?? '',
      duree_defaut_jours: String(medicament?.duree_defaut_jours ?? ''),
    },
  });

  const champ = (
    nom: keyof MedicamentSaisie,
    libelle: string,
    obligatoire = false,
    rendre: (attributs: Attributs) => ReactNode = (attributs) => (
      <Input
        {...attributs}
        {...register(nom)}
        autoComplete="off"
        aria-required={obligatoire || undefined}
      />
    ),
  ) => (
    <ChampSaisie
      libelle={libelle}
      valeur=""
      onChange={() => undefined}
      erreur={errors[nom]?.message}
      obligatoire={obligatoire}
      rendre={rendre}
    />
  );

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {medicament
              ? `Modifier ${medicament.dci}`
              : 'Ajouter un médicament'}
          </DialogTitle>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={handleSubmit((data) =>
            medicament
              ? modifier.mutate({ id: medicament.id, data })
              : ajouter.mutate(data),
          )}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {champ('dci', 'Nom (DCI)', true)}
            {champ('forme_galenique', 'Forme', true, (attributs) => (
              <select
                {...attributs}
                {...register('forme_galenique')}
                aria-required="true"
                className={classeChamp}
              >
                <option value="">Choisir…</option>
                {FormeGalenique.options.map((forme) => (
                  <option key={forme} value={forme}>
                    {FORME_LABELS[forme]}
                  </option>
                ))}
              </select>
            ))}
            {champ('nom_commercial', 'Nom commercial (facultatif)')}
            {champ('dosage_defaut', 'Dosage habituel (facultatif)')}
            {champ('posologie_defaut', 'Posologie habituelle (facultatif)')}
            {champ(
              'duree_defaut_jours',
              'Durée habituelle en jours (facultatif)',
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onFermer}
              disabled={enCours}
            >
              Annuler
            </Button>
            <Button type="submit" isLoading={enCours} disabled={enCours}>
              {medicament ? 'Enregistrer' : 'Ajouter'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
