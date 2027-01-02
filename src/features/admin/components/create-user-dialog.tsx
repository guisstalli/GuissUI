'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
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
import { getRoleLabel, ROLES } from '@/lib/authorization';
import { rolesCreables } from '@/lib/comptes';
import { normaliserTelephone } from '@/utils/phone';

import { useCreateUser } from '../api/create-user';
import {
  CreateUserSchema,
  type CreateUserInput,
  type UserListItem,
} from '../types/schemas';

const VIDE: CreateUserInput = {
  title: '',
  first_name: '',
  last_name: '',
  email: '',
  phone_number: '',
  role: '',
};

const CIVILITES = [
  { valeur: '', libelle: '—' },
  { valeur: 'MR', libelle: 'M.' },
  { valeur: 'MME', libelle: 'Mme' },
  { valeur: 'MLLE', libelle: 'Mlle' },
];

interface CreateUserDialogProps {
  /** Rôle de la personne connectée : il borne les rôles proposés. */
  role: string;
  /** Comptes existants, pour dire un doublon avant l'envoi. */
  comptes: UserListItem[];
}

export function CreateUserDialog({ role, comptes }: CreateUserDialogProps) {
  const { addNotification } = useNotifications();
  const [ouvert, setOuvert] = useState(false);
  const { control, handleSubmit, reset, setError } = useForm<CreateUserInput>({
    resolver: zodResolver(CreateUserSchema),
    defaultValues: VIDE,
  });
  const creation = useCreateUser({
    onSuccess: () => {
      addNotification({
        type: 'success',
        title: 'Compte créé',
        message: 'Le mot de passe provisoire part par e-mail.',
      });
      basculer(false);
    },
  });

  const basculer = (suivant: boolean) => {
    if (!suivant) reset(VIDE);
    setOuvert(suivant);
  };

  const creer = (valeurs: CreateUserInput) => {
    const adresse = valeurs.email.toLowerCase();
    const numero = normaliserTelephone(valeurs.phone_number);
    if (comptes.some(({ email }) => email.toLowerCase() === adresse)) {
      setError('email', { message: 'Cette adresse a déjà un compte.' });
      return;
    }
    if (
      comptes.some(
        ({ phone_number }) =>
          phone_number && normaliserTelephone(phone_number) === numero,
      )
    ) {
      setError('phone_number', {
        message: 'Ce numéro est déjà utilisé par un autre compte.',
      });
      return;
    }
    creation.mutate(valeurs);
  };

  return (
    <>
      <Button onClick={() => setOuvert(true)}>
        <Plus className="mr-1.5 size-4" aria-hidden="true" />
        Créer un compte
      </Button>
      <Dialog open={ouvert} onOpenChange={basculer}>
        <DialogContent className="max-h-dvh max-w-[440px] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Créer un compte</DialogTitle>
            <DialogDescription className="sr-only">
              Le compte est actif dès sa création.
            </DialogDescription>
          </DialogHeader>
          <form
            noValidate
            className="flex flex-col gap-3.5"
            onSubmit={handleSubmit(creer)}
          >
            <div className="grid gap-3 sm:grid-cols-[96px_1fr_1fr]">
              <Controller
                control={control}
                name="title"
                render={({ field }) => (
                  <ChampSaisie
                    libelle="Civilité"
                    valeur={field.value}
                    onChange={field.onChange}
                    rendre={(attributs) => (
                      <select {...attributs} {...field} className={classeChamp}>
                        {CIVILITES.map(({ valeur, libelle }) => (
                          <option key={valeur} value={valeur}>
                            {libelle}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                )}
              />
              {(['first_name', 'last_name'] as const).map((nom) => (
                <Controller
                  key={nom}
                  control={control}
                  name={nom}
                  render={({ field, fieldState }) => (
                    <ChampSaisie
                      libelle={nom === 'first_name' ? 'Prénom' : 'Nom'}
                      obligatoire
                      maxLength={50}
                      valeur={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      erreur={fieldState.error?.message}
                    />
                  )}
                />
              ))}
            </div>
            <Controller
              control={control}
              name="email"
              render={({ field, fieldState }) => (
                <ChampSaisie
                  libelle="Adresse e-mail"
                  obligatoire
                  valeur={field.value}
                  onChange={field.onChange}
                  erreur={fieldState.error?.message}
                  rendre={(attributs) => (
                    <Input
                      {...attributs}
                      {...field}
                      type="email"
                      autoComplete="off"
                      aria-required="true"
                    />
                  )}
                />
              )}
            />
            <Controller
              control={control}
              name="phone_number"
              render={({ field, fieldState }) => (
                <ChampSaisie
                  libelle="Téléphone"
                  obligatoire
                  valeur={field.value}
                  onChange={field.onChange}
                  erreur={fieldState.error?.message}
                  rendre={(attributs) => (
                    <Input
                      {...attributs}
                      {...field}
                      type="tel"
                      autoComplete="off"
                      maxLength={20}
                      placeholder="77 123 45 67"
                      aria-required="true"
                    />
                  )}
                />
              )}
            />
            <Controller
              control={control}
              name="role"
              render={({ field, fieldState }) => (
                <ChampSaisie
                  libelle="Rôle"
                  obligatoire
                  valeur={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  erreur={fieldState.error?.message}
                  options={rolesCreables(role).map((valeur) => ({
                    valeur,
                    libelle: getRoleLabel(valeur),
                  }))}
                >
                  <p className="text-xs text-muted-foreground">
                    Les droits du rôle s&apos;appliquent dès la création.
                    {role === ROLES.ADMIN &&
                      ' Médecin, Agent de saisie et Administrateur : créés par un super-utilisateur.'}
                  </p>
                </ChampSaisie>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={creation.isPending}
                onClick={() => basculer(false)}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={creation.isPending}>
                {creation.isPending ? 'Création…' : 'Créer le compte'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
