'use client';

import type { ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { DictableField } from '@/components/ui/dictation/dictable-field';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/form';
import { Segments } from '@/components/ui/segments/segments';
import { cn } from '@/lib/utils';

import type { ChildExamFormValues } from '../../types/child-exam';
import {
  CLINICAL_CHECK_VALUES,
  COVER_TEST_DIRECTIONS,
  COVER_TEST_TYPES,
  HIRSCHBERG_DETAIL_VALUES,
  HIRSCHBERG_TYPES,
  LATERALITY_VALUES,
  REFLEX_VALUES,
  STEREOSCOPY_LANG_VALUES,
} from '../../types/schemas';
import { NOMS_REFLET } from '../../utils/mesures-du-jour';

const NOMS: Record<string, string> = {
  orthotropie: 'Orthotropie',
  esotropie: 'Ésotropie',
  exotropie: 'Exotropie',
  tropie: 'Tropie',
  phorie: 'Phorie',
  bord_pupillaire: 'Bord pupillaire',
  iris: 'Iris',
  limbe: 'Limbe',
  exo: 'Exo',
  eso: 'Éso',
  normale: 'Normale',
  reussi: 'Réussi',
  echoue: 'Échoué',
  non_fait: 'Non fait',
  od: 'Œil droit',
  og: 'Œil gauche',
  odg: 'Les deux yeux',
  normal: 'Normal',
  anormal: 'Anormal',
};

type NomDe<Bloc extends 'visionBinoculaire' | 'clinicalCheck'> =
  `${Bloc}.${Exclude<keyof ChildExamFormValues[Bloc], 'id'> & string}`;
type Champ = NomDe<'visionBinoculaire'> | NomDe<'clinicalCheck'>;

const options = <T extends string>(
  valeurs: readonly T[],
  noms: Record<string, string> = NOMS,
) => valeurs.map((valeur) => ({ valeur, libelle: noms[valeur] ?? valeur }));

/** Libellé à gauche, réponses côte à côte, « Effacer » une fois répondu. */
function Ligne<T extends string>({
  libelle,
  choix,
  valeur,
  onChoisir,
  children,
}: {
  libelle: string;
  choix: readonly { valeur: T; libelle: string }[];
  valeur: T | null | undefined;
  onChoisir: (valeur: T | null) => void;
  children?: ReactNode;
}) {
  return (
    <div className="grid items-start gap-2 py-2.5 md:grid-cols-[180px_minmax(0,1fr)] md:gap-4">
      <div className="text-sm font-medium md:pt-2">{libelle}</div>
      <div className="min-w-0 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Segments
            usage="reponse"
            libelle={libelle}
            options={choix}
            valeur={valeur}
            onChange={onChoisir}
          />
          {valeur && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Effacer : ${libelle}`}
              onClick={() => onChoisir(null)}
            >
              Effacer
            </Button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

function Obligatoire() {
  return (
    <>
      <span className="text-danger" aria-hidden="true">
        {' '}
        *
      </span>
      <span className="sr-only"> obligatoire</span>
    </>
  );
}

function Liste({
  nom,
  libelle,
  choix,
}: {
  nom: Champ;
  libelle: string;
  choix: readonly { valeur: string; libelle: string }[];
}) {
  const { control } = useFormContext<ChildExamFormValues>();
  return (
    <FormField
      control={control}
      name={nom}
      render={({ field }) => (
        <FormItem className="w-56 max-w-full">
          <FormLabel>
            {libelle}
            <Obligatoire />
          </FormLabel>
          <Select
            value={field.value ?? ''}
            onValueChange={(v) => v && field.onChange(v)}
          >
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choisir…" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {choix.map((option) => (
                <SelectItem key={option.valeur} value={option.valeur}>
                  {option.libelle}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * Examen clinique de l'enfant sur une page : vision binoculaire, puis fond
 * d'œil. Les champs dépendants se vident au clic et jamais à l'affichage :
 * rouvrir un dossier sans y toucher n'en change aucune valeur.
 */
export function CliniqueEnfantForm() {
  const { control, setValue } = useFormContext<ChildExamFormValues>();
  const vb = useWatch({ control, name: 'visionBinoculaire' });
  const ancien = useWatch({ control, name: 'clinicalCheck' });

  const poser = (valeurs: Partial<Record<Champ, string | null>>) => {
    for (const [champ, valeur] of Object.entries(valeurs)) {
      setValue(champ as Champ, valeur as never, {
        shouldDirty: true,
        shouldTouch: true,
      });
    }
  };

  const reflet = vb.pupillary_reflex ?? null;
  const refletAnormal = reflet !== null && reflet !== 'rouge';
  // Le reflet se saisit une fois et remplit les deux champs de l'API.
  const versAncien = (valeur: string | null) =>
    valeur === null ? null : valeur === 'rouge' ? 'normal' : 'anormal';
  const choisirReflet = (valeur: string | null) => {
    const garde = valeur !== null && valeur !== 'rouge';
    poser({
      'visionBinoculaire.pupillary_reflex': valeur,
      'clinicalCheck.reflet_pupillaire': versAncien(valeur),
      'clinicalCheck.reflet_pupillaire_detail': garde
        ? (vb.pupillary_reflex_detail ?? null)
        : null,
      ...(!garde && {
        'visionBinoculaire.pupillary_reflex_laterality': null,
        'visionBinoculaire.pupillary_reflex_detail': null,
      }),
    });
  };
  const discordant =
    !!ancien.reflet_pupillaire &&
    ancien.reflet_pupillaire !== versAncien(reflet);

  const coverTest = (vue: 'vl' | 'vp', libelle: string) => {
    const type = vb[`cover_test_${vue}_type`];
    return (
      <Ligne
        libelle={libelle}
        choix={options(COVER_TEST_TYPES)}
        valeur={type}
        onChoisir={(valeur) =>
          poser({
            [`visionBinoculaire.cover_test_${vue}_type`]: valeur,
            ...((valeur === null || valeur === 'orthotropie') && {
              [`visionBinoculaire.cover_test_${vue}_direction`]: null,
            }),
          })
        }
      >
        {type && type !== 'orthotropie' && (
          <Liste
            nom={`visionBinoculaire.cover_test_${vue}_direction`}
            libelle="Direction"
            choix={options(COVER_TEST_DIRECTIONS)}
          />
        )}
      </Ligne>
    );
  };

  return (
    <div className="space-y-6">
      <section aria-labelledby="vision-binoculaire">
        <h3
          id="vision-binoculaire"
          className="scroll-mt-4 text-[15px] font-semibold"
        >
          Vision binoculaire
        </h3>
        <Ligne
          libelle="Hirschberg"
          choix={options(HIRSCHBERG_TYPES)}
          valeur={vb.hirschberg_type}
          onChoisir={(valeur) =>
            poser({
              'visionBinoculaire.hirschberg_type': valeur,
              ...((valeur === null || valeur === 'orthotropie') && {
                'visionBinoculaire.hirschberg_detail': null,
              }),
            })
          }
        >
          {vb.hirschberg_type && vb.hirschberg_type !== 'orthotropie' && (
            <Liste
              nom="visionBinoculaire.hirschberg_detail"
              libelle="Détail"
              choix={options(HIRSCHBERG_DETAIL_VALUES)}
            />
          )}
        </Ligne>
        {coverTest('vl', 'Cover test de loin')}
        {coverTest('vp', 'Cover test de près')}
        <Ligne
          libelle="Test de Lang II"
          choix={options(STEREOSCOPY_LANG_VALUES)}
          valeur={vb.stereoscopy_lang}
          onChoisir={(valeur) =>
            poser({ 'visionBinoculaire.stereoscopy_lang': valeur })
          }
        />
        <Ligne
          libelle="Reflet pupillaire"
          choix={options(REFLEX_VALUES, NOMS_REFLET)}
          valeur={reflet}
          onChoisir={choisirReflet}
        >
          {discordant && (
            <Bandeau>
              L&apos;ancien écran « Examen clinique » note ce reflet «{' '}
              {NOMS[ancien.reflet_pupillaire ?? '']} »
              {ancien.reflet_pupillaire_detail &&
                ` (${ancien.reflet_pupillaire_detail})`}
              . Choisissez-le ici pour n&apos;en garder qu&apos;un.
            </Bandeau>
          )}
          {refletAnormal && (
            <div className="flex flex-wrap items-start gap-3">
              <Liste
                nom="visionBinoculaire.pupillary_reflex_laterality"
                libelle="Latéralité"
                choix={options(LATERALITY_VALUES)}
              />
              <FormField
                control={control}
                name="visionBinoculaire.pupillary_reflex_detail"
                render={({ field }) => (
                  <FormItem className="min-w-0 flex-1 basis-60">
                    <FormLabel>
                      Précision
                      <Obligatoire />
                    </FormLabel>
                    <DictableField
                      champ="enfant.reflet_pupillaire_detail"
                      label="Précision du reflet pupillaire"
                    >
                      <FormControl>
                        <Input
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => {
                            field.onChange(e.target.value);
                            poser({
                              'clinicalCheck.reflet_pupillaire_detail':
                                e.target.value,
                            });
                          }}
                        />
                      </FormControl>
                    </DictableField>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}
          {reflet === 'leucocorie' && (
            <p role="status" className="text-sm font-medium text-danger">
              Leucocorie : signalée en rouge en tête de la conclusion.
            </p>
          )}
        </Ligne>
      </section>

      <section
        aria-labelledby="fond-oeil"
        className="border-t border-border pt-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="fond-oeil" className="scroll-mt-4 text-[15px] font-semibold">
            Fond d&apos;œil
          </h3>
          <p
            className={cn(
              'rounded-lg border px-3 py-1.5 text-[13px]',
              reflet === 'leucocorie'
                ? 'border-danger bg-danger-subtle text-danger'
                : refletAnormal
                  ? 'border-warning bg-warning-subtle text-warning'
                  : 'border-border bg-surface-muted text-text-secondary',
            )}
          >
            Reflet pupillaire :{' '}
            <span className="font-semibold">
              {reflet ? NOMS_REFLET[reflet] : 'non saisi'}
            </span>
          </p>
        </div>
        <Ligne
          libelle="Les deux yeux"
          choix={options(CLINICAL_CHECK_VALUES)}
          valeur={ancien.fond_oeil}
          onChoisir={(valeur) =>
            poser({
              'clinicalCheck.fond_oeil': valeur,
              ...(valeur !== 'anormal' && { 'clinicalCheck.fo_detail': null }),
            })
          }
        >
          {ancien.fond_oeil === 'anormal' && (
            <FormField
              control={control}
              name="clinicalCheck.fo_detail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Précision
                    <Obligatoire />
                  </FormLabel>
                  <DictableField
                    champ="enfant.fond_oeil_detail"
                    label="Précision du fond d'œil"
                  >
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value ?? ''}
                        placeholder="Œil concerné (OD, OG ou les deux) et ce qui est vu"
                      />
                    </FormControl>
                  </DictableField>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </Ligne>
      </section>
    </div>
  );
}
