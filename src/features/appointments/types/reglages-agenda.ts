import { z } from 'zod';

import { JOURS_OUVRABLES } from '../utils/semaine';

/** Mêmes bornes que `RendezVousConfigInputSerializer`. */
const entier = (min: number, max?: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, 'Écrivez un nombre entier.')
    .transform(Number)
    .refine(
      (n) => n >= min && (max === undefined || n <= max),
      max === undefined ? `Au moins ${min}.` : `Entre ${min} et ${max}.`,
    );

const heure = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Écrivez une heure, par exemple 09:00.');

const jours = Object.fromEntries(
  JOURS_OUVRABLES.map((jour) => [jour, z.boolean()]),
) as Record<(typeof JOURS_OUVRABLES)[number], z.ZodBoolean>;

export const CANAUX_RAPPEL = [
  { valeur: 'in_app', libelle: "Dans l'application" },
  { valeur: 'email', libelle: 'Courriel' },
  { valeur: 'both', libelle: 'Application et courriel' },
  { valeur: 'whatsapp', libelle: 'WhatsApp' },
  { valeur: 'all', libelle: 'Tous (application, courriel, WhatsApp)' },
] as const;

export type Rappels = {
  rappel_j1_actif: boolean;
  rappel_j1_heure: string;
  rappel_h2_actif: boolean;
  canal: (typeof CANAUX_RAPPEL)[number]['valeur'];
};

export const ReglagesAgendaSchema = z
  .object({
    config: z
      .object({
        slot_duration: entier(5, 120),
        heure_debut: heure,
        heure_fin: heure,
        capacite_par_slot: entier(1),
        buffer_inter_slots: entier(0, 60),
        buffer_avance_heures: entier(0),
        reschedule_limit: entier(0),
        reschedule_token_ttl_minutes: entier(1, 1440),
        max_rdv_par_jour: entier(0),
        ...jours,
      })
      .refine((c) => c.heure_fin > c.heure_debut, {
        path: ['heure_fin'],
        message: "La fermeture doit être après l'ouverture.",
      })
      .refine((c) => JOURS_OUVRABLES.some((jour) => c[jour]), {
        path: ['lundi'],
        message: "Gardez au moins un jour d'ouverture.",
      }),
    rappels: z.object({
      rappel_j1_actif: z.boolean(),
      rappel_j1_heure: z.string(),
      rappel_h2_actif: z.boolean(),
      canal: z.enum(
        CANAUX_RAPPEL.map(({ valeur }) => valeur) as [
          Rappels['canal'],
          ...Rappels['canal'][],
        ],
      ),
    }),
  })
  .refine(
    ({ rappels }) =>
      !rappels.rappel_j1_actif ||
      heure.safeParse(rappels.rappel_j1_heure).success,
    {
      path: ['rappels', 'rappel_j1_heure'],
      message: 'Écrivez une heure, par exemple 09:00.',
    },
  );

export type SaisieReglagesAgenda = z.input<typeof ReglagesAgendaSchema>;
export type ReglagesAgendaValides = z.output<typeof ReglagesAgendaSchema>;
