import type { TypeExamen } from '../api/valider-conclusion';
import type {
  ExamenAdultDetailApi,
  ExamenChildDetailApi,
  RefractionApi,
  VisualAcuityApi,
} from '../types/api-schemas';
import { STADE_BASSE_VISION_LABELS } from '../types/schemas';

export type ExamenDetailApi = ExamenAdultDetailApi | ExamenChildDetailApi;

export const NOMS_REFLET: Record<string, string> = {
  rouge: 'Rouge (normal)',
  leucocorie: 'Leucocorie',
  anormal: 'Anormal',
};

export const NOMS_LATERALITE: Record<string, string> = {
  od: 'œil droit',
  og: 'œil gauche',
  odg: 'les deux yeux',
};

/** Codes de rappel de l'API qui marquent une tuile (seuils : côté API seulement). */
export const RAPPEL_GLAUCOME = 'glaucome_haut_risque';
export const RAPPEL_CHAMP_VISUEL = 'champ_visuel_deficitaire';

export interface TuileMesure {
  nom: string;
  valeur: string;
  /** Mot écrit sur la tuile quand elle est en ambre ou en rouge. */
  mention?: string;
  ton?: 'alerte' | 'danger';
}

type Nombre = string | number | null | undefined;

const lireNombre = (valeur: Nombre): number | null => {
  if (valeur === null || valeur === undefined || valeur === '') return null;
  const nombre = Number(valeur);
  return Number.isFinite(nombre) ? nombre : null;
};

/** Nombre écrit à la française, sans les zéros de fin de l'API (« 0,4 »). */
export const ecrireNombre = (valeur: Nombre): string => {
  const nombre = lireNombre(valeur);
  return nombre === null ? '—' : String(nombre).replace('.', ',');
};

const ecrireDioptries = (valeur: number): string => {
  const signe = valeur > 0 ? '+' : valeur < 0 ? '−' : '';
  return `${signe}${Math.abs(valeur).toFixed(2).replace('.', ',')}`;
};

/** « −1,25 (−0,75) 90° » ; `null` si l'œil n'a ni sphère ni cylindre. */
export function ecrireVerre(
  sphere: Nombre,
  cylindre: Nombre,
  axe: Nombre,
): string | null {
  const s = lireNombre(sphere);
  const c = lireNombre(cylindre);
  const a = lireNombre(axe);
  if (s === null && c === null) return null;
  const debut = s === null ? 'sphère —' : ecrireDioptries(s);
  if (!c) return debut;
  return `${debut} (${ecrireDioptries(c)})${a === null ? '' : ` ${ecrireNombre(a)}°`}`;
}

const parOeil = (od: string | null, og: string | null): string =>
  `OD ${od ?? '—'} · OG ${og ?? '—'}`;

/**
 * Acuité en dixièmes, sauf 0,05 qui se lit 1/20 (Pre, 13/10). Un 0 se dit avec
 * son stade de basse vision quand il est connu.
 */
const ecrireAcuite = (valeur: Nombre, stade?: string | null): string | null => {
  const nombre = lireNombre(valeur);
  if (nombre === null) return null;
  if (nombre === 0.05) return '1/20';
  if (nombre !== 0 || !stade) return `${ecrireNombre(nombre)}/10`;
  const libelle = (STADE_BASSE_VISION_LABELS as Record<string, string>)[stade];
  return `0 (${libelle ?? stade})`;
};

const A_COMPLETER = { mention: 'À compléter', ton: 'alerte' } as const;

function tuileDeuxYeux(
  nom: string,
  od: string | null,
  og: string | null,
): TuileMesure {
  return {
    nom,
    valeur: parOeil(od, og),
    ...((od === null || og === null) && A_COMPLETER),
  };
}

function tuileAcuiteCorrigee(
  acuite: VisualAcuityApi | null | undefined,
  refraction: RefractionApi | null | undefined,
): TuileMesure {
  const nom = 'Acuité avec correction';
  const od = ecrireAcuite(
    acuite?.avac_od_prescrite ?? refraction?.avod_avec_correction_prescrite,
  );
  const og = ecrireAcuite(
    acuite?.avac_og_prescrite ?? refraction?.avog_avec_correction_prescrite,
  );
  if (od !== null || og !== null) return { nom, valeur: parOeil(od, og) };

  const lunettesOd = ecrireAcuite(acuite?.avac_od, acuite?.avac_od_stade);
  const lunettesOg = ecrireAcuite(acuite?.avac_og, acuite?.avac_og_stade);
  if (lunettesOd !== null || lunettesOg !== null) {
    return {
      nom: 'Acuité avec ses lunettes',
      valeur: parOeil(lunettesOd, lunettesOg),
    };
  }
  return {
    nom,
    valeur:
      refraction?.correction_prescrite === true
        ? parOeil(null, null)
        : refraction?.correction_prescrite === false
          ? 'Pas de correction prescrite'
          : 'Non renseignée',
  };
}

/** Composants techniques : sous `technical_examen` chez l'adulte, directs chez l'enfant. */
export const techniqueDe = (type: TypeExamen, examen: ExamenDetailApi) =>
  type === 'adulte'
    ? (examen as ExamenAdultDetailApi).technical_examen
    : (examen as ExamenChildDetailApi);

/**
 * Reflet de l'enfant, choisi en vision binoculaire. L'ancien champ de l'examen
 * valait « normal » par défaut : il ne compte, comme pour l'API, qu'anormal.
 */
export function refletDe(
  type: TypeExamen,
  examen: ExamenDetailApi,
): string | null {
  if (type !== 'enfant') return null;
  const { vision_binoculaire: vision, reflet_pupillaire: ancien } =
    examen as ExamenChildDetailApi;
  return vision?.reflet_pupillaire || (ancien === 'anormal' ? ancien : null);
}

const cdDe = (examen: ExamenDetailApi, oeil: 'od' | 'og') =>
  examen.clinical_examen?.[oeil]?.bp_sg_posterieur?.cd;

export const ecrireCd = (examen: ExamenDetailApi): string =>
  parOeil(
    lireNombre(cdDe(examen, 'od')) === null
      ? null
      : ecrireNombre(cdDe(examen, 'od')),
    lireNombre(cdDe(examen, 'og')) === null
      ? null
      : ecrireNombre(cdDe(examen, 'og')),
  );

/**
 * Rappel des mesures enregistrées, en tête de la conclusion. Une valeur absente
 * se dit « — ». Aucun seuil n'est écrit ici : l'ambre vient des rappels que
 * l'API a calculés (`rappels`).
 */
export function mesuresDuJour({
  type,
  examen,
  conducteur,
  rappels = [],
}: {
  type: TypeExamen;
  examen: ExamenDetailApi;
  conducteur: boolean;
  rappels?: readonly string[];
}): TuileMesure[] {
  const technique = techniqueDe(type, examen);
  const acuite = technique?.visual_acuity;
  const refraction = technique?.refraction;
  const tension = technique?.ocular_tension;
  const valeur = (v: Nombre) =>
    lireNombre(v) === null ? null : ecrireNombre(v);

  const verreOd = ecrireVerre(
    refraction?.od_s,
    refraction?.od_c,
    refraction?.od_a,
  );
  const verreOg = ecrireVerre(
    refraction?.og_s,
    refraction?.og_c,
    refraction?.og_a,
  );

  const tuiles: TuileMesure[] = [
    tuileDeuxYeux(
      'Acuité sans correction',
      ecrireAcuite(acuite?.avsc_od, acuite?.avsc_od_stade),
      ecrireAcuite(acuite?.avsc_og, acuite?.avsc_og_stade),
    ),
    tuileAcuiteCorrigee(acuite, refraction),
    tuileDeuxYeux('Tension (mmHg)', valeur(tension?.od), valeur(tension?.og)),
    {
      nom: 'Rapport C/D',
      valeur: ecrireCd(examen),
      ...(rappels.includes(RAPPEL_GLAUCOME) && {
        mention: 'C/D élevé',
        ton: 'alerte' as const,
      }),
    },
    verreOd === null && verreOg === null
      ? { nom: 'Réfraction', valeur: 'Non saisie', ...A_COMPLETER }
      : { nom: 'Réfraction', valeur: parOeil(verreOd, verreOg) },
  ];

  if (conducteur) {
    const esterman = valeur(examen.clinical_examen?.perimetry?.score_esternmen);
    tuiles.push({
      nom: 'Champ visuel (Esterman)',
      valeur: esterman === null ? '—' : `${esterman} % déficitaire`,
      ...(esterman === null
        ? A_COMPLETER
        : rappels.includes(RAPPEL_CHAMP_VISUEL) && {
            mention: 'Déficitaire',
            ton: 'alerte' as const,
          }),
    });
  }

  if (type === 'enfant') {
    const reflet = refletDe(type, examen);
    tuiles.push({
      nom: 'Reflet pupillaire',
      valeur: reflet ? (NOMS_REFLET[reflet] ?? reflet) : '—',
      ...(!reflet
        ? A_COMPLETER
        : reflet !== 'rouge' && {
            mention: NOMS_REFLET[reflet] ?? 'Anormal',
            ton: reflet === 'leucocorie' ? 'danger' : ('alerte' as const),
          }),
    });
  }
  return tuiles;
}
