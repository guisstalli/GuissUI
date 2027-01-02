'use client';

import { type ReactNode, useId } from 'react';
import type { FieldPath, UseFormReturn } from 'react-hook-form';

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form/form';
import { Switch } from '@/components/ui/form/switch';
import { Input } from '@/components/ui/input';
import { Segments } from '@/components/ui/segments/segments';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { FormulaireEvenement } from '@/features/events/types/formulaire';
import { useSites } from '@/features/sites/api/get-sites';

// Au niveau de l'application et non d'une feature : ces champs composent
// `events` et `sites`, et une feature n'en importe pas une autre.

interface ChampsProps {
  form: UseFormReturn<FormulaireEvenement>;
}

type ChampTexte = Extract<
  FieldPath<FormulaireEvenement>,
  | 'titre'
  | 'date_event'
  | 'date_fin'
  | 'heure_debut'
  | 'heure_fin'
  | 'lieu'
  | 'ville'
  | 'lien_inscription_externe'
>;

function Texte({
  form,
  name,
  libelle,
  ...champ
}: ChampsProps & {
  name: ChampTexte;
  libelle: ReactNode;
} & Omit<React.ComponentProps<typeof Input>, 'form' | 'name'>) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{libelle}</FormLabel>
          <FormControl>
            <Input {...champ} {...field} value={field.value ?? ''} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

const PUBLICS = [
  { valeur: 'adulte', libelle: 'Adultes' },
  { valeur: 'enfant', libelle: 'Enfants' },
  { valeur: 'les_deux', libelle: 'Adultes et enfants' },
  { valeur: 'conducteurs', libelle: 'Conducteurs' },
] as const;

/** Quatre choix à l'écran, deux champs dans l'API. Aucun n'est coché d'avance. */
function ChampPublic({ form }: ChampsProps) {
  const titre = useId();
  const conducteurs = form.watch('pour_conducteurs');
  return (
    <FormField
      control={form.control}
      name="type_examen"
      render={({ field, fieldState }) => (
        <div className="grid gap-2">
          <p id={titre} className="text-sm font-medium">
            Public
          </p>
          <Segments
            libelle="Public"
            usage="reponse"
            options={PUBLICS}
            valeur={conducteurs ? 'conducteurs' : field.value}
            onChange={(choix) => {
              const pourConducteurs = choix === 'conducteurs';
              form.setValue('pour_conducteurs', pourConducteurs, {
                shouldDirty: true,
              });
              // Un événement conducteurs est un événement d'adultes.
              field.onChange(pourConducteurs ? 'adulte' : choix);
            }}
          />
          {fieldState.error && (
            <p role="alert" className="text-sm text-destructive">
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}

/** « L'événement ». */
export function ChampsPresentation({ form }: ChampsProps) {
  return (
    <>
      <Texte
        form={form}
        name="titre"
        libelle="Titre"
        placeholder="Ex. Dépistage adultes — Thiès"
      />
      <ChampPublic form={form} />
    </>
  );
}

/** « Où et quand ». */
export function ChampsLieuEtDate({ form }: ChampsProps) {
  const { data: sites } = useSites({ params: { limit: 100 } });
  const sitesActifs = (sites?.results ?? []).filter((s) => s.is_active);
  const nomDuSite = (id: number | undefined) =>
    sitesActifs.find((site) => site.id === id)?.libelle ?? '';

  /** Le lieu reprend le nom du site tant qu'il n'a pas été précisé. */
  const suivreLeSite = (ancien: number | undefined, nouveau: number) => {
    const lieu = form.getValues('lieu').trim();
    if (lieu && lieu !== nomDuSite(ancien)) return;
    form.setValue('lieu', nomDuSite(nouveau), {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Le site de l'événement est posé sur chaque patient qui s'y
            inscrit, dès la création de sa fiche. Sans lui, les fiches
            restaient sans lieu. */}
        <FormField
          control={form.control}
          name="site_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Site</FormLabel>
              <Select
                value={field.value ? String(field.value) : ''}
                onValueChange={(valeur) => {
                  const ancien = field.value;
                  field.onChange(Number(valeur));
                  suivreLeSite(ancien, Number(valeur));
                }}
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choisir le site" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {sitesActifs.map((site) => (
                    <SelectItem key={site.id} value={String(site.id)}>
                      {site.libelle}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <Texte
          form={form}
          name="lieu"
          libelle="Lieu précis"
          placeholder="Ex. École Malick Sy, Thiès"
          maxLength={255}
        />
      </div>
      <div className="grid grid-cols-2 items-start gap-3 lg:grid-cols-4">
        <Texte form={form} name="date_event" libelle="Date" type="date" />
        {/* Vide = une seule journée, le cas courant. */}
        <Texte
          form={form}
          name="date_fin"
          libelle="Se termine le (facultatif)"
          type="date"
          min={form.watch('date_event') || undefined}
        />
        <Texte form={form} name="heure_debut" libelle="Début" type="time" />
        <Texte form={form} name="heure_fin" libelle="Fin" type="time" />
      </div>
    </>
  );
}

/** « Accueil ». */
export function ChampsAccueil({ form }: ChampsProps) {
  return (
    <FormField
      control={form.control}
      name="capacite_max"
      render={({ field }) => (
        <FormItem className="max-w-xs">
          <FormLabel>Capacité (facultatif)</FormLabel>
          <FormControl>
            <Input
              type="number"
              min={1}
              step={1}
              placeholder="Ex. 60"
              {...field}
              value={field.value ?? ''}
              onChange={(e) =>
                field.onChange(e.target.value ? Number(e.target.value) : null)
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** Ce que le site public affiche en plus. */
export function ChampsPagePublique({ form }: ChampsProps) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Texte
          form={form}
          name="ville"
          libelle="Ville (facultatif)"
          placeholder="Ex. Thiès"
        />
        <Texte
          form={form}
          name="lien_inscription_externe"
          libelle="Inscription sur un autre site (facultatif)"
          type="url"
          placeholder="https://"
        />
      </div>
      <FormField
        control={form.control}
        name="gratuit"
        render={({ field }) => (
          <FormItem className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
            <div>
              <FormLabel>Gratuit</FormLabel>
              <p className="mt-1 text-xs text-muted-foreground">
                Le mot « Gratuit » s’affiche sur l’affiche
              </p>
            </div>
            <FormControl>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </FormControl>
          </FormItem>
        )}
      />
    </>
  );
}
