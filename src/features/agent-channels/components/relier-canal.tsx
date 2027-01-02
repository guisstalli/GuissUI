'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { classeChamp, Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';
import { normaliserTelephone } from '@/utils/phone';

import { useCreateSender } from '../api/create-sender';
import type { Compte } from '../api/get-users';
import {
  CHANNEL_LABELS,
  CHANNELS,
  type Channel,
  relierCanalSchema,
  type RelierCanalValues,
} from '../types';

const DEPART: RelierCanalValues = { compte: '', canal: '', contact: '' };
const SON_COMPTE =
  'Refusé : un administrateur ne relie jamais un numéro à son propre compte.';

/** Demande une liaison entre un compte et un numéro ou une adresse. */
export function RelierCanal({
  comptes,
  comptesEnEchec,
  monAdresse,
}: {
  comptes: Compte[];
  comptesEnEchec: boolean;
  monAdresse: string | undefined;
}) {
  const id = useId();
  const { addNotification } = useNotifications();
  const [ouvert, setOuvert] = useState(false);
  const { register, handleSubmit, reset, watch, setError, formState } =
    useForm<RelierCanalValues>({
      resolver: zodResolver(relierCanalSchema),
      defaultValues: DEPART,
    });
  const { errors } = formState;
  const parCourriel = watch('canal') === 'email';

  const demande = useCreateSender({
    onSuccess: ({ user_id, user_email }) => {
      const nom = comptes.find((c) => c.id === user_id)?.nom ?? user_email;
      addNotification({
        type: 'success',
        title: `Code envoyé à ${nom}`,
        message: 'La liaison attend sa confirmation.',
      });
      setOuvert(false);
      reset(DEPART);
    },
  });

  const basculer = (suivant: boolean) => {
    if (!suivant) {
      reset(DEPART);
      demande.reset();
    }
    setOuvert(suivant);
  };

  const envoyer = ({ compte, canal, contact }: RelierCanalValues) => {
    const choisi = comptes.find((c) => String(c.id) === compte);
    if (choisi && choisi.email === monAdresse) {
      setError('compte', { message: SON_COMPTE });
      return;
    }
    demande.mutate({
      channel: canal as Channel,
      identifier: canal === 'whatsapp' ? normaliserTelephone(contact) : contact,
      user_id: Number(compte),
    });
  };

  const attributs = (champ: keyof RelierCanalValues) => ({
    id: `${id}-${champ}`,
    'aria-required': true,
    'aria-invalid': Boolean(errors[champ]),
    'aria-describedby': errors[champ] ? `${id}-${champ}-erreur` : undefined,
    ...register(champ),
  });
  const erreur = (champ: keyof RelierCanalValues) =>
    errors[champ] && (
      <p
        id={`${id}-${champ}-erreur`}
        role="alert"
        className="text-[13px] text-danger"
      >
        {errors[champ]?.message}
      </p>
    );

  return (
    <>
      <Button onClick={() => basculer(true)}>
        <Plus className="mr-1.5 size-4" aria-hidden="true" />
        Relier un canal
      </Button>
      <Dialog open={ouvert} onOpenChange={basculer}>
        <DialogContent className="max-h-dvh max-w-[420px] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Relier un canal à un compte</DialogTitle>
            <DialogDescription>
              La liaison devient active quand le titulaire confirme le code
              reçu.
            </DialogDescription>
          </DialogHeader>
          <form
            noValidate
            className="flex flex-col gap-3.5"
            onSubmit={handleSubmit(envoyer)}
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-compte`} className="text-sm font-medium">
                Compte
              </label>
              <select className={classeChamp} {...attributs('compte')}>
                <option value="">Choisir un compte…</option>
                {comptes.map((compte) => (
                  <option key={compte.id} value={compte.id}>
                    {compte.nom}
                    {compte.email === monAdresse && ' (vous)'}
                  </option>
                ))}
              </select>
              {erreur('compte')}
              {comptesEnEchec && (
                <p role="alert" className="text-[13px] text-danger">
                  La liste des comptes n&apos;a pas pu être chargée.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-canal`} className="text-sm font-medium">
                Canal
              </label>
              <select className={classeChamp} {...attributs('canal')}>
                <option value="">Choisir…</option>
                {CHANNELS.map((canal) => (
                  <option key={canal} value={canal}>
                    {CHANNEL_LABELS[canal]}
                  </option>
                ))}
              </select>
              {erreur('canal')}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-contact`} className="text-sm font-medium">
                {parCourriel ? 'Adresse e-mail' : 'Numéro WhatsApp'}
              </label>
              <Input
                autoComplete="off"
                inputMode={parCourriel ? 'email' : 'tel'}
                {...attributs('contact')}
              />
              {erreur('contact')}
            </div>
            {demande.isError && (
              <p role="alert" className="text-[13px] text-danger">
                {demande.error.message || "Le code n'a pas pu être envoyé."}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={demande.isPending}
                onClick={() => basculer(false)}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={demande.isPending}>
                Envoyer le code au titulaire
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
