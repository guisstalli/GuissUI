import { z } from 'zod';

import { DICTEE_CHAMPS } from '@/lib/dictee/champs';

import {
  bornesCourantes,
  messageBornesRetinoscopie,
  messageBornesSphere,
} from '../utils/retinoscopie-bornes';

/** Marque de relecture d'une dictée (D19), commune aux corps d'enregistrement d'examen. */
const DicteeRelecturePayloadShape = {
  dictee_non_relue: z.array(z.enum(DICTEE_CHAMPS)).optional(),
  dictee_relue: z.array(z.enum(DICTEE_CHAMPS)).optional(),
};

// =============================================================================
// COMMON ENUMS - TECHNICAL
// =============================================================================

/** TTT Hypotonisant values - Aligné avec HypotonisantValue Python */
export const TTT_HYPOTONISANT_VALUES = [
  'BBLOQUANTS',
  'IAC',
  'PROSTAGLANDINES',
  'PILOCARPINE',
  'CHIRURGIE',
  'LASER',
  'AUTRES',
] as const;

export const TttHypotonisantEnum = z.enum(TTT_HYPOTONISANT_VALUES);

// =============================================================================
// VISION BINOCULAIRE ENUMS (CHILD ONLY)
// =============================================================================

/** Hirschberg types - Aligné avec HirschbergType Python (minuscules) */
export const HIRSCHBERG_TYPES = [
  'orthotropie',
  'exotropie',
  'esotropie',
] as const;

export const HirschbergTypeEnum = z.enum(HIRSCHBERG_TYPES);

/** Hirschberg detail - Aligné avec HirschbergDetail Python */
export const HIRSCHBERG_DETAIL_VALUES = [
  'bord_pupillaire',
  'iris',
  'limbe',
] as const;

export const HirschbergDetailEnum = z.enum(HIRSCHBERG_DETAIL_VALUES);

/**
 * Stéréoscopie Lang II — aligné avec StereoLangIIChoices Python. Saisie du
 * résultat et non plus de la figure (C27b, Pre 12/10) : éléphant ou auto =
 * réussi, étoile seule = échoué ; « non fait » distingue le test non réalisé
 * d'un champ oublié (vide).
 */
export const STEREOSCOPY_LANG_VALUES = [
  'reussi',
  'echoue',
  'non_fait',
] as const;

export const StereoscopyLangEnum = z.enum(STEREOSCOPY_LANG_VALUES);

/** Pupillary Reflex - Aligné avec PupillaryReflexChoices Python */
export const REFLEX_VALUES = ['rouge', 'leucocorie', 'anormal'] as const;
export const ReflexEnum = z.enum(REFLEX_VALUES);

/** Laterality - Aligné avec LateralityChoices Python (minuscules) */
export const LATERALITY_VALUES = ['od', 'og', 'odg'] as const;
export const LateralityEnum = z.enum(LATERALITY_VALUES);

/** Cover Test types - Aligné avec CoverTypeChoices Python */
export const COVER_TEST_TYPES = ['orthotropie', 'tropie', 'phorie'] as const;

export const CoverTestTypeEnum = z.enum(COVER_TEST_TYPES);

/** Cover Test directions - Aligné avec DirectionChoices Python */
export const COVER_TEST_DIRECTIONS = ['exo', 'eso', 'normale'] as const;
export const CoverTestDirectionEnum = z.enum(COVER_TEST_DIRECTIONS);

/** Clinical check values (child) - minuscules pour API */
export const CLINICAL_CHECK_VALUES = ['normal', 'anormal'] as const;
export const ClinicalCheckEnum = z.enum(CLINICAL_CHECK_VALUES);

// =============================================================================
// CLINICAL ENUMS
// =============================================================================

/** Eye symptoms - Aligné avec Symptomes Python */
export const EYE_SYMPTOMS = [
  'AUCUN',
  'BAV',
  'ROUGEUR',
  'DOULEUR',
  'DIPLOPIE',
  'STRABISME',
  'NYSTAGMUS',
  'PTOSIS',
  'PURIT_OCULAIRE',
  'LARMOIEMENT',
  'SECRETIONS',
  'AUTRES',
] as const;

export const EyeSymptomEnum = z.enum(EYE_SYMPTOMS);

/** Eye options - Aligné avec LateralityChoices (minuscules) */
export const EYE_OPTIONS = ['od', 'og', 'odg'] as const;
export const EyeEnum = z.enum(EYE_OPTIONS);

/** Diplopie types */
export const DIPLOPIE_TYPES = ['monoculaire', 'binoculaire'] as const;
export const DiplopieTypeEnum = z.enum(DIPLOPIE_TYPES);

/** Antécédents familiaux - Aligné avec FamilialChoices Python */
export const FAMILIAL_VALUES = [
  'CECITE',
  'GPAO',
  'AMETROPIE',
  'MYOPIE',
  'CATARACTE',
  'DIABETE',
  'HTA',
  'ASTHME',
  'DREPANOCYTOSE',
  'OTHER',
] as const;
export const FamilialEnum = z.enum(FAMILIAL_VALUES);

/** Strabisme types */
export const STRABISME_TYPES = ['convergent', 'divergent'] as const;
export const StrabismeTypeEnum = z.enum(STRABISME_TYPES);

/** PBO values (Périmétrie) - Aligné avec PerimetrieBinoculaire Python */
export const PBO_VALUES = [
  'NORMAL',
  'SCOTOME_CENTRAL',
  'SCOTOME_PERIPHERIQUE',
  'AMPUTATION',
] as const;

export const PboEnum = z.enum(PBO_VALUES);

/** Ptosis types */
export const PTOSIS_TYPES = ['leger', 'modere', 'severe'] as const;
export const PTOSIS_TYPE_LABELS: Record<(typeof PTOSIS_TYPES)[number], string> =
  {
    leger: 'Léger',
    modere: 'Modéré',
    severe: 'Sévère',
  };
export const PtosisTypeEnum = z.enum(PTOSIS_TYPES);

/** Segment status - Aligné avec SegmentChoices Python */
export const SEGMENT_STATUS = [
  'NORMAL',
  'PRESENCE_LESION',
  'REMANIEMENT_TOTAL',
] as const;
export const SegmentEnum = z.enum(SEGMENT_STATUS);

/** Cornée values - Aligné avec Cornee Python */
export const CORNEE_VALUES = [
  'NORMAL',
  'OPACITE_AXE',
  'OPACITE_PERIPHERIE',
  'OPACITE_TOTALE',
  'AUTRE',
] as const;
export const CorneeEnum = z.enum(CORNEE_VALUES);

/** Profondeur values - Aligné avec ChambreAnterieureProfondeur Python */
export const PROFONDEUR_VALUES = [
  'NORMALE',
  'REDUITE',
  'AUGMENTEE',
  'ASYMETRIQUE',
] as const;
export const ProfondeurEnum = z.enum(PROFONDEUR_VALUES);

/** Transparence values - Aligné avec ChambreAnterieureTransparence Python */
export const TRANSPARENCE_VALUES = ['NORMAL', 'ANORMALE'] as const;
export const TransparenceEnum = z.enum(TRANSPARENCE_VALUES);

/** Type anomalie values - Aligné avec TypeAnomalie Python */
export const TYPE_ANOMALIE_VALUES = [
  'PIGMENTS',
  'HYPHEMA',
  'HYPOPION',
  'AUTRE',
] as const;
export const TypeAnomalieValueEnum = z.enum(TYPE_ANOMALIE_VALUES);

/** Quantité anomalie values - Aligné avec QuantiteAnomalie Python */
export const QUANTITE_ANOMALIE_VALUES = [
  'MINIME',
  'ATTEIGNANT_AIR_PUPILLAIRE',
  'RECOUVRANT_PUPILLE',
] as const;
export const QuantiteAnomalieEnum = z.enum(QUANTITE_ANOMALIE_VALUES);

/** Pupille values - Aligné avec Pupille Python */
export const PUPILLE_VALUES = ['NORMAL', 'MYOSIS', 'MYDRIASE'] as const;
export const PupilleEnum = z.enum(PUPILLE_VALUES);

/** Axe visuel values - Aligné avec AxeVisuel Python */
export const AXE_VISUEL_VALUES = ['DEGAGE', 'OBSTRUE', 'LEUCOCORIE'] as const;
export const AxeVisuelEnum = z.enum(AXE_VISUEL_VALUES);

/** RPM values - Aligné avec RPM Python */
export const RPM_VALUES = ['NORMAL', 'LENT', 'ABOLI'] as const;
export const RpmEnum = z.enum(RPM_VALUES);

/** Iris values - Aligné avec Iris Python */
export const IRIS_VALUES = [
  'NORMAL',
  'IRIDODONESIS',
  'RUBEOSE',
  'SYNECHIES',
  'AUTRES',
] as const;
export const IrisEnum = z.enum(IRIS_VALUES);

/** Cristallin values - Aligné avec Cristallin Python */
export const CRISTALLIN_VALUES = [
  'NORMAL',
  'OPAQUE',
  'COLOBOME',
  'APHAKIE',
  'PSEUDOPHAKIE',
] as const;
export const CristallinEnum = z.enum(CRISTALLIN_VALUES);

/** Position cristallin values - Aligné avec PositionCristallin Python */
export const POSITION_CRISTALLIN_VALUES = [
  'NORMALE',
  'ECTOPIE',
  'LUXATION_SUBLUXATION_ANTERIEURE',
  'LUXATION_SUBLUXATION_POSTERIEURE',
] as const;
export const PositionCristallinEnum = z.enum(POSITION_CRISTALLIN_VALUES);

/** Vitré values - Aligné avec Vitre Python */
export const VITRE_VALUES = [
  'NORMAL',
  'CORPS_FLOTTANTS',
  'HEMORRAGIE',
  'HYALITE',
  'PVR',
  'AUTRES',
] as const;
export const VitreEnum = z.enum(VITRE_VALUES);

/** Papille values - Aligné avec Papille Python */
export const PAPILLE_VALUES = [
  'NORMALE',
  'EXCAVATION_ELARGIE',
  'ATROPHIE',
  'OEDEME',
  'DYSMORPHIE',
  'AUTRES',
] as const;
export const PapilleEnum = z.enum(PAPILLE_VALUES);

/** Papille dite normale avec un C/D élevé : ce que le médecin en pense. */
export const PAPILLE_EXPLICATIONS = [
  'physiologique',
  'isnt_normal',
  'isnt_anormal',
] as const;
export const PapilleExplicationEnum = z.enum(PAPILLE_EXPLICATIONS);

/** C/D à partir duquel l'API exige l'explication (glaucome suspect). */
export const SEUIL_CD_EXPLICATION = 0.4;

export const explicationPapilleRequise = (
  papille: string | null | undefined,
  cd: number | null | undefined,
): boolean =>
  papille === 'NORMALE' &&
  typeof cd === 'number' &&
  cd >= SEUIL_CD_EXPLICATION - 1e-9;

/** Macula values - Aligné avec Macula Python */
export const MACULA_VALUES = ['NORMAL', 'CICATRICE', 'OEDEME', 'DMLA'] as const;
export const MaculaEnum = z.enum(MACULA_VALUES);

/** Rétinien périphérique values - Aligné avec ChampRetinienPeripherique Python */
export const RETINIEN_VALUES = [
  'NORMAL',
  'CICATRICE',
  'OEDEME',
  'HEMORRAGIE',
  'EXUDATS',
  'DEHISCENCE',
  'AUTRE',
] as const;
export const RetinePeripheriqueEnum = z.enum(RETINIEN_VALUES);

/** Vaisseaux values - Aligné avec Vaisseaux Python */
export const VAISSEAUX_VALUES = [
  'NORMAUX',
  'ARTERIOSCLEROSE',
  'OVR',
  'OAR',
  'NEOVAISSEUX',
] as const;
export const VaissauxEnum = z.enum(VAISSEAUX_VALUES);

/** Vision aptitude (conclusion) - minuscules */
export const VISION_APTITUDE = [
  'compatible',
  'incompatible',
  'a_risque',
] as const;
export const VisionAptitudeEnum = z.enum(VISION_APTITUDE);

/** Sections d'examen (pour mise à jour partielle) */
export const SectionEnum = z.enum([
  'visual_acuity',
  'refraction',
  'ocular_tension',
  'pachymetry',
  'vision_binoculaire',
  'plaintes',
  'biomicro_ant_od',
  'biomicro_ant_og',
  'biomicro_post_od',
  'biomicro_post_og',
  'perimetry',
  'conclusion',
]);

// =============================================================================
// TECHNICAL DATA SCHEMAS
// =============================================================================

/** Stades de basse vision : ce que « 0 » veut dire (même liste sans et avec lunettes). */
export const STADES_BASSE_VISION = [
  'cld',
  'vblm',
  'pl_plus',
  'pl_moins',
] as const;
export const StadeBasseVisionEnum = z.enum(STADES_BASSE_VISION);

export const STADE_BASSE_VISION_LABELS: Record<
  (typeof STADES_BASSE_VISION)[number],
  string
> = {
  cld: 'Compte les doigts',
  vblm: 'Voit bouger la main',
  pl_plus: 'Perçoit la lumière',
  pl_moins: 'Ne perçoit pas la lumière',
};

/** L'API refuse « porte des lunettes » sans aucune acuité avec lunettes. */
export const MESSAGE_LUNETTES_SANS_ACUITE =
  'Avec ses lunettes : saisissez au moins une acuité, ou répondez Non.';

/** Parinaud (P1,5 à P14), saisi par œil comme l'acuité. */
const parinaudSchema = z.coerce.number().min(1.5).max(14).optional().nullable();

/** Acuité Visuelle - Values between 0.000 and 10.000 - All fields optional */
export const VisualAcuitySchema = z
  .object({
    id: z.number().optional(),
    /** Ancien champ unique : lu pour les dossiers anciens, jamais réécrit (il suit parinaud_odg côté API). */
    parinaud: z.coerce.number().optional().nullable(),
    parinaud_od: parinaudSchema,
    parinaud_og: parinaudSchema,
    parinaud_odg: parinaudSchema,
    correction: z.boolean().optional().nullable(),
    /** Porte ses lunettes actuelles : oui / non / non renseigné (null), sans défaut. */
    porte_lunettes: z.boolean().optional().nullable(),
    avsc_od: z.coerce.number().min(0).max(10).optional().nullable(),
    avsc_og: z.coerce.number().min(0).max(10).optional().nullable(),
    avsc_odg: z.coerce.number().min(0).max(10).optional().nullable(),
    avsc_od_stade: StadeBasseVisionEnum.optional().nullable(),
    avsc_og_stade: StadeBasseVisionEnum.optional().nullable(),
    avac_od: z.coerce.number().min(0).max(10).optional().nullable(),
    avac_og: z.coerce.number().min(0).max(10).optional().nullable(),
    avac_odg: z.coerce.number().min(0).max(10).optional().nullable(),
    avac_od_stade: StadeBasseVisionEnum.optional().nullable(),
    avac_og_stade: StadeBasseVisionEnum.optional().nullable(),
    avac_od_prescrite: z.coerce.number().min(0).max(10).optional().nullable(),
    avac_og_prescrite: z.coerce.number().min(0).max(10).optional().nullable(),
    avac_odg_prescrite: z.coerce.number().min(0).max(10).optional().nullable(),
    created: z.string().datetime().optional(),
    modified: z.string().datetime().optional(),
  })
  .superRefine((data, ctx) => {
    // Une acuité de 0 n'est pas une mesure : elle exige son stade de basse vision.
    for (const prefixe of ['avsc', 'avac'] as const) {
      for (const oeil of ['od', 'og'] as const) {
        if (
          data[`${prefixe}_${oeil}`] === 0 &&
          !data[`${prefixe}_${oeil}_stade`]
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Une acuité de 0 exige le stade',
            path: [`${prefixe}_${oeil}_stade`],
          });
        }
      }
    }
    if (
      data.porte_lunettes === true &&
      (['avac_od', 'avac_og', 'avac_odg'] as const).every(
        (champ) => data[champ] === null || data[champ] === undefined,
      )
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: MESSAGE_LUNETTES_SANS_ACUITE,
        path: ['avac_od'],
      });
    }
    if (data.correction) {
      const requiredFields = [
        'avac_od_prescrite',
        'avac_og_prescrite',
        'avac_odg_prescrite',
      ] as const;

      requiredFields.forEach((field) => {
        if (data[field] === null || data[field] === undefined) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'À compléter : une correction est prescrite.',
            path: [field],
          });
        }
      });
    }
  });

/**
 * Focale de rétinoscopie (sphère = focale horizontale, cylindre = focale
 * verticale) : bornes lues À LA VALIDATION dans `bornesCourantes()`, mises à
 * jour depuis `GET /depistage/bornes-saisie/` (PRE-3, réglables côté serveur).
 */
const focaleRetinoscopie = () =>
  z.coerce
    .number()
    .superRefine((valeur, ctx) => {
      const b = bornesCourantes().retinoscopie_focale;
      if (valeur < b.min || valeur > b.max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: messageBornesRetinoscopie(b),
        });
      }
    })
    .optional()
    .nullable();

/** Sphère de la réfraction subjective / de la correction prescrite (bornes de l'API). */
const spherePrescrite = () =>
  z.coerce
    .number()
    .superRefine((valeur, ctx) => {
      const b = bornesCourantes().sphere_prescrite;
      if (valeur < b.min || valeur > b.max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: messageBornesSphere(b),
        });
      }
    })
    .optional()
    .nullable();

const MESSAGE_CYLINDRE = 'Le cylindre doit être entre −10 et +10 D.';
const MESSAGE_AXE = "L'axe doit être entre 0 et 180°.";
const MESSAGE_ADDITION = "L'addition doit être entre 0 et 5 D.";
const MESSAGE_DP = 'La distance pupillaire doit être entre 40 et 80 mm.';

const estVide = (valeur: unknown): boolean =>
  valeur === null || valeur === undefined;

/** Réfraction - Sphere (-30 to +30), Cylinder (-10 to +10), Axis (0-180) */
export const RefractionSchema = z
  .object({
    id: z.number().optional(),
    /** Nouvelle correction prescrite : oui / non / pas encore répondu (null). */
    correction: z.boolean().optional().nullable(),
    // Per eye OD
    od_sphere: spherePrescrite(),
    od_cylinder: z.coerce
      .number()
      .min(-10, MESSAGE_CYLINDRE)
      .max(10, MESSAGE_CYLINDRE)
      .optional()
      .nullable(),
    od_axis: z.coerce
      .number()
      .min(0, MESSAGE_AXE)
      .max(180, MESSAGE_AXE)
      .optional()
      .nullable(),
    od_visual_acuity: z.coerce.number().min(0).max(10).optional().nullable(),
    // Per eye OG
    og_sphere: spherePrescrite(),
    og_cylinder: z.coerce
      .number()
      .min(-10, MESSAGE_CYLINDRE)
      .max(10, MESSAGE_CYLINDRE)
      .optional()
      .nullable(),
    og_axis: z.coerce
      .number()
      .min(0, MESSAGE_AXE)
      .max(180, MESSAGE_AXE)
      .optional()
      .nullable(),
    og_visual_acuity: z.coerce.number().min(0).max(10).optional().nullable(),
    // Binoculaire
    odg_visual_acuity: z.coerce.number().min(0).max(10).optional().nullable(),
    // Champs avec correction
    od_sphere_avec_correction: spherePrescrite(),
    od_cylinder_avec_correction: z.coerce
      .number()
      .min(-10, MESSAGE_CYLINDRE)
      .max(10, MESSAGE_CYLINDRE)
      .optional()
      .nullable(),
    od_axis_avec_correction: z.coerce
      .number()
      .min(0, MESSAGE_AXE)
      .max(180, MESSAGE_AXE)
      .optional()
      .nullable(),
    og_sphere_avec_correction: spherePrescrite(),
    og_cylinder_avec_correction: z.coerce
      .number()
      .min(-10, MESSAGE_CYLINDRE)
      .max(10, MESSAGE_CYLINDRE)
      .optional()
      .nullable(),
    og_axis_avec_correction: z.coerce
      .number()
      .min(0, MESSAGE_AXE)
      .max(180, MESSAGE_AXE)
      .optional()
      .nullable(),
    od_visual_acuity_avec_correction: z.coerce
      .number()
      .min(0)
      .max(10)
      .optional()
      .nullable(),
    og_visual_acuity_avec_correction: z.coerce
      .number()
      .min(0)
      .max(10)
      .optional()
      .nullable(),
    odg_visual_acuity_avec_correction: z.coerce
      .number()
      .min(0)
      .max(10)
      .optional()
      .nullable(),
    // Rétinoscopie sans cycloplégie : une mesure par examen, comme l'API
    retino_focale_h: focaleRetinoscopie(), // Focale Horizontale
    retino_focale_v: focaleRetinoscopie(), // Focale Verticale
    retino_axe: z.coerce
      .number()
      .min(0, MESSAGE_AXE)
      .max(180, MESSAGE_AXE)
      .optional()
      .nullable(), // Axe Horizontal
    // Rétinoscopie avec cycloplégie
    cyclo_focale_h: focaleRetinoscopie(), // Focale Horizontale
    cyclo_focale_v: focaleRetinoscopie(), // Focale Verticale
    cyclo_axe: z.coerce
      .number()
      .min(0, MESSAGE_AXE)
      .max(180, MESSAGE_AXE)
      .optional()
      .nullable(), // Axe Horizontal
    // Addition (vision de près)
    addition_od: z.coerce
      .number()
      .min(0, MESSAGE_ADDITION)
      .max(5, MESSAGE_ADDITION)
      .optional()
      .nullable(),
    addition_og: z.coerce
      .number()
      .min(0, MESSAGE_ADDITION)
      .max(5, MESSAGE_ADDITION)
      .optional()
      .nullable(),
    // Pupillary Distance
    dp: z.coerce
      .number()
      .min(40, MESSAGE_DP)
      .max(80, MESSAGE_DP)
      .optional()
      .nullable(),
    /** Réfraction sous cycloplégie : oui / non / non renseigné (null), sans défaut, non bloquant. */
    cycloplegie: z.boolean().optional().nullable(),
    created: z.string().datetime().optional(),
    modified: z.string().datetime().optional(),
  })
  .superRefine((data, ctx) => {
    // Mêmes règles que l'API : sphère et cylindre vont ensemble, l'axe suit un
    // cylindre non nul.
    for (const oeil of ['od', 'og'] as const) {
      const sphere = data[`${oeil}_sphere`];
      const cylindre = data[`${oeil}_cylinder`];
      if (estVide(sphere) !== estVide(cylindre)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Sphère et cylindre vont ensemble : saisissez les deux (0 si l'un est nul).",
          path: [estVide(cylindre) ? `${oeil}_cylinder` : `${oeil}_sphere`],
        });
      } else if (cylindre && estVide(data[`${oeil}_axis`])) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "L'axe est obligatoire quand le cylindre n'est pas nul.",
          path: [`${oeil}_axis`],
        });
      }
    }
    if (data.correction) {
      const requiredFields = [
        'od_sphere_avec_correction',
        'od_cylinder_avec_correction',
        'od_axis_avec_correction',
        'og_sphere_avec_correction',
        'og_cylinder_avec_correction',
        'og_axis_avec_correction',
        'od_visual_acuity_avec_correction',
        'og_visual_acuity_avec_correction',
        'odg_visual_acuity_avec_correction',
      ] as const;

      requiredFields.forEach((field) => {
        if (data[field] === null || data[field] === undefined) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'À compléter : une correction est prescrite.',
            path: [field],
          });
        }
      });
    }
  });

const MESSAGE_ZERO_TENSION =
  "Un zéro n'est pas une tension : laissez vide si la mesure n'a pas été faite.";
const MESSAGE_TENSION = 'La tension doit être entre 5 et 60 mmHg.';
const MESSAGE_EPAISSEUR =
  "C'est une épaisseur en µm : elle va dans la pachymétrie.";
const MESSAGE_PACHYMETRIE = 'La pachymétrie doit être entre 400 et 700 µm.';

/** Une tension en mmHg : 5 à 60, comme l'API. Vide si elle n'a pas été mesurée. */
const tensionSchema = (entiere = false) =>
  z.coerce
    .number()
    .superRefine((valeur, ctx) => {
      const message =
        valeur === 0
          ? MESSAGE_ZERO_TENSION
          : valeur >= 100
            ? MESSAGE_EPAISSEUR
            : valeur < 5 || valeur > 60
              ? MESSAGE_TENSION
              : entiere && !Number.isInteger(valeur)
                ? 'Saisissez un nombre entier.'
                : null;
      if (message) ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    })
    .optional()
    .nullable();

const pachymetrieSchema = () =>
  z.coerce
    .number()
    .min(400, MESSAGE_PACHYMETRIE)
    .max(700, MESSAGE_PACHYMETRIE)
    .optional()
    .nullable();

/** Tension oculaire (mmHg) */
export const OcularTensionSchema = z.object({
  id: z.number().optional(),
  od: tensionSchema(),
  og: tensionSchema(),
  ttt_hypotonisant: z.boolean().default(false).optional(),
  ttt_hypotonisant_value: z.array(TttHypotonisantEnum).optional().nullable(),
  created: z.string().datetime().optional(),
  modified: z.string().datetime().optional(),
});

/** Pachymétrie : épaisseur cornéenne centrale (µm) et tension (mmHg) du même appareil. */
export const PachymetrySchema = z.object({
  id: z.number().optional(),
  od: pachymetrieSchema(),
  og: pachymetrieSchema(),
  // Une TENSION en mmHg, entière côté API, malgré le nom de la colonne :
  // jamais une épaisseur.
  cto_od: tensionSchema(true),
  cto_og: tensionSchema(true),
  created: z.string().datetime().optional(),
  modified: z.string().datetime().optional(),
});

/** Vision Binoculaire (Child only) - avec validations conditionnelles */
export const VisionBinoculaireSchema = z
  .object({
    id: z.number().optional(),
    // Hirschberg
    hirschberg_type: HirschbergTypeEnum.optional().nullable(),
    hirschberg_detail: HirschbergDetailEnum.optional().nullable(),
    // Stereoscopy (Lang II)
    stereoscopy_lang: StereoscopyLangEnum.optional().nullable(),
    // Pupillary Reflex
    pupillary_reflex: ReflexEnum.optional().nullable(),
    pupillary_reflex_laterality: LateralityEnum.optional().nullable(),
    // Précision d'un reflet anormal : exigée par le serveur, absente du
    // formulaire jusqu'au 17/09/2026 (tout reflet anormal échouait).
    pupillary_reflex_detail: z.string().max(255).optional().nullable(),
    // Cover Test VL (Vision Loin)
    cover_test_vl_type: CoverTestTypeEnum.optional().nullable(),
    cover_test_vl_direction: CoverTestDirectionEnum.optional().nullable(),
    // Cover Test VP (Vision Près)
    cover_test_vp_type: CoverTestTypeEnum.optional().nullable(),
    cover_test_vp_direction: CoverTestDirectionEnum.optional().nullable(),
    created: z.string().datetime().optional(),
    modified: z.string().datetime().optional(),
  })
  .refine(
    (data) => {
      // hirschberg_detail requis si hirschberg_type !== 'orthotropie'
      if (data.hirschberg_type && data.hirschberg_type !== 'orthotropie') {
        return !!data.hirschberg_detail;
      }
      return true;
    },
    {
      message: "Détail requis si le type n'est pas Orthotropie",
      path: ['hirschberg_detail'],
    },
  )
  .refine(
    (data) => {
      // pupillary_reflex_laterality requis si pupillary_reflex !== 'rouge' (valeur normale)
      if (data.pupillary_reflex && data.pupillary_reflex !== 'rouge') {
        return !!data.pupillary_reflex_laterality;
      }
      return true;
    },
    {
      message: 'Latéralité requise si réflexe anormal',
      path: ['pupillary_reflex_laterality'],
    },
  )
  .refine(
    (data) => {
      if (data.pupillary_reflex && data.pupillary_reflex !== 'rouge') {
        return !!data.pupillary_reflex_detail?.trim();
      }
      return true;
    },
    {
      message: "Précisez l'anomalie du reflet pupillaire",
      path: ['pupillary_reflex_detail'],
    },
  )
  .refine(
    (data) => {
      // cover_test_vl_direction requis si cover_test_vl_type !== 'orthotropie'
      if (
        data.cover_test_vl_type &&
        data.cover_test_vl_type !== 'orthotropie'
      ) {
        return !!data.cover_test_vl_direction;
      }
      return true;
    },
    {
      message: 'Direction requise si pas Orthotropie',
      path: ['cover_test_vl_direction'],
    },
  )
  .refine(
    (data) => {
      // cover_test_vp_direction requis si cover_test_vp_type !== 'orthotropie'
      if (
        data.cover_test_vp_type &&
        data.cover_test_vp_type !== 'orthotropie'
      ) {
        return !!data.cover_test_vp_direction;
      }
      return true;
    },
    {
      message: 'Direction requise si pas Orthotropie',
      path: ['cover_test_vp_direction'],
    },
  );

/** Clinical Check Child Schema - avec validations conditionnelles */
export const ClinicalCheckChildSchema = z
  .object({
    reflet_pupillaire: ClinicalCheckEnum.optional().nullable(),
    reflet_pupillaire_detail: z.string().max(255).optional().nullable(),
    fond_oeil: ClinicalCheckEnum.optional().nullable(),
    fo_detail: z.string().max(255).optional().nullable(),
  })
  .refine(
    (data) => {
      // reflet_pupillaire_detail requis si reflet_pupillaire === 'anormal'
      if (data.reflet_pupillaire === 'anormal') {
        return (
          data.reflet_pupillaire_detail &&
          data.reflet_pupillaire_detail.trim().length > 0
        );
      }
      return true;
    },
    {
      message: 'Détail requis si le reflet pupillaire est anormal',
      path: ['reflet_pupillaire_detail'],
    },
  )
  .refine(
    (data) => {
      // fo_detail requis si fond_oeil === 'anormal'
      if (data.fond_oeil === 'anormal') {
        return data.fo_detail && data.fo_detail.trim().length > 0;
      }
      return true;
    },
    {
      message: "Détail requis si le fond d'œil est anormal",
      path: ['fo_detail'],
    },
  );

/** Technical Exam complet */
export const TechnicalExamSchema = z.object({
  visualAcuity: VisualAcuitySchema,
  refraction: RefractionSchema,
  ocularTension: OcularTensionSchema,
  pachymetry: PachymetrySchema.optional(),
});

// =============================================================================
// CLINICAL DATA SCHEMAS
// =============================================================================

/** Plaintes - avec validations conditionnelles */
export const PlaintesSchema = z
  .object({
    id: z.number().optional(),
    /** Rien de coché = pas demandé. « Aucun » est une réponse, à cocher. */
    eye_symptom: z.array(EyeSymptomEnum),
    autre: z.string().optional().nullable(),
    diplopie: z.boolean().optional().nullable(),
    diplopie_type: DiplopieTypeEnum.optional().nullable(),
    strabisme: z.boolean().optional().nullable(),
    strabisme_type: StrabismeTypeEnum.optional().nullable(),
    strabisme_eye: EyeEnum.optional().nullable(),
    nystagmus: z.boolean().optional().nullable(),
    nystagmus_eye: EyeEnum.optional().nullable(),
    ptosis: z.boolean().optional().nullable(),
    ptosis_eye: EyeEnum.optional().nullable(),
    ptosis_type: PtosisTypeEnum.optional().nullable(),
    /**
     * Posé par l'écran quand l'utilisateur saisit ou modifie le ptosis dans cette
     * session. Le degré n'est exigé que dans ce cas : une fiche ancienne avec
     * ptosis sans type s'enregistre sans forcer un degré.
     */
    ptosis_modifie: z.boolean().optional(),
    created: z.string().datetime().optional(),
    modified: z.string().datetime().optional(),
  })
  .refine(
    (data) => {
      if (data.eye_symptom.includes('AUTRES')) {
        return data.autre && data.autre.trim().length > 0;
      }
      return true;
    },
    {
      message: 'Précisez la plainte « Autres ».',
      path: ['autre'],
    },
  )
  .refine(
    (data) => {
      if (data.diplopie) {
        return !!data.diplopie_type;
      }
      return true;
    },
    {
      message: 'Veuillez préciser le type de diplopie',
      path: ['diplopie_type'],
    },
  )
  .refine(
    (data) => {
      if (data.strabisme) {
        return !!data.strabisme_type;
      }
      return true;
    },
    {
      message: 'Veuillez préciser le type de strabisme',
      path: ['strabisme_type'],
    },
  )
  .refine(
    (data) => {
      if (data.strabisme) {
        return !!data.strabisme_eye;
      }
      return true;
    },
    {
      message: "Veuillez préciser l'œil concerné",
      path: ['strabisme_eye'],
    },
  )
  .refine(
    (data) => {
      if (data.nystagmus) {
        return !!data.nystagmus_eye;
      }
      return true;
    },
    {
      message: "Veuillez préciser l'œil concerné",
      path: ['nystagmus_eye'],
    },
  )
  .refine(
    (data) => {
      if (data.ptosis) {
        return !!data.ptosis_eye;
      }
      return true;
    },
    {
      message: "Veuillez préciser l'œil concerné",
      path: ['ptosis_eye'],
    },
  )
  .refine(
    (data) => {
      // PRE-2 : le degré (léger / modéré / sévère) est exigé avec tout ptosis
      // saisi ou modifié dans la session (pas avec un ptosis hérité tel quel).
      if (data.ptosis && data.ptosis_modifie) {
        return !!data.ptosis_type;
      }
      return true;
    },
    {
      message: 'Veuillez préciser le type de ptosis (léger, modéré ou sévère)',
      path: ['ptosis_type'],
    },
  );

/** Antécédents médicaux / Medical History */
export const MedicalHistorySchema = z.object({
  id: z.number().optional(),
  patient: z.number().optional(),
  has_antecedents: z.boolean().nullable().optional(),
  has_antecedents_medico_chirurgicaux: z.boolean().default(false),
  antecedents_medico_chirurgicaux: z.array(z.string()).default([]),
  has_pathologie_ophtalmologique: z.boolean().default(false),
  pathologie_ophtalmologique: z.array(z.string()).default([]),
  familial: z.array(FamilialEnum).default([]),
  autre_familial_detail: z.string().optional().nullable(),
  uses_screen: z.boolean().default(false),
  screen_time_hours_per_day: z.coerce
    .number()
    .min(0)
    .max(24)
    .optional()
    .nullable(),
  created: z.string().datetime().optional(),
  modified: z.string().datetime().optional(),
});

/** Périmétrie */
export const ExamenAdditionelTypeEnum = z.enum([
  'text',
  'number',
  'boolean',
  'select',
]);

export const ExamenAdditionelSchema = z
  .object({
    titre: z.string().trim().min(1, "Donnez le nom de l'autre examen."),
    type_valeur: ExamenAdditionelTypeEnum,
    value: z.union([z.string(), z.number(), z.boolean()]),
    options: z.array(z.string()).optional(),
  })
  // Le serveur valide la cohérence type/valeur (apps/depistage/schemas.py).
  // Sans ces règles, un examen numérique laissé vide ou un choix sans options
  // partait quand même et revenait en erreur, sans champ désigné.
  .superRefine((data, ctx) => {
    if (data.type_valeur === 'number' && typeof data.value !== 'number') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Une valeur numérique est requise',
      });
    }
    if (data.type_valeur === 'boolean' && typeof data.value !== 'boolean') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Répondez Oui ou Non',
      });
    }
    if (data.type_valeur === 'select') {
      if (!data.options || data.options.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options'],
          message: 'Renseignez au moins une option',
        });
      } else if (!data.options.includes(String(data.value))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['value'],
          message: 'Choisissez une des options renseignées',
        });
      }
    }
  });

export type ExamenAdditionel = z.infer<typeof ExamenAdditionelSchema>;

const horsBornes = (min: number, max: number): string =>
  `Valeur impossible : de ${min} à ${max}.`;

export const PerimetrySchema = z.object({
  id: z.number().optional(),
  // Aucune case cochée par défaut, et le vide est valide : le modèle backend
  // déclare `ArrayField(blank=True, default=list)`. Le `.min(1)` qui figurait
  // ici rendait le front PLUS strict que la base et bloquait l'enregistrement
  // d'un examen complémentaire dont la périmétrie n'a pas été réalisée.
  pbo: z.array(PboEnum),
  limite_superieure: z.coerce
    .number()
    .min(0, horsBornes(0, 90))
    .max(90, horsBornes(0, 90))
    .optional()
    .nullable(),
  limite_inferieure: z.coerce
    .number()
    .min(0, horsBornes(0, 90))
    .max(90, horsBornes(0, 90))
    .optional()
    .nullable(),
  limite_temporale_droit: z.coerce
    .number()
    .min(0, horsBornes(0, 120))
    .max(120, horsBornes(0, 120))
    .optional()
    .nullable(),
  limite_temporale_gauche: z.coerce
    .number()
    .min(0, horsBornes(0, 120))
    .max(120, horsBornes(0, 120))
    .optional()
    .nullable(),
  etendue_horizontal: z.coerce
    .number()
    .min(0, horsBornes(0, 180))
    .max(180, horsBornes(0, 180))
    .optional()
    .nullable(),
  score_esternmen: z.coerce
    .number()
    .min(0, horsBornes(0, 100))
    .max(100, horsBornes(0, 100))
    .optional()
    .nullable(),
  examens_additionnels: z.array(ExamenAdditionelSchema).optional().default([]),
  image: z
    .union([z.string().url(), z.instanceof(File)])
    .optional()
    .nullable(),
  images: z
    .union([z.string().url(), z.instanceof(File)])
    .optional()
    .nullable(),
  created: z.string().datetime().optional(),
  modified: z.string().datetime().optional(),
});

/** Biomicroscopie Segment Antérieur - avec validations conditionnelles */
export const BiomicroscopyAnteriorSchema = z
  .object({
    id: z.number().optional(),
    /** Vide tant que l'œil n'a pas été examiné : jamais « Normal » d'office (C23). */
    segment: SegmentEnum.optional().nullable(),
    cornee: CorneeEnum.optional().nullable(),
    cornee_autre: z.string().optional().nullable(),
    profondeur: ProfondeurEnum.optional().nullable(),
    transparence: TransparenceEnum.optional().nullable(),
    type_anomalie_value: TypeAnomalieValueEnum.optional().nullable(),
    type_anomalie_autre: z.string().optional().nullable(),
    quantite_anomalie: QuantiteAnomalieEnum.optional().nullable(),
    pupille: PupilleEnum.optional().nullable(),
    axe_visuel: AxeVisuelEnum.optional().nullable(),
    rpm: RpmEnum.optional().nullable(),
    iris: IrisEnum.optional().nullable(),
    iris_autres: z.string().optional().nullable(),
    cristallin: CristallinEnum.optional().nullable(),
    position_cristallin: PositionCristallinEnum.optional().nullable(),
    created: z.string().datetime().optional(),
    modified: z.string().datetime().optional(),
  })
  .refine(
    (data) => {
      if (data.cornee === 'AUTRE') {
        return data.cornee_autre && data.cornee_autre.trim().length > 0;
      }
      return true;
    },
    {
      message: "Veuillez préciser la cornée dans le champ 'Autre'",
      path: ['cornee_autre'],
    },
  )
  .refine(
    (data) => {
      if (data.iris === 'AUTRES') {
        return data.iris_autres && data.iris_autres.trim().length > 0;
      }
      return true;
    },
    {
      message: "Veuillez préciser l'iris dans le champ 'Autre'",
      path: ['iris_autres'],
    },
  )
  // Le serveur exige les deux dès que la transparence est anormale
  // (SegmentAnterieur.clean). Le formulaire affichait les champs sans les
  // exiger : laissés vides, l'enregistrement repartait en 400.
  .superRefine((data, ctx) => {
    if (data.transparence !== 'ANORMALE') return;
    if (!data.type_anomalie_value) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['type_anomalie_value'],
        message: "Type d'anomalie requis si la transparence est anormale",
      });
    }
    if (!data.quantite_anomalie) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['quantite_anomalie'],
        message: 'Quantité requise si la transparence est anormale',
      });
    }
  })
  .refine(
    (data) => {
      if (data.type_anomalie_value === 'AUTRE') {
        return (
          data.type_anomalie_autre && data.type_anomalie_autre.trim().length > 0
        );
      }
      return true;
    },
    {
      message: "Veuillez préciser le type d'anomalie dans le champ 'Autre'",
      path: ['type_anomalie_autre'],
    },
  );

/** Biomicroscopie Segment Postérieur - avec validations conditionnelles */
export const BiomicroscopyPosteriorSchema = z
  .object({
    id: z.number().optional(),
    /** Vide tant que l'œil n'a pas été examiné : jamais « Normal » d'office (C23). */
    segment: SegmentEnum.optional().nullable(),
    vitre: VitreEnum.optional().nullable(),
    vitre_autres: z.string().optional().nullable(),
    papille: PapilleEnum.optional().nullable(),
    papille_autres: z.string().optional().nullable(),
    macula: MaculaEnum.optional().nullable(),
    retine_peripherique: RetinePeripheriqueEnum.optional().nullable(),
    retine_peripherique_autre: z.string().optional().nullable(),
    vaissaux_retinien: VaissauxEnum.optional().nullable(),
    cd: z.coerce
      .number()
      .superRefine((valeur, ctx) => {
        if (valeur !== 0 && valeur >= 0 && valeur <= 1) return;
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            valeur === 0
              ? "0 n'est pas une mesure : laissez vide si le C/D n'est pas mesuré."
              : 'Le rapport C/D doit être entre 0,1 et 1.',
        });
      })
      .optional()
      .nullable(),
    /** Exigée par l'API quand la papille est dite normale avec un C/D élevé. */
    papille_explication: PapilleExplicationEnum.optional().nullable(),
    observation: z.string().optional().nullable(),
    created: z.string().datetime().optional(),
    modified: z.string().datetime().optional(),
  })
  .refine(
    (data) =>
      !explicationPapilleRequise(data.papille, data.cd) ||
      !!data.papille_explication,
    {
      message:
        'Papille normale avec un C/D de 0,4 ou plus : choisissez une explication.',
      path: ['papille_explication'],
    },
  )
  .refine(
    (data) => {
      if (data.vitre === 'AUTRES') {
        return data.vitre_autres && data.vitre_autres.length > 0;
      }
      return true;
    },
    {
      message: "Veuillez préciser le vitré dans le champ 'Autre'",
      path: ['vitre_autres'],
    },
  )
  .refine(
    (data) => {
      if (data.papille === 'AUTRES') {
        return data.papille_autres && data.papille_autres.length > 0;
      }
      return true;
    },
    {
      message: "Veuillez préciser la papille dans le champ 'Autre'",
      path: ['papille_autres'],
    },
  )
  .refine(
    (data) => {
      if (data.retine_peripherique === 'AUTRE') {
        return (
          data.retine_peripherique_autre &&
          data.retine_peripherique_autre.length > 0
        );
      }
      return true;
    },
    {
      message: "Veuillez préciser le champ rétinien dans le champ 'Autre'",
      path: ['retine_peripherique_autre'],
    },
  );

/** Images BpSup */
export const BpSupSchema = z.object({
  retinographie: z
    .union([z.string().url(), z.instanceof(File)])
    .optional()
    .nullable(),
  oct: z
    .union([z.string().url(), z.instanceof(File)])
    .optional()
    .nullable(),
  autres: z
    .union([z.string().url(), z.instanceof(File)])
    .optional()
    .nullable(),
});

export const MAX_DIAGNOSTICS = 3;

/** Conclusion */
export const ConclusionSchema = z.object({
  id: z.number().optional(),
  vision: VisionAptitudeEnum.optional().nullable(),
  cat: z.string().optional().nullable(),
  traitement: z.string().optional().nullable(),
  observation: z.string().optional().nullable(),
  //rv: z.boolean().default(false),
  //  date_prochain_rendez_vous: z.string().optional().nullable(),
  // Mêmes limites que l'API : trois diagnostics, 500 caractères chacun.
  diagnostic_cim_11: z
    .array(z.string().max(500))
    .max(MAX_DIAGNOSTICS, '3 diagnostics au plus : retirez-en un.')
    .optional()
    .nullable(),
  created: z.string().datetime().optional(),
  modified: z.string().datetime().optional(),
});

/** Clinical Exam complet */
export const ClinicalExamSchema = z.object({
  plaintes: PlaintesSchema,
  medical_history: MedicalHistorySchema,
  perimetry: PerimetrySchema.optional(),
  bp_sup: BpSupSchema.optional(),
  od: z.object({
    bp_sg_anterieur: BiomicroscopyAnteriorSchema,
    bp_sg_posterieur: BiomicroscopyPosteriorSchema,
  }),
  og: z.object({
    bp_sg_anterieur: BiomicroscopyAnteriorSchema,
    bp_sg_posterieur: BiomicroscopyPosteriorSchema,
  }),
  conclusion: ConclusionSchema,
});

// =============================================================================
// EXAMEN ADULTE SCHEMAS
// =============================================================================

/** Examen adulte (format liste) */
export const ExamenAdultSchema = z.object({
  id: z.number(),
  numero_examen: z.string(),
  patient: z.number(),
  patient_name: z.string(),
  // Identifiant du site : deja renvoye par l'API, il n'etait simplement pas
  // declare ici. Sans lui, la correction du site ne peut pas pre-selectionner
  // la valeur courante.
  site: z.number().nullable().optional(),
  site_libelle: z.string().nullable().optional(),
  is_completed: z.boolean(),
  created: z.string().datetime(),
  modified: z.string().datetime(),
});

/** Examen adulte création */
export const ExamenAdultCreateSchema = z.object({
  patient_id: z.number(),
  site_id: z.number().optional(),
  /** Examen auquel celui-ci fait suite. Le backend vérifie qu'il appartient
   *  au même patient. */
  examen_precedent_id: z.number().optional(),
  /** Raison d'un second examen le même jour — reprise après dilatation,
   *  contrôle de fin de séance. Renseigné, il lève le refus du serveur, sort
   *  l'examen du compte des doublons et l'exclut du nettoyage automatique. */
  motif_reprise: z.string().optional(),
});

/** Patient nested schema */
export const PatientNestedSchema = z.object({
  id: z.number(),
  numero_identifiant: z.string(),
  last_name: z.string(),
  name: z.string(),
  full_name: z.string(),
  date_de_naissance: z.string(),
  age: z.number(),
  sex: z.enum(['H', 'F', 'A']),
  is_adult: z.boolean(),
  phone_number: z.string().nullable().optional(),
  created: z.string().datetime(),
});

/** Examen adulte détail */
export const ExamenAdultDetailSchema = z.object({
  id: z.number(),
  numero_examen: z.string(),
  patient: PatientNestedSchema,
  technical_examen: TechnicalExamSchema.nullable().optional(),
  clinical_examen: ClinicalExamSchema.nullable().optional(),
  is_completed: z.boolean(),
  completion_status: z.record(z.unknown()).optional(),
  created: z.string().datetime(),
  modified: z.string().datetime(),
});

/** Mise à jour progressive (section) */
export const ExamenAdultProgressiveSchema = z.object({
  section: SectionEnum,
  data: z.record(z.unknown()),
  ...DicteeRelecturePayloadShape,
});

/** Finalisation examen */
export const ExamenAdultCompleteSchema = z.object({
  technical_data: z.record(z.unknown()).optional(),
  clinical_data: z.record(z.unknown()).optional(),
  mark_completed: z.boolean().default(true),
  /** Motif par mesure exigée non réalisée (code de mesure → motif). */
  mesures_non_faites: z.record(z.string()).optional(),
  ...DicteeRelecturePayloadShape,
});

/** Réponse paginée examens adulte */
export const PaginatedExamenAdultListSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(ExamenAdultSchema),
});

// =============================================================================
// EXAMEN ENFANT SCHEMAS
// =============================================================================

/** Examen enfant (format liste) */
export const ExamenChildSchema = z.object({
  id: z.number(),
  numero_examen: z.string(),
  patient: z.number(),
  patient_name: z.string(),
  // Identifiant du site : deja renvoye par l'API, il n'etait simplement pas
  // declare ici. Sans lui, la correction du site ne peut pas pre-selectionner
  // la valeur courante.
  site: z.number().nullable().optional(),
  site_libelle: z.string().nullable().optional(),
  is_completed: z.boolean(),
  reflet_pupillaire: ClinicalCheckEnum.optional().nullable(),
  reflet_pupillaire_detail: z.string().max(255).optional().nullable(),
  fo: ClinicalCheckEnum.optional().nullable(),
  fo_detail: z.string().max(255).optional().nullable(),
  created: z.string().datetime(),
  modified: z.string().datetime(),
});

/** Examen enfant création - avec validations conditionnelles */
export const ExamenChildCreateSchema = z
  .object({
    patient_id: z.number(),
    site_id: z.number().optional(),
    simplified_clinical_exam: z.boolean().optional(),
    clinical_examen: ClinicalExamSchema.optional().nullable(),
    reflet_pupillaire: ClinicalCheckEnum.optional().nullable(),
    reflet_pupillaire_detail: z.string().max(255).optional().nullable(),
    fo: ClinicalCheckEnum.optional().nullable(),
    fo_detail: z.string().max(255).optional().nullable(),
    technical_data: TechnicalExamSchema.optional(),
    clinical_data: ClinicalExamSchema.optional(),
    /** Raison d'un second examen le même jour. Renseigné, il lève le refus du
     *  serveur et sort l'examen du compte des doublons (campagne du
     *  17/09/2026 : 189 examens pour 139 enfants). */
    motif_reprise: z.string().optional(),
  })
  .refine(
    (data) => {
      // reflet_pupillaire_detail requis si reflet_pupillaire === 'anormal'
      if (data.reflet_pupillaire === 'anormal') {
        return (
          data.reflet_pupillaire_detail &&
          data.reflet_pupillaire_detail.trim().length > 0
        );
      }
      return true;
    },
    {
      message: 'Détail requis si le reflet pupillaire est anormal',
      path: ['reflet_pupillaire_detail'],
    },
  )
  .refine(
    (data) => {
      // fo_detail requis si fo === 'anormal'
      if (data.fo === 'anormal') {
        return data.fo_detail && data.fo_detail.trim().length > 0;
      }
      return true;
    },
    {
      message: "Détail requis si le fond d'œil est anormal",
      path: ['fo_detail'],
    },
  );

/** Examen enfant détail */
export const ExamenChildDetailSchema = z.object({
  id: z.number(),
  numero_examen: z.string(),
  patient: PatientNestedSchema,
  simplified_clinical_exam: z.boolean().optional().nullable(),
  clinical_examen: ClinicalExamSchema.nullable().optional(),
  reflet_pupillaire: ClinicalCheckEnum.nullable(),
  reflet_pupillaire_detail: z.string().max(255).optional().nullable(),
  fo: ClinicalCheckEnum.nullable(),
  fo_detail: z.string().max(255).optional().nullable(),
  visual_acuity: VisualAcuitySchema.nullable(),
  ocular_tension: OcularTensionSchema.nullable(),
  refraction: RefractionSchema.nullable(),
  vision_binoculaire: VisionBinoculaireSchema.nullable(),
  is_completed: z.boolean(),
  created: z.string().datetime(),
  modified: z.string().datetime(),
});

/** Réponse paginée examens enfant */
export const PaginatedExamenChildListSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(ExamenChildSchema),
});

// =============================================================================
// PIÈCES JOINTES SCHEMAS
// =============================================================================

/** Pièce jointe (format liste) */
export const ExamenSupplementaireListSchema = z.object({
  id: z.number(),
  original_filename: z.string(),
  file_url: z.string().nullable().optional(),
  file_type: z.string(),
  file_size: z.number(),
  description: z.string().nullable().optional(),
  is_image: z.boolean(),
  is_pdf: z.boolean(),
  created: z.string().datetime(),
});

/** Pièce jointe (format détail) */
export const ExamenSupplementaireSchema = z.object({
  id: z.number(),
  clinical_examen: z.number(),
  file_url: z.string().nullable(),
  file_type: z.string(),
  original_filename: z.string(),
  file_size: z.number(),
  description: z.string().nullable().optional(),
  is_image: z.boolean(),
  is_pdf: z.boolean(),
  uploaded_by_keycloak_id: z.string().nullable(),
  created: z.string().datetime(),
  modified: z.string().datetime(),
});

/** Création pièce jointe */
export const ExamenSupplementaireCreateSchema = z.object({
  file: z.string(),
  description: z.string().max(500).optional(),
});

/** Réponse paginée pièces jointes */
export const PaginatedExamenSupplementaireListSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(ExamenSupplementaireListSchema),
});

// =============================================================================
// DEFAULT VALUES
// =============================================================================

export const defaultBiomicroscopyAnterior: BiomicroscopyAnteriorFormValues = {
  segment: null,
  cornee: null,
  cornee_autre: null,
  profondeur: null,
  transparence: null,
  type_anomalie_value: null,
  type_anomalie_autre: null,
  quantite_anomalie: null,
  pupille: null,
  axe_visuel: null,
  rpm: null,
  iris: null,
  iris_autres: null,
  cristallin: null,
  position_cristallin: null,
};

export const defaultBiomicroscopyPosterior: BiomicroscopyPosteriorFormValues = {
  segment: null,
  vitre: null,
  vitre_autres: null,
  papille: null,
  papille_autres: null,
  macula: null,
  retine_peripherique: null,
  retine_peripherique_autre: null,
  vaissaux_retinien: null,
  cd: null,
  observation: null,
};

// =============================================================================
// TYPES EXPORTÉS - TECHNICAL
// =============================================================================

export type VisualAcuityFormValues = z.infer<typeof VisualAcuitySchema>;
export type RefractionFormValues = z.infer<typeof RefractionSchema>;
export type OcularTensionFormValues = z.infer<typeof OcularTensionSchema>;
export type PachymetryFormValues = z.infer<typeof PachymetrySchema>;
export type TechnicalExamFormValues = z.infer<typeof TechnicalExamSchema>;

// =============================================================================
// TYPES EXPORTÉS - CLINICAL ADULT
// =============================================================================

export type PlaintesFormValues = z.infer<typeof PlaintesSchema>;
export type PerimetryFormValues = z.infer<typeof PerimetrySchema>;
export type BiomicroscopyAnteriorFormValues = z.infer<
  typeof BiomicroscopyAnteriorSchema
>;
export type BiomicroscopyPosteriorFormValues = z.infer<
  typeof BiomicroscopyPosteriorSchema
>;
export type ConclusionFormValues = z.infer<typeof ConclusionSchema>;
export type MedicalHistoryFormValues = z.infer<typeof MedicalHistorySchema>;
export type ClinicalExamFormValues = z.infer<typeof ClinicalExamSchema>;

// =============================================================================
// TYPES EXPORTÉS - CHILD SPECIFIC
// =============================================================================

export type VisionBinoculaireFormValues = z.infer<
  typeof VisionBinoculaireSchema
>;
export type ClinicalCheckChildFormValues = z.infer<
  typeof ClinicalCheckChildSchema
>;

// =============================================================================
// TYPES EXPORTÉS - EXAMEN
// =============================================================================

export type ExamenAdult = z.infer<typeof ExamenAdultSchema>;
export type ExamenAdultCreate = z.infer<typeof ExamenAdultCreateSchema>;
export type ExamenAdultDetail = z.infer<typeof ExamenAdultDetailSchema>;
export type ExamenAdultProgressive = z.infer<
  typeof ExamenAdultProgressiveSchema
>;
export type ExamenAdultComplete = z.infer<typeof ExamenAdultCompleteSchema>;
export type PaginatedExamenAdultList = z.infer<
  typeof PaginatedExamenAdultListSchema
>;

export type ExamenChild = z.infer<typeof ExamenChildSchema>;
export type ExamenChildCreate = z.infer<typeof ExamenChildCreateSchema>;
export type ExamenChildDetail = z.infer<typeof ExamenChildDetailSchema>;
export type PaginatedExamenChildList = z.infer<
  typeof PaginatedExamenChildListSchema
>;

// =============================================================================
// TYPES EXPORTÉS - PIÈCES JOINTES
// =============================================================================

export type ExamenSupplementaireList = z.infer<
  typeof ExamenSupplementaireListSchema
>;
export type ExamenSupplementaire = z.infer<typeof ExamenSupplementaireSchema>;
export type ExamenSupplementaireCreate = z.infer<
  typeof ExamenSupplementaireCreateSchema
>;
export type PaginatedExamenSupplementaireList = z.infer<
  typeof PaginatedExamenSupplementaireListSchema
>;

export const EYE_LABELS: Record<(typeof EYE_OPTIONS)[number], string> = {
  od: 'Œil droit (OD)',
  og: 'Œil gauche (OG)',
  odg: 'Les deux yeux',
};
