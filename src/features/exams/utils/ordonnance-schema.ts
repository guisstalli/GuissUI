import * as z from 'zod';

export type TypeOrdonnance = 'MEDICAMENTEUSE' | 'OPTIQUE';
export type OrdonnanceMode = 'medicamenteuse' | 'optique';

export const MODE_TO_TYPE: Record<OrdonnanceMode, TypeOrdonnance> = {
  medicamenteuse: 'MEDICAMENTEUSE',
  optique: 'OPTIQUE',
};
export const MODE_LABELS: Record<OrdonnanceMode, string> = {
  medicamenteuse: 'Ordonnance médicamenteuse',
  optique: 'Ordonnance de correction optique',
};

// =============================================================================
// TYPE ET HELPERS — ŒIL CONCERNÉ
// =============================================================================

/**
 * Les trois valeurs valides depuis la migration backend.
 * OU et NA sont des valeurs mortes (ancien format) que le backend migre en base,
 * mais qui peuvent encore apparaître en cache ou en environnement non migré.
 */
export type OeilConcerne = 'OD' | 'OG' | 'ODG';

export const OEIL_LABELS: Record<OeilConcerne, string> = {
  OD: 'Œil droit',
  OG: 'Œil gauche',
  ODG: 'Les deux yeux',
};

/**
 * Normalise une valeur d'œil héritée vers les trois codes actuels.
 *
 * - OU  → ODG  (ancien code « les deux yeux »)
 * - NA  → ODG  (ancien code « non applicable » — repli le plus sûr :
 *               le clinicien devra corriger vers OD/OG si nécessaire
 *               plutôt que de voir un écran blanc ou une erreur de parse)
 * - Toute autre valeur inconnue → ODG
 */
export function normalizeOeil(raw: string | null | undefined): OeilConcerne {
  if (raw === 'OD' || raw === 'OG' || raw === 'ODG') return raw;
  // OU = "les deux yeux" — ancienne valeur, sem. identique à ODG
  if (raw === 'OU') return 'ODG';
  // NA ou toute valeur inattendue : repli lisible plutôt qu'écran blanc
  return 'ODG';
}

// =============================================================================
// SCHEMAS
// =============================================================================

export const FormeGalenique = z.enum([
  'COLLYRE',
  'POMMADE',
  'COMPRIMES',
  'INJECTION',
  'GEL',
  'SOLUTION',
  'AUTRE',
]);

export const MedicamentSchema = z
  .object({
    medicament_id: z.number().nullable().optional(),
    nom_prescrit: z.string().min(1, 'Nom requis'),
    forme_galenique: FormeGalenique.default('AUTRE'),
    dosage: z.string().optional().default(''),
    oeil: z.enum(['OD', 'OG', 'ODG']).default('ODG'),
    posologie: z.string().min(1, 'Posologie requise'),
    duree_jours: z.coerce.number().int().positive().nullable().optional(),
    quantite: z.string().optional().default(''),
    instructions: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (
      data.forme_galenique === 'COLLYRE' ||
      data.forme_galenique === 'POMMADE'
    ) {
      if (!data.oeil || data.oeil === 'ODG') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Œil concerné requis pour un collyre ou une pommade',
          path: ['oeil'],
        });
      }
    }
  });

export type LigneMedicament = z.infer<typeof MedicamentSchema>;

// L'axe clinique est exprimé en degrés entiers (0–180). La pré-réfraction
// objective peut renvoyer des floats (90.5°) qu'on arrondit à l'entrée pour
// ne pas bloquer la soumission alors que l'utilisateur ne prescrit pas de
// correction.
export const AxeSchema = z.preprocess(
  (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : v),
  z.coerce.number().int().min(0).max(180).nullable().optional(),
);

export const CorrectionOeilSchema = z.object({
  sphere: z.coerce.number().nullable().optional(),
  cylindre: z.coerce.number().nullable().optional(),
  axe: AxeSchema,
});

// Quand l'utilisateur ne prescrit pas de correction (type Médicamenteuse ou
// correction_prescrit=false), on ne valide pas le bloc CorrectionOeilSchema —
// les valeurs pré-remplies depuis la réfraction objective sont conservées
// dans l'état du form mais ignorées par Zod. Validation conditionnelle via
// superRefine (cf. ci-dessous).
//
// Forme simplifiée : OD/OG = réfraction avec correction prescrite (vision de
// loin), addition_od/og = vision de près, dp = distance pupillaire unique.
export const OrdonnanceFormSchema = z
  .object({
    type_ordonnance: z
      .enum(['MEDICAMENTEUSE', 'OPTIQUE'])
      .default('MEDICAMENTEUSE'),
    correction_prescrit: z.boolean().default(false),
    notes_generales: z.string().optional().default(''),
    prochain_rdv: z.string().optional().default(''),
    od: z.any().optional(),
    og: z.any().optional(),
    // Vision de près = addition
    addition_od: z.coerce.number().nullable().optional(),
    addition_og: z.coerce.number().nullable().optional(),
    // Distance pupillaire unique (en bas)
    dp: z.coerce.number().nullable().optional(),
    medicaments: z.array(MedicamentSchema).default([]),
  })
  .superRefine((data, ctx) => {
    // Skip correction-block validation entirely when not prescribing optics.
    if (!data.correction_prescrit) return;
    for (const side of ['od', 'og'] as const) {
      const parsed = CorrectionOeilSchema.safeParse(data[side]);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          ctx.addIssue({ ...issue, path: [side, ...issue.path] });
        }
      }
    }
  });

export type OrdonnanceFormValues = z.infer<typeof OrdonnanceFormSchema>;

// =============================================================================
// TYPES
// =============================================================================

export interface PrescriptionData {
  correction_optique?: {
    prescrit?: boolean;
    // Vision de loin = réfraction avec correction prescrite
    od?: {
      sphere?: number | null;
      cylindre?: number | null;
      axe?: number | null;
    };
    og?: {
      sphere?: number | null;
      cylindre?: number | null;
      axe?: number | null;
    };
    // Vision de près = addition
    addition_od?: number | null;
    addition_og?: number | null;
    // Distance pupillaire unique
    dp?: number | null;
  } | null;
  medicaments?: Array<{
    medicament_id?: number | null;
    nom_prescrit?: string;
    nom?: string; // ancien format — toléré
    forme_galenique?: string;
    dosage?: string;
    /**
     * Valeur d'œil actuellement stockée. Peut porter une valeur héritée
     * (OU / NA) si l'enregistrement vient d'un cache ou d'un environnement
     * non encore migré. Utiliser `normalizeOeil(oeil ?? oeil_concerne)`
     * avant tout affichage ou soumission.
     */
    oeil?: OeilConcerne | 'OU' | 'NA';
    /** Ancien nom de champ — toléré pour rétro-compat avec les données en cache. */
    oeil_concerne?: OeilConcerne | 'OU' | 'NA';
    posologie?: string;
    duree_jours?: number | null;
    duree?: string; // ancien format — toléré
    quantite?: string;
    instructions?: string;
  }>;
  /** « Instructions générales » sur le PDF médicamenteux / « Options » sur l'optique. */
  notes_generales?: string;
  /** Texte libre — affiché en bas du PDF médicamenteux. */
  prochain_rdv?: string;
}

/**
 * Props discriminés sur ``mode`` : le bouton qui ouvre le dialog choisit
 * explicitement la nature de l'ordonnance (médicamenteuse OU optique).
 * Le sélecteur de type historique est retiré au profit d'un titre verrouillé.
 */
export interface OrdonnanceFormDialogProps {
  examId: number;
  examType: 'adult' | 'child';
  mode: OrdonnanceMode;
  open: boolean;
  onClose: () => void;
  initialData?: PrescriptionData | null;
}

// =============================================================================
// HELPERS
// =============================================================================

export function buildPrescriptionData(
  values: OrdonnanceFormValues,
  mode: OrdonnanceMode,
): PrescriptionData {
  if (mode === 'optique') {
    // Une ordonnance optique ne porte JAMAIS de médicaments — on omet la clé
    // pour ne pas polluer le JSON ``prescription_data``.
    return {
      correction_optique: values.correction_prescrit
        ? {
            prescrit: true,
            // Vision de loin = réfraction avec correction prescrite
            od: {
              sphere: values.od?.sphere ?? null,
              cylindre: values.od?.cylindre ?? null,
              axe: values.od?.axe ?? null,
            },
            og: {
              sphere: values.og?.sphere ?? null,
              cylindre: values.og?.cylindre ?? null,
              axe: values.og?.axe ?? null,
            },
            // Vision de près = addition
            addition_od: values.addition_od ?? null,
            addition_og: values.addition_og ?? null,
            // Distance pupillaire unique
            dp: values.dp ?? null,
          }
        : { prescrit: false },
      // ``notes_generales`` est utilisée comme « Options » sur le PDF optique.
      notes_generales: values.notes_generales ?? '',
    };
  }
  // Mode médicamenteuse — pas de correction_optique du tout.
  return {
    medicaments: values.medicaments,
    notes_generales: values.notes_generales ?? '',
    prochain_rdv: values.prochain_rdv ?? '',
  };
}

/**
 * Construit la liste de médicaments à partir de initialData en normalisant
 * les valeurs d'œil héritées (OU / NA → ODG).
 */
export function normalizeMedicaments(
  medicaments: PrescriptionData['medicaments'],
): LigneMedicament[] {
  if (!medicaments) return [];
  return medicaments.map((m) => ({
    medicament_id: m.medicament_id ?? null,
    nom_prescrit: m.nom_prescrit ?? m.nom ?? '',
    forme_galenique:
      (m.forme_galenique as LigneMedicament['forme_galenique']) ?? 'AUTRE',
    dosage: m.dosage ?? '',
    oeil: normalizeOeil(m.oeil ?? m.oeil_concerne),
    posologie: m.posologie ?? '',
    duree_jours: m.duree_jours ?? null,
    quantite: m.quantite ?? '',
    instructions: m.instructions ?? '',
  }));
}
