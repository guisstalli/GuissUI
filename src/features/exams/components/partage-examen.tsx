'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, Loader2, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { isValidPhoneNumber } from 'react-phone-number-input';
import { z } from 'zod';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/form/checkbox';
import { Input } from '@/components/ui/form/input';
import { Label } from '@/components/ui/form/label';
import { PhoneInput } from '@/components/ui/form/phone-input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/form/radio-group';
import { useNotifications } from '@/components/ui/notifications';
import { useGardeNavigation } from '@/hooks/use-garde-navigation';

import {
  type EtatEnvoi,
  type ShareExamType,
  type ShareLink,
  useCreateShareLink,
} from '../api/create-share-link';

const HEURES_MAX = 8760;
const LIEN_NON_COPIE =
  "Le lien n'a pas été copié : il ne pourra plus être affiché après fermeture.";

const entier = (valeur: string) =>
  /^\d+$/.test(valeur.trim()) ? Number(valeur.trim()) : NaN;

const PartageSchema = z
  .object({
    document: z.enum(['dossier', 'conclusion']),
    heures: z.string().refine((v) => {
      const heures = entier(v);
      return heures >= 1 && heures <= HEURES_MAX;
    }, 'Entre 1 et 8760 heures (un an).'),
    consultations: z
      .string()
      .refine(
        (v) => v.trim() === '' || entier(v) >= 1,
        'Un nombre entier, au moins 1, ou vide.',
      ),
    envoyer: z.boolean(),
    telephone: z.string(),
    courriel: z.string().trim(),
  })
  .superRefine(({ envoyer, telephone, courriel }, ctx) => {
    if (!envoyer) return;
    if (telephone && !isValidPhoneNumber(telephone)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['telephone'],
        message:
          "Numéro invalide : indiquez l'indicatif, ex. +221 77 123 45 67.",
      });
    }
    if (courriel && !z.string().email().safeParse(courriel).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['courriel'],
        message: 'Adresse incomplète. Exemple : nom@exemple.sn',
      });
    }
  });
type PartageValeurs = z.infer<typeof PartageSchema>;

const DOCUMENTS = [
  {
    code: 'dossier',
    nom: 'Dossier complet',
    detail: "Toutes les mesures de l'examen",
  },
  {
    code: 'conclusion',
    nom: 'Conclusion seule',
    detail: 'Diagnostic, aptitude et ordonnance',
  },
] as const;

const ecrireFin = (date: Date): string => {
  const jour = date.toLocaleDateString('fr-FR');
  const heure = date
    .toLocaleTimeString('fr-FR', { hour: 'numeric', minute: '2-digit' })
    .replace(':', ' h ');
  return `${jour} à ${heure}`;
};

const MOTS_ENVOI: Record<EtatEnvoi, string> = {
  en_file: 'envoi en cours',
  ignore: 'non envoyé',
  echec: "échec de l'envoi",
};
const TONS_ENVOI = {
  en_file: 'info',
  ignore: 'neutre',
  echec: 'danger',
} as const;

interface PartageExamenProps {
  type: ShareExamType;
  examId: number;
  /** « A. Sarr, examen du 12/12/2026 à Thiès ». */
  examen: string;
  telephone?: string | null;
  /** Une conclusion non validée ne sort pas (PRE-8). */
  conclusionAValider: boolean;
  retourHref: string;
}

/** Crée un lien de consultation sans compte, montré une seule fois. */
export function PartageExamen({
  type,
  examId,
  examen,
  telephone,
  conclusionAValider,
  retourHref,
}: PartageExamenProps) {
  const [cree, setCree] = useState<{
    lien: ShareLink;
    document: PartageValeurs['document'];
    envoyer: boolean;
  } | null>(null);

  return (
    <Card className="mx-auto w-full max-w-2xl gap-5">
      <div className="flex items-center gap-3 px-6">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary">
          <Share2 className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold">
            Lien de consultation sans compte
          </h2>
          <p className="text-[13px] text-muted-foreground">{examen}</p>
        </div>
      </div>
      <CardContent>
        {cree ? (
          <LienCree {...cree} retourHref={retourHref} />
        ) : (
          <Formulaire
            type={type}
            examId={examId}
            telephone={telephone}
            conclusionAValider={conclusionAValider}
            retourHref={retourHref}
            onCree={setCree}
          />
        )}
      </CardContent>
    </Card>
  );
}

function Erreur({ id, children }: { id: string; children?: string }) {
  return (
    children && (
      <p id={id} role="alert" className="text-xs text-danger">
        {children}
      </p>
    )
  );
}

function Formulaire({
  type,
  examId,
  telephone,
  conclusionAValider,
  retourHref,
  onCree,
}: Omit<PartageExamenProps, 'examen'> & {
  onCree: (cree: {
    lien: ShareLink;
    document: PartageValeurs['document'];
    envoyer: boolean;
  }) => void;
}) {
  const router = useRouter();
  const numero = telephone && isValidPhoneNumber(telephone) ? telephone : '';
  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PartageValeurs>({
    resolver: zodResolver(PartageSchema),
    defaultValues: {
      document: 'dossier',
      heures: '48',
      consultations: '',
      envoyer: true,
      telephone: numero,
      courriel: '',
    },
  });
  const { mutate, isPending, error } = useCreateShareLink();
  const envoyer = watch('envoyer');
  const heures = entier(watch('heures'));

  const creer = (valeurs: PartageValeurs) =>
    mutate(
      {
        exam_type: type,
        exam_id: examId,
        document: valeurs.document,
        ttl_hours: entier(valeurs.heures),
        max_access: valeurs.consultations.trim()
          ? entier(valeurs.consultations)
          : undefined,
        notify: valeurs.envoyer,
        ...(valeurs.envoyer && {
          to_phone: valeurs.telephone || undefined,
          to_email: valeurs.courriel || undefined,
        }),
      },
      {
        onSuccess: (lien) =>
          onCree({
            lien,
            document: valeurs.document,
            envoyer: valeurs.envoyer,
          }),
      },
    );

  return (
    <form onSubmit={handleSubmit(creer)} noValidate className="space-y-5">
      <Controller
        control={control}
        name="document"
        render={({ field }) => (
          <div className="space-y-2">
            <p id="partage-document" className="text-sm font-medium">
              Document
            </p>
            <RadioGroup
              aria-labelledby="partage-document"
              value={field.value}
              onValueChange={field.onChange}
              className="grid gap-2.5 sm:grid-cols-2"
            >
              {DOCUMENTS.map(({ code, nom, detail }) => {
                const ferme = code === 'conclusion' && conclusionAValider;
                return (
                  <Label
                    key={code}
                    htmlFor={`partage-${code}`}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors hover:border-border-strong has-[:disabled]:cursor-not-allowed has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary-subtle has-[:disabled]:opacity-60"
                  >
                    <RadioGroupItem
                      id={`partage-${code}`}
                      value={code}
                      disabled={ferme}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="block text-sm font-medium">{nom}</span>
                      <span className="block text-[13px] text-muted-foreground">
                        {ferme ? 'Après validation par un médecin' : detail}
                      </span>
                    </span>
                  </Label>
                );
              })}
            </RadioGroup>
          </div>
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="partage-heures">Valable pendant (heures)</Label>
          <Input
            id="partage-heures"
            inputMode="numeric"
            aria-required="true"
            aria-invalid={!!errors.heures}
            aria-describedby="partage-heures-aide partage-heures-erreur"
            {...register('heures')}
          />
          <p id="partage-heures-aide" className="text-xs text-muted-foreground">
            {heures >= 1 && heures <= HEURES_MAX
              ? `Jusqu'au ${ecrireFin(new Date(Date.now() + heures * 3_600_000))}`
              : 'Durée en heures'}
          </p>
          <Erreur id="partage-heures-erreur">{errors.heures?.message}</Erreur>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="partage-consultations">
            Consultations au plus (facultatif)
          </Label>
          <Input
            id="partage-consultations"
            inputMode="numeric"
            placeholder="Sans limite"
            aria-invalid={!!errors.consultations}
            aria-describedby="partage-consultations-erreur"
            {...register('consultations')}
          />
          <Erreur id="partage-consultations-erreur">
            {errors.consultations?.message}
          </Erreur>
        </div>
      </div>

      <Controller
        control={control}
        name="envoyer"
        render={({ field }) => (
          <div className="flex items-center gap-2.5">
            <Checkbox
              id="partage-envoyer"
              checked={field.value}
              onCheckedChange={(coche) => {
                field.onChange(coche === true);
                // Décocher vide les destinataires ; recocher reprend le dossier.
                setValue('telephone', numero);
                setValue('courriel', '');
              }}
            />
            <Label htmlFor="partage-envoyer" className="cursor-pointer">
              Envoyer le lien au patient (WhatsApp, courriel)
            </Label>
          </div>
        )}
      />

      {envoyer && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="partage-telephone">Téléphone WhatsApp</Label>
            <Controller
              control={control}
              name="telephone"
              render={({ field }) => (
                <PhoneInput
                  id="partage-telephone"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  name={field.name}
                  aria-describedby="partage-telephone-erreur"
                  aria-invalid={!!errors.telephone}
                />
              )}
            />
            <p className="text-xs text-muted-foreground">
              Laissé vide : le numéro du dossier, s&apos;il y en a un.
            </p>
            <Erreur id="partage-telephone-erreur">
              {errors.telephone?.message}
            </Erreur>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="partage-courriel">Courriel (facultatif)</Label>
            <Input
              id="partage-courriel"
              type="email"
              aria-invalid={!!errors.courriel}
              aria-describedby="partage-courriel-erreur"
              {...register('courriel')}
            />
            <Erreur id="partage-courriel-erreur">
              {errors.courriel?.message}
            </Erreur>
          </div>
        </div>
      )}

      {error && (
        <Bandeau ton="anormal">
          {error.message || "Le lien n'a pas pu être créé."}
        </Bandeau>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(retourHref)}
        >
          Annuler
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          )}
          Créer le lien
        </Button>
      </div>
    </form>
  );
}

function LienCree({
  lien,
  document,
  envoyer,
  retourHref,
}: {
  lien: ShareLink;
  document: PartageValeurs['document'];
  envoyer: boolean;
  retourHref: string;
}) {
  const router = useRouter();
  const { addNotification } = useNotifications();
  const [copie, setCopie] = useState(false);
  const [alerte, setAlerte] = useState(false);
  // Un lien ou le bouton Précédent feraient aussi perdre l'adresse.
  useGardeNavigation(() => !copie, LIEN_NON_COPIE);

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(lien.url);
      setCopie(true);
      setAlerte(false);
    } catch {
      addNotification({
        type: 'error',
        title: 'Copie impossible',
        message: 'Sélectionnez le lien et copiez-le à la main.',
      });
    }
  };

  const envois = [
    { nom: 'WhatsApp', etat: lien.notification?.whatsapp },
    { nom: 'Courriel', etat: lien.notification?.email },
  ].filter(
    (envoi): envoi is { nom: string; etat: EtatEnvoi } =>
      envoi.etat !== undefined && envoi.etat in MOTS_ENVOI,
  );
  const { max_access: limite } = lien;

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="partage-lien">Lien créé</Label>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id="partage-lien"
            readOnly
            value={lien.url}
            className="min-w-0 flex-1 basis-60"
            onFocus={(e) => e.currentTarget.select()}
          />
          <Button type="button" onClick={() => void copier()}>
            <Copy className="size-4" aria-hidden="true" />
            {copie ? 'Copié' : 'Copier le lien'}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant="info">
          {DOCUMENTS.find(({ code }) => code === document)?.nom}
        </Badge>
        <Badge variant="neutre">
          Valable jusqu&apos;au {ecrireFin(new Date(lien.expires_at))}
        </Badge>
        <Badge variant="neutre">
          {limite === null
            ? 'Consultations sans limite'
            : `${limite} consultation${limite > 1 ? 's' : ''} au plus`}
        </Badge>
        {!envoyer && <Badge variant="neutre">Non envoyé</Badge>}
        {envoyer &&
          envois.map(({ nom, etat }) => (
            <Badge key={nom} variant={TONS_ENVOI[etat]}>
              {nom} : {MOTS_ENVOI[etat]}
            </Badge>
          ))}
      </div>

      {alerte && <Bandeau>{LIEN_NON_COPIE}</Bandeau>}

      <div className="flex justify-end gap-3 border-t border-border pt-4">
        {alerte ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(retourHref)}
          >
            Fermer quand même
          </Button>
        ) : (
          <Button
            type="button"
            variant={copie ? 'default' : 'outline'}
            onClick={() => (copie ? router.push(retourHref) : setAlerte(true))}
          >
            Terminé
          </Button>
        )}
      </div>
    </div>
  );
}
