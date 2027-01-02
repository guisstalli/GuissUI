'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Image as ImageIcon, Lock, Upload } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import {
  CarteReglage,
  classeLectureSeule,
} from '@/components/ui/carte-reglage/carte-reglage';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { Textarea } from '@/components/ui/form/textarea';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';
import { Skeleton } from '@/components/ui/skeleton';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

import { useClinicSettings } from '../api/get-clinic-settings';
import { useUpdateClinicSettings } from '../api/update-clinic-settings';
import {
  type ClinicSettings,
  type ClinicSettingsUpdateInput,
  ClinicSettingsUpdateSchema,
} from '../types/schemas';

/** Identité de l'établissement, imprimée sur les documents. */
export function Etablissement() {
  const { data, isPending, refetch } = useClinicSettings();
  if (isPending) return <Skeleton className="h-96 max-w-3xl rounded-xl" />;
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
        L&apos;établissement n&apos;a pas pu être chargé.
      </Bandeau>
    );
  }
  return <ClinicSettingsForm settings={data} />;
}

type Attributs = Parameters<
  NonNullable<Parameters<typeof ChampSaisie>[0]['rendre']>
>[0];

export function ClinicSettingsForm({ settings }: { settings: ClinicSettings }) {
  const modifiable = useHasCapability(CAPABILITY.CONFIG_MANAGE);
  const { addNotification } = useNotifications();
  const fichier = useRef<HTMLInputElement>(null);
  const [apercu, setApercu] = useState<string | null>(settings.logo);
  const [nouveauLogo, setNouveauLogo] = useState<File | null>(null);

  const { mutate, isPending } = useUpdateClinicSettings({
    onSuccess: () => {
      setNouveauLogo(null);
      addNotification({ type: 'success', title: 'Enregistré' });
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ClinicSettingsUpdateInput>({
    resolver: zodResolver(ClinicSettingsUpdateSchema),
    defaultValues: {
      name: settings.name ?? '',
      address: settings.address ?? '',
      phone: settings.phone ?? '',
      email: settings.email ?? '',
      website: settings.website ?? '',
      numero_etablissement: settings.numero_etablissement ?? '',
      mentions_legales: settings.mentions_legales ?? '',
    },
  });

  const enregistrer = (valeurs: ClinicSettingsUpdateInput) => {
    const corps = new FormData();
    Object.entries(valeurs).forEach(([cle, valeur]) => {
      if (valeur !== undefined && valeur !== null) {
        corps.append(cle, String(valeur));
      }
    });
    if (nouveauLogo) corps.append('logo', nouveauLogo);
    mutate(corps);
  };

  const champ = (
    nom: keyof ClinicSettingsUpdateInput,
    libelle: string,
    rendre: (attributs: Attributs) => ReactNode,
  ) => (
    <ChampSaisie
      libelle={libelle}
      valeur=""
      onChange={() => undefined}
      erreur={errors[nom]?.message}
      rendre={rendre}
    />
  );

  return (
    <form onSubmit={handleSubmit(enregistrer)}>
      <CarteReglage
        titre="Établissement"
        sousTitre="En tête des ordonnances et des factures"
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
          aria-label="Établissement"
          className={`grid gap-4 sm:grid-cols-2 ${classeLectureSeule}`}
        >
          {champ('name', "Nom de l'établissement", (attributs) => (
            <Input {...attributs} {...register('name')} placeholder="Nom" />
          ))}
          {champ('address', 'Adresse', (attributs) => (
            <Input
              {...attributs}
              {...register('address')}
              placeholder="Adresse"
            />
          ))}
          {champ('phone', 'Téléphone', (attributs) => (
            <Input
              {...attributs}
              {...register('phone')}
              placeholder="+221 33 …"
            />
          ))}
          {champ('email', 'Courriel', (attributs) => (
            <Input
              {...attributs}
              {...register('email')}
              placeholder="contact@exemple.sn"
            />
          ))}

          <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-muted">
              {apercu ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={apercu}
                  alt="Logo de l'établissement"
                  className="size-full object-contain"
                />
              ) : (
                <ImageIcon
                  className="size-6 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Logo</p>
              <p className="text-xs text-muted-foreground">
                PNG, JPG ou SVG, en haut des ordonnances et des factures
              </p>
            </div>
            {modifiable && (
              <>
                <input
                  ref={fichier}
                  type="file"
                  accept="image/*"
                  aria-label="Choisir un logo"
                  className="hidden"
                  onChange={(e) => {
                    const choisi = e.target.files?.[0];
                    if (!choisi) return;
                    setNouveauLogo(choisi);
                    setApercu(URL.createObjectURL(choisi));
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  icon={<Upload aria-hidden="true" />}
                  onClick={() => fichier.current?.click()}
                >
                  {apercu ? 'Changer le logo' : 'Ajouter un logo'}
                </Button>
              </>
            )}
          </div>

          {champ('website', 'Site web', (attributs) => (
            <Input
              {...attributs}
              {...register('website')}
              placeholder="https://exemple.sn"
            />
          ))}
          {champ('numero_etablissement', "N° d'établissement", (attributs) => (
            <Input {...attributs} {...register('numero_etablissement')} />
          ))}
          <div className="sm:col-span-2">
            {champ(
              'mentions_legales',
              'Mentions légales en bas de page',
              (attributs) => (
                <Textarea
                  {...attributs}
                  {...register('mentions_legales')}
                  rows={3}
                />
              ),
            )}
          </div>
        </fieldset>
      </CarteReglage>
    </form>
  );
}
