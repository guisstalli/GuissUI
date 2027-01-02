'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { AppShell as Shell } from '@/app/_shell';
import { EvenementEnregistre } from '@/app/gestion/evenements/evenement-enregistre';
import {
  ChampsAccueil,
  ChampsLieuEtDate,
  ChampsPagePublique,
  ChampsPresentation,
} from '@/app/gestion/evenements/event-form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form/form';
import { GardeNavigationDialog } from '@/components/ui/garde-navigation/garde-navigation-dialog';
import { useNotifications } from '@/components/ui/notifications';
import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';
import { useUnpublishEvent } from '@/features/events/api/publish-event';
import { ApercuEvenement } from '@/features/events/components/apercu-evenement';
import { ChampPhoto } from '@/features/events/components/champ-photo';
import { RetirerEvenementDialog } from '@/features/events/components/retirer-evenement-dialog';
import {
  type Resultat,
  useEnregistrerEvenement,
} from '@/features/events/hooks/use-enregistrer-evenement';
import {
  type FormulaireEvenement,
  FormulaireEvenementSchema,
} from '@/features/events/types/formulaire';
import type { EventStaff } from '@/features/events/types/schemas';
import {
  photoApresEnvoi,
  saisiDepuis,
  valeursDe,
} from '@/features/events/utils/valeurs-formulaire';
import { useGardeNavigation } from '@/hooks/use-garde-navigation';
import { cn } from '@/lib/utils';

const EditeurDescription = dynamic(
  () => import('@/features/events/components/editeur-description'),
  { ssr: false, loading: () => <Skeleton className="h-[560px] w-full" /> },
);

function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section
      aria-label={titre}
      className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <h3 className="text-base font-semibold">{titre}</h3>
      {children}
    </section>
  );
}

function etatEnClair(event: EventStaff | undefined, modifie: boolean): string {
  if (modifie) return 'Modifications non enregistrées';
  if (!event) return 'Visible sur la page publique dès sa création';
  return event.publication === 'publie'
    ? 'Publié sur le site'
    : 'Brouillon enregistré';
}

const OBLIGATOIRE_POUR_PUBLIER = {
  alt: 'Dites ce que montre la photo avant de publier.',
  credit: 'Indiquez l’auteur et la licence avant de publier.',
} as const;

/** Page de création et de modification d'un événement. */
export function EditeurEvenement({ event: initial }: { event?: EventStaff }) {
  const router = useRouter();
  const { addNotification } = useNotifications();
  const [event, setEvent] = useState(initial);
  const form = useForm<FormulaireEvenement>({
    resolver: zodResolver(FormulaireEvenementSchema),
    defaultValues: valeursDe(initial),
  });
  const { isDirty, errors } = form.formState;
  const valeurs = useWatch({ control: form.control }) as FormulaireEvenement;
  const { photo } = valeurs;

  useGardeNavigation(
    useCallback(() => isDirty, [isDirty]),
    'Des modifications ne sont pas enregistrées.',
  );

  const changer = <Champ extends keyof FormulaireEvenement>(
    champ: Champ,
    valeur: FormulaireEvenement[Champ],
  ) =>
    // Le type d'une clé générique n'est pas résolu par react-hook-form.
    form.setValue(champ, valeur as never, { shouldDirty: true });

  const enregistrement = useEnregistrerEvenement({
    onPhotoEnvoyee: (image, envoyee) =>
      changer(
        'photo',
        photoApresEnvoi(form.getValues('photo'), envoyee, image),
      ),
  });
  const retrait = useUnpublishEvent();
  // Dernier écran : l'événement est en ligne, rien d'autre n'est en saisie.
  const [fini, setFini] = useState<'nouveau' | 'modifie' | null>(null);
  const [descriptionOuverte, setDescriptionOuverte] = useState(
    () => valeursDe(initial).description_html !== '',
  );
  const [confirmerRetrait, setConfirmerRetrait] = useState(false);
  const occupe = enregistrement.isPending || retrait.isPending;
  const estPublie = event?.publication === 'publie';

  /** Repart de ce que le serveur a gardé, sans effacer ce qui a été tapé depuis l'envoi. */
  const reprendre = (suivant: EventStaff, envoyees: FormulaireEvenement) => {
    const tapeDepuis = saisiDepuis(envoyees, form.getValues());
    form.reset(valeursDe(suivant));
    Object.entries(tapeDepuis).forEach(([champ, valeur]) =>
      changer(champ as keyof FormulaireEvenement, valeur as never),
    );
    setEvent(suivant);
  };

  const terminer = ({
    event: suivant,
    envoyees,
    publicationRefusee,
  }: Resultat) => {
    const etaitEnLigne = estPublie;
    const saisieEnCours =
      Object.keys(saisiDepuis(envoyees, form.getValues())).length > 0;
    reprendre(suivant, envoyees);
    if (publicationRefusee) return;
    const enLigne = suivant.publication === 'publie';
    addNotification({
      type: 'success',
      title: enLigne ? 'Publié sur le site' : 'Brouillon enregistré',
      message: enLigne
        ? `« ${suivant.titre} » est visible par le public.`
        : `« ${suivant.titre} » n’est pas visible sur le site.`,
    });
    // Ce qui a été tapé pendant l'envoi reste à enregistrer.
    if (enLigne && !saisieEnCours) {
      setFini(etaitEnLigne ? 'modifie' : 'nouveau');
    }
  };

  const retirer = (publie: EventStaff) =>
    retrait.mutate(publie.id, {
      onSuccess: (retire) => {
        reprendre(retire, valeursDe(publie));
        setConfirmerRetrait(false);
        addNotification({
          type: 'success',
          title: 'Retiré du site',
          message: `« ${retire.titre} » n’est plus visible sur le site. Les inscriptions restent.`,
        });
      },
    });

  // Le nouvel événement a maintenant une adresse : recharger la page le retrouve.
  // Changer d'adresse remonte l'écran : on attend que tout soit enregistré.
  // En ligne, c'est le dernier écran qui s'affiche.
  const nouvelId = initial || isDirty || estPublie ? undefined : event?.id;
  useEffect(() => {
    if (nouvelId) router.replace(paths.events.staff.edit.getHref(nouvelId));
    // Le routeur change d'identité à chaque rendu en test.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nouvelId]);

  const enregistrer = (publier: boolean) =>
    form.handleSubmit((saisie) => {
      const manquants = (['alt', 'credit'] as const).filter(
        (champ) =>
          (publier || estPublie) && saisie.photo && !saisie.photo[champ].trim(),
      );
      manquants.forEach((champ) =>
        form.setError(`photo.${champ}`, {
          message: OBLIGATOIRE_POUR_PUBLIER[champ],
        }),
      );
      if (manquants.length) return;
      enregistrement.mutate(
        { event, valeurs: saisie, publier },
        { onSuccess: terminer },
      );
    })();

  const erreursPhoto = errors.photo as
    | Partial<Record<'alt' | 'credit', { message?: string }>>
    | undefined;

  if (event && fini) {
    return (
      <Shell title="Événements">
        <EvenementEnregistre event={event} nouveau={fini === 'nouveau'} />
      </Shell>
    );
  }

  return (
    <Shell title="Événements">
      <Form {...form}>
        <div className="grid gap-5">
          <header className="z-10 -mx-4 -mt-4 flex flex-wrap items-center gap-3 border-b border-border bg-background px-4 py-3 sm:sticky sm:-top-6 sm:-mx-6 sm:-mt-6 sm:px-6">
            <Button variant="ghost" size="icon" asChild>
              <Link
                href={paths.events.staff.list.getHref()}
                aria-label="Retour aux événements"
              >
                <ArrowLeft className="size-5" />
              </Link>
            </Button>
            <div className="mr-auto min-w-0">
              <h2 className="truncate text-lg font-semibold">
                {event ? "Modifier l'événement" : 'Nouvel événement'}
              </h2>
              <p role="status" className="text-sm text-muted-foreground">
                {etatEnClair(event, isDirty)}
              </p>
            </div>
            {estPublie && (
              <Button
                variant="outline"
                disabled={occupe || isDirty}
                title={
                  isDirty ? 'Enregistrez d’abord vos modifications' : undefined
                }
                onClick={() => setConfirmerRetrait(true)}
              >
                Retirer du site
              </Button>
            )}
            {!estPublie && (
              <Button
                variant="outline"
                disabled={occupe}
                onClick={() => void enregistrer(false)}
              >
                Enregistrer le brouillon
              </Button>
            )}
            <Button
              disabled={occupe}
              onClick={() => void enregistrer(!estPublie)}
            >
              {enregistrement.isPending
                ? 'Enregistrement…'
                : estPublie
                  ? 'Enregistrer les modifications'
                  : event
                    ? 'Publier sur le site'
                    : "Créer l'événement"}
            </Button>
          </header>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="grid min-w-0 gap-5">
              <Section titre="L'événement">
                <ChampsPresentation form={form} />
              </Section>
              <Section titre="Où et quand">
                {event && (
                  <p className="text-xs text-muted-foreground">
                    Les patients déjà enregistrés gardent le site qu’ils ont
                    reçu.
                  </p>
                )}
                <ChampsLieuEtDate form={form} />
              </Section>
              <Section titre="Accueil">
                <ChampsAccueil form={form} />
                <div>
                  <button
                    type="button"
                    aria-expanded={descriptionOuverte}
                    aria-controls="bloc-description"
                    onClick={() => setDescriptionOuverte(!descriptionOuverte)}
                    className="cible inline-flex min-h-8 items-center gap-1.5 rounded-md text-sm font-medium text-text-secondary hover:text-foreground"
                  >
                    <ChevronRight
                      aria-hidden="true"
                      className={cn(
                        'size-4 transition-transform',
                        descriptionOuverte && 'rotate-90',
                      )}
                    />
                    Description (facultatif)
                  </button>
                  <div
                    id="bloc-description"
                    hidden={!descriptionOuverte}
                    className="mt-3"
                  >
                    {descriptionOuverte && (
                      <EditeurDescription
                        valeur={valeurs.description_html}
                        onChange={(html) => changer('description_html', html)}
                      />
                    )}
                  </div>
                </div>
              </Section>
              <Section titre="Photo de l’affiche">
                <ChampPhoto
                  photo={photo}
                  cadrage={{ x: valeurs.cadrage_x, y: valeurs.cadrage_y }}
                  erreurs={{
                    alt: erreursPhoto?.alt?.message,
                    credit: erreursPhoto?.credit?.message,
                  }}
                  onPhoto={(nouvelle) => {
                    form.clearErrors('photo');
                    changer('photo', nouvelle);
                  }}
                  onCadrage={({ x, y }) => {
                    changer('cadrage_x', x);
                    changer('cadrage_y', y);
                  }}
                />
              </Section>
              <Section titre="Page publique">
                <ChampsPagePublique form={form} />
              </Section>
            </div>
            <aside
              aria-label="Aperçu"
              className="mx-auto grid w-full max-w-[420px] gap-3 xl:sticky xl:top-16 xl:max-h-[calc(100vh-10rem)] xl:overflow-y-auto"
            >
              <h3 className="text-base font-semibold">Aperçu</h3>
              <ApercuEvenement
                valeurs={valeurs}
                eventId={event?.id}
                lien={
                  event &&
                  `${window.location.origin}${paths.events.publicDetail.getHref(event.slug)}`
                }
              />
            </aside>
          </div>
        </div>
      </Form>
      {event && confirmerRetrait && (
        <RetirerEvenementDialog
          event={event}
          enCours={retrait.isPending}
          onConfirmer={() => retirer(event)}
          onFermer={() => setConfirmerRetrait(false)}
        />
      )}
      <GardeNavigationDialog />
    </Shell>
  );
}
