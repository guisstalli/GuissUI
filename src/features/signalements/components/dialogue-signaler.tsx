'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { Error as ErreurChamp } from '@/components/ui/form/error';

import { useCreateSignalement } from '../api/create-signalement';
import {
  examenLibreSchema,
  LIBELLES_PROFIL,
  LIBELLES_TYPE_EXAMEN,
  LONGUEUR_MESSAGE,
  PROFILS,
  signalementFormSchema,
  TYPES_EXAMEN,
  type TypeExamen,
} from '../types/schemas';

/** Un examen déjà connu de l'écran (fiche d'examen) : on ne le redemande pas. */
export type ExamenCible = { typeExamen: TypeExamen; examenId: number };

/** Une famille d'anomalie d'origine (écran Qualité), pour rattacher le signalement. */
export type ConstatPropose = { code: string; libelle: string };

type DialogueSignalerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Examen connu. Absent : l'utilisateur indique le type et le numéro. */
  examen?: ExamenCible;
  /** Anomalies proposées quand la saisie est libre (écran Qualité). */
  constats?: ConstatPropose[];
  /** Code de l'anomalie d'où part le signalement, choisie d'avance. */
  constatInitial?: string;
};

const formSchema = signalementFormSchema.merge(examenLibreSchema).extend({
  constat: z.string().optional(),
});
type FormValues = z.input<typeof formSchema>;

const champClass =
  'focus-visible:ring-ring flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm outline-none focus-visible:ring-1';

/**
 * « Signaler à… » : prévient un profil d'un défaut de qualité d'un examen.
 *
 * Le message est un mot d'orientation (« à rattacher au site de Thiès »), pas
 * un compte rendu : aucune donnée clinique, aucun nom de patient. Le serveur
 * refuse (403) à l'agent de saisie un examen qu'il n'a pas saisi ; on affiche
 * son message tel quel.
 */
export function DialogueSignaler({
  open,
  onOpenChange,
  examen,
  constats,
  constatInitial = '',
}: DialogueSignalerProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type_examen: examen?.typeExamen ?? 'adulte',
      examen_id: examen?.examenId,
      profil_destinataire: undefined,
      message: '',
      constat: constatInitial,
    },
  });

  // Une ouverture repart d'un formulaire vierge : un message laissé là par un
  // signalement précédent serait envoyé sur le mauvais examen.
  useEffect(() => {
    if (open) {
      reset({
        type_examen: examen?.typeExamen ?? 'adulte',
        examen_id: examen?.examenId,
        profil_destinataire: undefined,
        message: '',
        constat: constatInitial,
      });
    }
  }, [open, examen?.typeExamen, examen?.examenId, constatInitial, reset]);

  const creation = useCreateSignalement({
    onSuccess: () => onOpenChange(false),
  });

  const envoyer = handleSubmit((valeurs) => {
    const parsed = formSchema.parse(valeurs);
    creation.mutate({
      type_examen: parsed.type_examen,
      examen_id: parsed.examen_id,
      profil_destinataire: parsed.profil_destinataire,
      message: parsed.message,
      ...(parsed.constat ? { constat: parsed.constat } : {}),
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Signaler à…</DialogTitle>
          <DialogDescription>
            {examen
              ? `${LIBELLES_TYPE_EXAMEN[examen.typeExamen]} n° ${examen.examenId}. `
              : ''}
            Le destinataire le retrouve dans ses notifications. N&apos;écrivez
            aucune donnée clinique ni nom de patient.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={envoyer} className="space-y-4" noValidate>
          {!examen && (
            <div className="grid grid-cols-[10rem_1fr] gap-3">
              <div className="space-y-1">
                <label htmlFor="sig-type" className="text-sm font-medium">
                  Type d&apos;examen
                </label>
                <select
                  id="sig-type"
                  className={champClass}
                  {...register('type_examen')}
                >
                  {TYPES_EXAMEN.map((t) => (
                    <option key={t} value={t}>
                      {LIBELLES_TYPE_EXAMEN[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="sig-examen" className="text-sm font-medium">
                  Numéro de l&apos;examen
                </label>
                <input
                  id="sig-examen"
                  inputMode="numeric"
                  className={champClass}
                  aria-required="true"
                  aria-invalid={!!errors.examen_id}
                  aria-describedby={
                    errors.examen_id ? 'sig-examen-erreur' : undefined
                  }
                  {...register('examen_id')}
                />
                <div id="sig-examen-erreur">
                  <ErreurChamp errorMessage={errors.examen_id?.message} />
                </div>
              </div>
            </div>
          )}

          {!examen && constats && constats.length > 0 && (
            <div className="space-y-1">
              <label htmlFor="sig-constat" className="text-sm font-medium">
                Anomalie constatée (facultatif)
              </label>
              <select
                id="sig-constat"
                className={champClass}
                {...register('constat')}
              >
                <option value="">Aucune en particulier</option>
                {constats.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.libelle}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="sig-profil" className="text-sm font-medium">
              Profil prévenu
            </label>
            <select
              id="sig-profil"
              className={champClass}
              aria-required="true"
              aria-invalid={!!errors.profil_destinataire}
              aria-describedby={
                errors.profil_destinataire ? 'sig-profil-erreur' : undefined
              }
              defaultValue=""
              {...register('profil_destinataire')}
            >
              <option value="">Choisir un profil</option>
              {PROFILS.map((p) => (
                <option key={p} value={p}>
                  {LIBELLES_PROFIL[p]}
                </option>
              ))}
            </select>
            <div id="sig-profil-erreur">
              {errors.profil_destinataire && (
                <ErreurChamp errorMessage="Choisissez le profil à prévenir." />
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="sig-message" className="text-sm font-medium">
              Message
            </label>
            <textarea
              id="sig-message"
              rows={3}
              maxLength={LONGUEUR_MESSAGE}
              className={`${champClass} h-auto min-h-[72px] py-2`}
              aria-required="true"
              aria-invalid={!!errors.message}
              aria-describedby={
                errors.message ? 'sig-message-erreur' : 'sig-message-aide'
              }
              {...register('message')}
            />
            <p id="sig-message-aide" className="text-xs text-muted-foreground">
              {LONGUEUR_MESSAGE} caractères au plus, sans donnée clinique.
            </p>
            <div id="sig-message-erreur">
              <ErreurChamp errorMessage={errors.message?.message} />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={creation.isPending}>
              Envoyer le signalement
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
