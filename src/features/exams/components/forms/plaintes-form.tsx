'use client';

import { type ReactNode, useId } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';
import {
  Checkbox,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@/components/ui/form';
import { cn } from '@/lib/utils';

import {
  EYE_LABELS,
  EYE_OPTIONS,
  EYE_SYMPTOMS,
  PTOSIS_TYPE_LABELS,
  PTOSIS_TYPES,
} from '../../types/schemas';

import { ChoixChamp } from './choix-champ';

type Symptome = (typeof EYE_SYMPTOMS)[number];

const LIBELLES: Record<Symptome, string> = {
  AUCUN: 'Aucune',
  BAV: "Baisse d'acuité visuelle",
  ROUGEUR: 'Rougeur',
  DOULEUR: 'Douleur',
  DIPLOPIE: 'Diplopie',
  STRABISME: 'Strabisme',
  NYSTAGMUS: 'Nystagmus',
  PTOSIS: 'Ptosis',
  PURIT_OCULAIRE: 'Prurit oculaire',
  LARMOIEMENT: 'Larmoiement',
  SECRETIONS: 'Sécrétions',
  AUTRES: 'Autres',
};

const OEIL = {
  champ: 'eye',
  libelle: 'Œil concerné',
  options: EYE_OPTIONS.map((oeil) => [oeil, EYE_LABELS[oeil]] as const),
} as const;

/** Plaintes que l'API garde deux fois : dans la liste, et à part avec leurs précisions. */
const PRECISIONS = {
  DIPLOPIE: {
    cle: 'diplopie',
    champs: [
      {
        champ: 'type',
        libelle: 'Type',
        options: [
          ['monoculaire', 'Monoculaire'],
          ['binoculaire', 'Binoculaire'],
        ],
      },
    ],
  },
  STRABISME: {
    cle: 'strabisme',
    champs: [
      {
        champ: 'type',
        libelle: 'Type',
        options: [
          ['convergent', 'Convergent'],
          ['divergent', 'Divergent'],
        ],
      },
      OEIL,
    ],
  },
  NYSTAGMUS: { cle: 'nystagmus', champs: [OEIL] },
  PTOSIS: {
    cle: 'ptosis',
    champs: [
      {
        champ: 'type',
        libelle: 'Type',
        options: PTOSIS_TYPES.map((t) => [t, PTOSIS_TYPE_LABELS[t]] as const),
      },
      OEIL,
    ],
  },
} as const;

type SymptomePrecise = keyof typeof PRECISIONS;
const PRECISES = Object.keys(PRECISIONS) as SymptomePrecise[];
const estPrecise = (s: string): s is SymptomePrecise => s in PRECISIONS;

interface PlaintesFormProps {
  namePrefix?: string;
}

function Precision({
  titre,
  children,
}: {
  titre: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="space-y-2.5 border-t border-border pt-4"
    >
      <h3 id={id} className="text-base font-semibold text-foreground">
        {titre}
      </h3>
      {children}
    </div>
  );
}

/** Plaintes du jour. Rien de coché veut dire que la question n'a pas été posée. */
export function PlaintesForm({ namePrefix = '' }: PlaintesFormProps) {
  const form = useFormContext();
  const prefix = namePrefix ? `${namePrefix}.` : '';
  const valeurs = (useWatch({
    control: form.control,
    ...(namePrefix && { name: namePrefix }),
  }) ?? {}) as Record<string, unknown>;

  const liste = (valeurs.eye_symptom ?? []) as Symptome[];
  // Un dossier ancien peut n'avoir la plainte que d'un seul des deux côtés.
  const plaintes = EYE_SYMPTOMS.filter(
    (s) =>
      liste.includes(s) ||
      (estPrecise(s) && valeurs[PRECISIONS[s].cle] === true),
  );
  const nombre = plaintes.filter((s) => s !== 'AUCUN').length;
  const aucune = nombre === 0 && plaintes.length === 1;

  const poser = (champ: string, valeur: unknown) =>
    form.setValue(prefix + champ, valeur);

  /** `null` : question non posée. Seul « Aucune » répond « non ». */
  const poserPrecise = (
    symptome: SymptomePrecise,
    presente: boolean | null,
  ) => {
    const { cle, champs } = PRECISIONS[symptome];
    poser(cle, presente);
    // PRE-2 : le degré n'est exigé que pour un ptosis saisi ici.
    if (symptome === 'PTOSIS') poser('ptosis_modifie', true);
    if (presente === true) return;
    champs.forEach(({ champ }) => poser(`${cle}_${champ}`, null));
  };

  /** Seule la plainte touchée change : le reste d'un dossier ancien ne bouge pas. */
  const basculer = (symptome: Symptome, coche: boolean) => {
    const autres = liste.filter((s) => s !== symptome);
    if (coche && symptome === 'AUCUN') {
      // « Aucune » et une plainte s'excluent, dans les deux sens.
      poser('eye_symptom', ['AUCUN']);
      PRECISES.forEach((s) => poserPrecise(s, false));
      poser('autre', null);
      return;
    }
    // « Aucune » retirée, ses quatre « non » partent avec elle.
    if (liste.includes('AUCUN')) {
      PRECISES.forEach((s) => poserPrecise(s, null));
    }
    poser(
      'eye_symptom',
      coche ? [...autres.filter((s) => s !== 'AUCUN'), symptome] : autres,
    );
    if (estPrecise(symptome)) poserPrecise(symptome, coche ? true : null);
    if (symptome === 'AUTRES' && !coche) poser('autre', null);
  };

  const preciser = (symptome: SymptomePrecise) => {
    if (!liste.includes(symptome)) basculer(symptome, true);
    else poserPrecise(symptome, true);
  };

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Plaintes</h2>
          <p className="text-sm text-muted-foreground">
            Cochez ce dont le patient se plaint aujourd’hui
          </p>
        </div>
        <Badge
          aria-live="polite"
          className="tabular-nums"
          variant={aucune ? 'succes' : nombre === 0 ? 'neutre' : 'info'}
        >
          {aucune
            ? 'Aucune plainte'
            : nombre === 0
              ? 'Rien de coché'
              : `${nombre} plainte${nombre > 1 ? 's' : ''}`}
        </Badge>
      </div>

      <FormField
        control={form.control}
        name={`${prefix}eye_symptom`}
        render={() => (
          <FormItem>
            <div
              role="group"
              aria-label="Symptômes oculaires"
              className="grid gap-2 min-[420px]:grid-cols-2 lg:grid-cols-4"
            >
              {EYE_SYMPTOMS.map((symptome) => {
                const coche = plaintes.includes(symptome);
                return (
                  <label
                    key={symptome}
                    className={cn(
                      'cible flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors',
                      coche
                        ? 'border-info bg-info-subtle'
                        : 'border-border bg-card hover:border-border-strong',
                    )}
                  >
                    <Checkbox
                      checked={coche}
                      onCheckedChange={(c) => basculer(symptome, c === true)}
                    />
                    {LIBELLES[symptome]}
                  </label>
                );
              })}
            </div>
            <FormMessage />
          </FormItem>
        )}
      />

      {PRECISES.filter((s) => plaintes.includes(s)).map((symptome) => {
        const { cle, champs } = PRECISIONS[symptome];
        return (
          <Precision key={symptome} titre={LIBELLES[symptome]}>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {champs.map(({ champ, libelle, options }) => (
                <ChoixChamp
                  key={champ}
                  obligatoire
                  name={`${prefix}${cle}_${champ}`}
                  sujet={LIBELLES[symptome]}
                  libelle={libelle}
                  options={options}
                  onChoisir={() => preciser(symptome)}
                />
              ))}
            </div>
          </Precision>
        );
      })}

      {plaintes.includes('AUTRES') && (
        <Precision titre="Autres">
          <FormField
            control={form.control}
            name={`${prefix}autre`}
            render={({ field }) => (
              <FormItem className="max-w-xl">
                <FormLabel>
                  Précisez la plainte{' '}
                  <span aria-hidden="true" className="text-danger">
                    *
                  </span>
                  <span className="sr-only"> obligatoire</span>
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) => field.onChange(e.target.value || null)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Precision>
      )}
    </section>
  );
}
