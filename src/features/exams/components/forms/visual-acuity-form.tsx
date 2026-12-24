'use client';

import { useFormContext, useWatch } from 'react-hook-form';

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Label,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

import {
  STADE_BASSE_VISION_LABELS,
  STADES_BASSE_VISION,
} from '../../types/schemas';

import { AcuityAlerts } from './acuity-alerts';

const PARINAUD_VALUES = [
  '1.5',
  '2',
  '2.5',
  '3',
  '4',
  '5',
  '6',
  '8',
  '10',
  '12',
  '14',
];

const EYES = [
  { key: 'od', label: 'OD (Droit)' },
  { key: 'og', label: 'OG (Gauche)' },
  { key: 'odg', label: 'ODG (Binoculaire)' },
] as const;

interface VisualAcuityFormProps {
  namePrefix?: string;
}

/** Parinaud d'un œil : liste P1,5 à P14, effaçable. */
function ParinaudSelect({ name, label }: { name: string; label: string }) {
  const form = useFormContext();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-xs">{label}</FormLabel>
          <Select
            onValueChange={(val) => field.onChange(val ? Number(val) : null)}
            value={field.value?.toString() ?? ''}
          >
            <FormControl>
              <SelectTrigger className="w-full px-2 sm:px-3">
                <SelectValue placeholder="Choisir" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {PARINAUD_VALUES.map((val) => (
                <SelectItem key={val} value={val}>
                  {val}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {field.value != null && (
            <button
              type="button"
              className="text-xs text-muted-foreground underline"
              aria-label={`Effacer le Parinaud ${label}`}
              onClick={() => field.onChange(null)}
            >
              Effacer
            </button>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** Valeur d'acuité (0 à 10). */
function AcuiteInput({ name, label }: { name: string; label: string }) {
  const form = useFormContext();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-xs">{label}</FormLabel>
          <FormControl>
            <Input
              type="number"
              step="0.001"
              min="0"
              max="10"
              placeholder="0 - 10"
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

/**
 * Stade de basse vision : ce que « 0 » veut dire. N'apparaît que si l'acuité
 * de l'œil vaut 0 (champ conditionnel) ; revenir à une autre valeur le vide.
 */
function StadeSelect({
  acuiteName,
  stadeName,
  label,
}: {
  acuiteName: string;
  stadeName: string;
  label: string;
}) {
  const form = useFormContext();
  const acuite = useWatch({ control: form.control, name: acuiteName });
  if (acuite !== 0) return null;
  return (
    <FormField
      control={form.control}
      name={stadeName}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-xs">{label}</FormLabel>
          <Select
            onValueChange={(val) => field.onChange(val || null)}
            value={field.value ?? ''}
          >
            <FormControl>
              <SelectTrigger className="w-full px-2 sm:px-3">
                <SelectValue placeholder="Stade requis..." />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {STADES_BASSE_VISION.map((stade) => (
                <SelectItem key={stade} value={stade}>
                  {STADE_BASSE_VISION_LABELS[stade]}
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

/** Un groupe d'acuité (sans ou avec lunettes) : trois valeurs, deux stades. */
function AcuiteGroup({
  title,
  prefix,
  fieldPrefix,
}: {
  title: string;
  prefix: string;
  fieldPrefix: 'avsc' | 'avac';
}) {
  return (
    <div className="space-y-3">
      <Label className="text-xs font-medium text-muted-foreground">
        {title}
      </Label>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {EYES.map((eye) => (
          <AcuiteInput
            key={eye.key}
            name={`${prefix}${fieldPrefix}_${eye.key}`}
            label={eye.label}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <StadeSelect
          acuiteName={`${prefix}${fieldPrefix}_od`}
          stadeName={`${prefix}${fieldPrefix}_od_stade`}
          label="Stade OD (acuité 0)"
        />
        <StadeSelect
          acuiteName={`${prefix}${fieldPrefix}_og`}
          stadeName={`${prefix}${fieldPrefix}_og_stade`}
          label="Stade OG (acuité 0)"
        />
      </div>
    </div>
  );
}

/**
 * Visual Acuity Form Component
 * Shared between Child and Adult exams
 *
 * FIELDS (decimal 0–10):
 * - AVSC: OD / OG / ODG (Sans Correction), stade si 0
 * - AVAC: OD / OG / ODG (Avec Correction), stade si 0
 * - Parinaud (vision de près) : OD / OG / ODG
 */
export function VisualAcuityForm({ namePrefix = '' }: VisualAcuityFormProps) {
  const form = useFormContext();
  const prefix = namePrefix ? `${namePrefix}.` : '';

  const correction = useWatch({
    control: form.control,
    name: `${prefix}correction`,
  });

  return (
    <section className="space-y-6">
      <div className="border-b border-border pb-2">
        <h3 className="text-sm font-semibold text-foreground">
          Acuité Visuelle
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Mesures d&apos;acuité visuelle et de correction
        </p>
      </div>

      {/* Parinaud par œil */}
      <div className="space-y-3">
        <Label className="text-xs font-medium text-muted-foreground">
          Parinaud (Vision de près)
        </Label>
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {EYES.map((eye) => (
            <ParinaudSelect
              key={eye.key}
              name={`${prefix}parinaud_${eye.key}`}
              label={eye.label}
            />
          ))}
        </div>
      </div>

      <FormField
        control={form.control}
        name={`${prefix}correction`}
        render={({ field }) => (
          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
            <div className="space-y-0.5">
              <FormLabel>Avec Correction prescrite&nbsp;?</FormLabel>
              <FormDescription>
                Activer pour saisir les valeurs avec surcorrection
              </FormDescription>
            </div>
            <FormControl>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </FormControl>
          </FormItem>
        )}
      />

      <AcuiteGroup
        title="Sans Correction (AVSC)"
        prefix={prefix}
        fieldPrefix="avsc"
      />
      <AcuiteGroup title="Avec Lunettes" prefix={prefix} fieldPrefix="avac" />

      <AcuityAlerts prefix={prefix} />

      {/* CHAMPS AVEC CORRECTION CONDITIONNELS */}
      {correction && (
        <div className="border-medical-info/20 bg-medical-info/5 space-y-6 rounded-lg border p-4">
          <div className="space-y-3">
            <Label className="text-xs font-semibold text-medical-info">
              Acuité avec correction prescrite (AVAC)
            </Label>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {EYES.map((eye) => (
                <AcuiteInput
                  key={eye.key}
                  name={`${prefix}avac_${eye.key}_prescrite`}
                  label={eye.key.toUpperCase()}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
