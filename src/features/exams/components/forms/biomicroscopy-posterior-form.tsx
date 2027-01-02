'use client';

import { useFormContext, useWatch } from 'react-hook-form';

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Textarea,
} from '@/components/ui/form';
import { Segments } from '@/components/ui/segments/segments';

import { arrondirCd, explicationPapilleRequise } from '../../types/schemas';

import { BiomicroscopieOeil, type Structure } from './biomicroscopie-oeil';
import { MesureChamp } from './mesure-champ';

interface BiomicroscopyPosteriorFormProps {
  /** « od.bp_sg_posterieur » ou « og.bp_sg_posterieur ». */
  namePrefix: string;
  eyeLabel: string;
}

const STRUCTURES: readonly Structure[] = [
  {
    champ: 'vitre',
    libelle: 'Vitré',
    options: [
      ['NORMAL', 'Normal'],
      ['CORPS_FLOTTANTS', 'Corps flottants'],
      ['HEMORRAGIE', 'Hémorragie'],
      ['HYALITE', 'Hyalite'],
      ['PVR', 'PVR'],
      ['AUTRES', 'Autres'],
    ],
    precision: { si: 'AUTRES', champ: 'vitre_autres' },
  },
  {
    champ: 'papille',
    libelle: 'Papille',
    options: [
      ['NORMALE', 'Normale'],
      ['EXCAVATION_ELARGIE', 'Excavation élargie'],
      ['ATROPHIE', 'Atrophie'],
      ['OEDEME', 'Œdème'],
      ['DYSMORPHIE', 'Dysmorphie'],
      ['AUTRES', 'Autres'],
    ],
    precision: { si: 'AUTRES', champ: 'papille_autres' },
  },
  {
    champ: 'macula',
    libelle: 'Macula',
    options: [
      ['NORMAL', 'Normale'],
      ['CICATRICE', 'Cicatrice'],
      ['OEDEME', 'Œdème'],
      ['DMLA', 'DMLA'],
    ],
  },
  {
    champ: 'retine_peripherique',
    libelle: 'Rétine périphérique',
    options: [
      ['NORMAL', 'Normale'],
      ['CICATRICE', 'Cicatrice'],
      ['OEDEME', 'Œdème'],
      ['HEMORRAGIE', 'Hémorragie'],
      ['EXUDATS', 'Exsudats'],
      ['DEHISCENCE', 'Déhiscence'],
      ['AUTRE', 'Autre'],
    ],
    precision: { si: 'AUTRE', champ: 'retine_peripherique_autre' },
  },
  {
    champ: 'vaissaux_retinien',
    libelle: 'Vaisseaux Rétiniens',
    options: [
      ['NORMAUX', 'Normaux'],
      ['ARTERIOSCLEROSE', 'Artériosclérose'],
      ['OVR', 'OVR'],
      ['OAR', 'OAR'],
      ['NEOVAISSEUX', 'Néovaisseaux'],
    ],
  },
];

const EXPLICATIONS = [
  { valeur: 'physiologique', libelle: 'Grande papille physiologique' },
  { valeur: 'isnt_normal', libelle: 'ISNT normal' },
  { valeur: 'isnt_anormal', libelle: 'ISNT anormal' },
] as const;

/** Écart entre les deux yeux à faire vérifier (Pre, 11-13/10). */
const ECART_CD = 0.2;

/** Ce que l'API enregistrera quand ce n'est pas ce qui est tapé. */
const noteCd = (cd: unknown): string | null =>
  typeof cd === 'number' && arrondirCd(cd) !== cd
    ? `Sera enregistré ${String(arrondirCd(cd)).replace('.', ',')} (au dixième).`
    : null;

export function BiomicroscopyPosteriorForm({
  namePrefix,
  eyeLabel,
}: BiomicroscopyPosteriorFormProps) {
  const form = useFormContext();
  const [papille, cd, cdOd] = useWatch({
    control: form.control,
    name: [
      `${namePrefix}.papille`,
      `${namePrefix}.cd`,
      namePrefix.replace(/^og\./, 'od.') + '.cd',
    ],
  });

  /** Une explication qui n'est plus demandée ne reste pas enregistrée. */
  const suivreExplication = (nouvellePapille: string, nouveauCd: number) => {
    if (explicationPapilleRequise(nouvellePapille, nouveauCd)) return;
    form.setValue(`${namePrefix}.papille_explication`, null);
  };

  return (
    <BiomicroscopieOeil
      namePrefix={namePrefix}
      eyeLabel={eyeLabel}
      segment="Segment postérieur"
      structures={STRUCTURES}
      autresDetails={['papille_explication', 'observation']}
      onStructure={(champ, valeur) =>
        champ === 'papille' && suivreExplication(valeur ?? '', cd)
      }
      avis={[
        // Dit une seule fois, sous l'œil gauche.
        namePrefix.startsWith('og.') &&
        typeof cd === 'number' &&
        typeof cdOd === 'number' &&
        Math.abs(arrondirCd(cd) - arrondirCd(cdOd)) >= ECART_CD - 1e-9
          ? 'Écart de C/D entre les deux yeux : vérifiez.'
          : null,
      ]}
      mesure={
        <>
          <MesureChamp
            name={`${namePrefix}.cd`}
            nom={`${eyeLabel}, rapport C/D, facultatif`}
            libelle="Rapport C/D (facultatif)"
            className="max-w-48"
            note={noteCd(cd)}
            onChanger={(valeur) => suivreExplication(papille, valeur ?? 0)}
          />
          {explicationPapilleRequise(papille, cd) && (
            <FormField
              control={form.control}
              name={`${namePrefix}.papille_explication`}
              render={({ field, fieldState }) => (
                <div className="space-y-1.5">
                  <p aria-hidden="true" className="text-sm font-medium">
                    Papille normale avec un C/D élevé : précisez{' '}
                    <span className="text-danger">*</span>
                  </p>
                  <Segments
                    usage="reponse"
                    libelle={`${eyeLabel}, papille normale avec un C/D élevé : précisez, obligatoire`}
                    options={EXPLICATIONS}
                    valeur={field.value}
                    onChange={field.onChange}
                  />
                  {fieldState.error && (
                    <p role="alert" className="text-xs font-medium text-danger">
                      {fieldState.error.message}
                    </p>
                  )}
                </div>
              )}
            />
          )}
        </>
      }
    >
      <FormField
        control={form.control}
        name={`${namePrefix}.observation`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              <span className="sr-only">{eyeLabel}, </span>
              Observation
            </FormLabel>
            <FormControl>
              <Textarea
                {...field}
                value={field.value ?? ''}
                onChange={(e) => field.onChange(e.target.value || null)}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </BiomicroscopieOeil>
  );
}
