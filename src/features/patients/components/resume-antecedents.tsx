import { cn } from '@/lib/utils';

import type { MedicalHistoryFormValues } from '../types/medical-history-schema';
import { FAMILIAL_LABELS, TYPE_ADDICTION_LABELS } from '../types/schemas';
import { reponseDonnee } from '../utils/antecedents-demandes';

const reponse = (
  valeur: boolean | null | undefined,
  siOui: string,
  siNon = 'Non',
): string =>
  valeur === true ? siOui : valeur === false ? siNon : 'Non renseigné';

interface ResumeAntecedentsProps {
  valeurs: MedicalHistoryFormValues;
  /** Les addictions ne sont demandées qu'aux conducteurs. */
  addictions: boolean;
}

/** Antécédents déjà notés, en quatre tuiles. */
export function ResumeAntecedents({
  valeurs: v,
  addictions,
}: ResumeAntecedentsProps) {
  const sansRien = v.has_antecedents === false;
  const familiaux = v.familial
    .map((f) =>
      f === 'OTHER' && v.autre_familial_detail
        ? v.autre_familial_detail
        : FAMILIAL_LABELS[f],
    )
    .join(', ');
  const types = v.type_addiction
    .map((t) =>
      t === 'AUTRES' && v.autre_addiction_detail
        ? v.autre_addiction_detail
        : t === 'TABAGISME' && v.tabagisme_detail
          ? `Tabac (${v.tabagisme_detail})`
          : TYPE_ADDICTION_LABELS[t],
    )
    .join(', ');
  const nul = 'Non · rien à signaler';
  const medico = reponseDonnee(v, 'has_antecedents_medico_chirurgicaux');
  const ophtalmo = reponseDonnee(v, 'has_pathologie_ophtalmologique');
  const addiction = reponseDonnee(v, 'addiction');

  const tuiles = [
    {
      titre: 'Médico-chirurgicaux',
      present: medico === true,
      texte: sansRien
        ? nul
        : reponse(
            medico,
            v.antecedents_medico_chirurgicaux.join(', ') ||
              'Oui, sans précision',
            nul,
          ),
    },
    {
      titre: 'Ophtalmologiques',
      present: ophtalmo === true,
      texte: sansRien
        ? nul
        : reponse(
            ophtalmo,
            v.pathologie_ophtalmologique.join(', ') || 'Oui, sans précision',
            nul,
          ),
    },
    {
      titre: 'Familiaux',
      present: familiaux !== '',
      texte: familiaux || 'Aucun noté',
    },
    {
      titre: 'Mode de vie',
      present: v.uses_screen === true || (addictions && addiction === true),
      texte: [
        `Écrans : ${reponse(
          v.uses_screen,
          v.screen_time_hours_per_day == null
            ? 'oui, sans précision'
            : `${v.screen_time_hours_per_day} h par jour`,
        ).toLowerCase()}`,
        ...(addictions
          ? [
              `addictions : ${
                addiction
                  ? types || 'oui, sans précision'
                  : reponse(addiction, '').toLowerCase()
              }`,
            ]
          : []),
      ].join(' · '),
    },
  ];

  return (
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {tuiles.map(({ titre, present, texte }) => (
        <div
          key={titre}
          className={cn(
            'rounded-xl border p-3.5',
            present
              ? 'border-transparent bg-info-subtle'
              : 'border-border bg-card',
          )}
        >
          <dt className="text-xs font-medium text-text-secondary">{titre}</dt>
          <dd className="mt-1 break-words text-sm font-semibold text-foreground">
            {texte}
          </dd>
        </div>
      ))}
    </dl>
  );
}
