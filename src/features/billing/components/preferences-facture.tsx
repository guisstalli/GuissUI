'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import {
  CarteReglage,
  classeLectureSeule,
} from '@/components/ui/carte-reglage/carte-reglage';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { Input } from '@/components/ui/form';
import { Textarea } from '@/components/ui/form/textarea';
import { useNotifications } from '@/components/ui/notifications';
import { Skeleton } from '@/components/ui/skeleton';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

import { useBillingPreferences } from '../api/get-billing-preferences';
import { useUpdateBillingPreferences } from '../api/update-billing-preferences';
import type { BillingPreferences } from '../types/schemas';

const schema = z.object({
  prefixe_facture: z
    .string()
    .trim()
    .min(1, 'Écrivez le début du numéro.')
    .max(10, '10 caractères au plus.'),
  conditions_paiement: z.string().max(200, '200 caractères au plus.'),
  mention_legale: z.string(),
});
type Saisie = z.infer<typeof schema>;

/** Ce qui s'imprime sur chaque facture. */
export function PreferencesFacture() {
  const { data, isPending, refetch } = useBillingPreferences();
  if (isPending) return <Skeleton className="h-72 max-w-3xl rounded-xl" />;
  if (!data) {
    return (
      <Bandeau
        ton="anormal"
        action={
          <Button variant="outline" onClick={() => void refetch()}>
            Réessayer
          </Button>
        }
      >
        Les réglages de facturation n&apos;ont pas pu être chargés.
      </Bandeau>
    );
  }
  return <Formulaire preferences={data} />;
}

function Formulaire({ preferences }: { preferences: BillingPreferences }) {
  const modifiable = useHasCapability(CAPABILITY.BILLING_MANAGE);
  const { addNotification } = useNotifications();
  const { mutate, isPending } = useUpdateBillingPreferences({
    onSuccess: () => addNotification({ type: 'success', title: 'Enregistré' }),
  });
  const { register, handleSubmit, formState } = useForm<Saisie>({
    resolver: zodResolver(schema),
    defaultValues: {
      prefixe_facture: preferences.prefixe_facture,
      conditions_paiement: preferences.conditions_paiement,
      mention_legale: preferences.mention_legale,
    },
  });
  const { errors } = formState;

  return (
    <form onSubmit={handleSubmit((saisie) => mutate(saisie))}>
      <CarteReglage
        titre="Facturation"
        sousTitre="Imprimé sur chaque facture"
        className="max-w-3xl"
        etiquette={
          !modifiable && (
            <Badge variant="neutre">
              <Lock aria-hidden="true" />
              Lecture seule
            </Badge>
          )
        }
        pied={
          modifiable && (
            <Button type="submit" isLoading={isPending} disabled={isPending}>
              Enregistrer
            </Button>
          )
        }
      >
        <fieldset
          disabled={!modifiable}
          aria-label="Facturation"
          className={`grid gap-4 sm:grid-cols-2 ${classeLectureSeule}`}
        >
          <ChampSaisie
            libelle="Début du numéro de facture"
            valeur=""
            onChange={() => undefined}
            erreur={errors.prefixe_facture?.message}
            obligatoire
            rendre={(attributs) => (
              <Input
                {...attributs}
                {...register('prefixe_facture')}
                aria-required="true"
                placeholder="FAC"
              />
            )}
          />
          <ChampSaisie
            libelle="Conditions de paiement"
            valeur=""
            onChange={() => undefined}
            erreur={errors.conditions_paiement?.message}
            rendre={(attributs) => (
              <Input
                {...attributs}
                {...register('conditions_paiement')}
                placeholder="Paiement à la prestation"
              />
            )}
          />
          <div className="sm:col-span-2">
            <ChampSaisie
              libelle="Mention en bas de facture"
              valeur=""
              onChange={() => undefined}
              rendre={(attributs) => (
                <Textarea
                  {...attributs}
                  {...register('mention_legale')}
                  rows={3}
                  placeholder="Mention légale"
                />
              )}
            />
          </div>
        </fieldset>
      </CarteReglage>
    </form>
  );
}
