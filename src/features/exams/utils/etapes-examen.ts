import type {
  ExamenAdultDetailApi,
  ExamenChildDetailApi,
} from '../types/api-schemas';

import { refletDe } from './mesures-du-jour';
import {
  entameExamenAdulte,
  ongletsComplementairesEnfant,
  ongletsTechniquesEnfant,
  statutExamenAdulte,
  statutExamenEnfant,
} from './statut-sections';

export type IdEtape =
  | 'antecedents'
  | 'experience'
  | 'technical'
  | 'clinical'
  | 'complementary'
  | 'conclusion';

/** Ce qui est enregistré : rien, une partie, ou tout ce que l'étape attend. */
export type Avancement = 'vide' | 'partiel' | 'fait';

export type AvancementEtapes = Partial<Record<IdEtape, Avancement>>;

/** Droits de saisie, lus dans les capacités du serveur. */
export interface DroitsSaisie {
  /** Fiche du patient : antécédents et conduite. */
  patient: boolean;
  technique: boolean;
  clinique: boolean;
  conclusion: boolean;
}

export interface EtapeExamen {
  id: IdEtape;
  titre: string;
  avancement: Avancement;
  /** L'étape se lit sans se saisir. */
  lectureSeule: boolean;
  /** La conclusion est cachée à cette personne, sauf l'aptitude d'un conducteur. */
  reservee: boolean;
  /** Mot affiché en face de l'étape. */
  etat:
    | 'Faite'
    | 'En cours'
    | 'À faire'
    | 'Lecture seule'
    | 'Réservée'
    | 'Aptitude seule';
}

const TITRES: Record<IdEtape, string> = {
  antecedents: 'Antécédents',
  experience: 'Conduite',
  technical: 'Technique',
  clinical: 'Clinique',
  complementary: 'Compléments',
  conclusion: 'Conclusion',
};

/** `commence` : une valeur annexe est enregistrée, sans rien d'attendu. */
const avancementDe = (attendus: boolean[], commence: boolean): Avancement =>
  attendus.every(Boolean)
    ? 'fait'
    : commence || attendus.some(Boolean)
      ? 'partiel'
      : 'vide';

const TECHNIQUES = [
  ['acuity', 'acuite'],
  ['refraction', 'refraction'],
  ['tension', 'tension'],
] as const;

/** Un motif pour chaque œil, ou l'ancien motif commun aux deux. */
const biomicroscopieMotivee = (motifs: Record<string, string>): boolean =>
  !!motifs.biomicroscopie ||
  (!!motifs.biomicroscopie_od && !!motifs.biomicroscopie_og);

/**
 * Une étape n'est « faite » que si TOUT ce que le protocole attend est
 * enregistré, ou couvert par un motif consigné.
 */
export function avancementAdulte(
  examen: ExamenAdultDetailApi,
  nombreFichiers = 0,
): AvancementEtapes {
  const { technical, clinical, conclusion } = statutExamenAdulte(
    examen,
    nombreFichiers,
  );
  const entame = entameExamenAdulte(examen);
  const motifs = examen.mesures_non_faites ?? {};
  const conducteur = examen.patient.has_driver ?? false;
  const clinique = [
    clinical.biomicroscopy || biomicroscopieMotivee(motifs),
    ...(conducteur ? [clinical.perimetry || !!motifs.champ_visuel] : []),
  ];
  const conduite = examen.driver_experience;
  return {
    technical: avancementDe(
      TECHNIQUES.map(([cle, code]) => technical[cle] || !!motifs[code]),
      entame.technical,
    ),
    clinical: avancementDe(clinique, entame.clinical || clinical.attachments),
    conclusion: conclusion ? 'fait' : 'vide',
    experience:
      conduite?.date_visite ||
      conduite?.etat_conducteur ||
      conduite?.km_parcourus ||
      motifs.conduite
        ? 'fait'
        : 'vide',
  };
}

/** Protocole de l'enfant : acuité, réfraction, reflet et biomicroscopie. */
export function avancementEnfant(
  examen: ExamenChildDetailApi,
): AvancementEtapes {
  const entame = statutExamenEnfant(examen);
  const motifs = examen.mesures_non_faites ?? {};
  const technique = ongletsTechniquesEnfant(examen);
  return {
    technical: avancementDe(
      [
        technique.acuity || !!motifs.acuite,
        technique.refraction || !!motifs.refraction,
      ],
      entame.technical,
    ),
    clinical: avancementDe(
      [refletDe('enfant', examen) !== null || !!motifs.reflet],
      entame.clinical,
    ),
    complementary: avancementDe(
      [
        ongletsComplementairesEnfant(examen).biomicroscopy ||
          biomicroscopieMotivee(motifs),
      ],
      entame.complementary,
    ),
    conclusion: entame.conclusion ? 'fait' : 'vide',
  };
}

interface OptionsEtapes {
  enfant?: boolean;
  conducteur?: boolean;
  termine?: boolean;
  droits: DroitsSaisie;
  avancement: AvancementEtapes;
  /** Étape ouverte : une étape vide que l'on remplit est « En cours ». */
  active?: IdEtape;
}

/**
 * Étapes d'un examen dans l'ordre du parcours, selon ce que la personne peut
 * saisir. Le technicien voit les mesures et la clinique ; l'accueil, les
 * antécédents et la conduite. Pour les deux, la conclusion est réservée.
 */
export function etapesExamen({
  enfant = false,
  conducteur = false,
  termine = false,
  droits,
  avancement,
  active,
}: OptionsEtapes): EtapeExamen[] {
  const mesuresSeules = droits.technique && !droits.clinique;
  const accueil = !droits.technique && !droits.clinique;
  const visibles: Record<IdEtape, boolean> = {
    antecedents: droits.patient && !mesuresSeules,
    experience: conducteur && !enfant && droits.patient && !mesuresSeules,
    technical: !accueil,
    clinical: !accueil,
    complementary: enfant && !accueil,
    // Réservée, elle reste ouverte : aptitude et ordonnance pour l'accueil, fin
    // de l'examen pour le technicien.
    conclusion: true,
  };

  return (Object.keys(TITRES) as IdEtape[])
    .filter((id) => visibles[id])
    .map((id) => {
      const fait = avancement[id] ?? 'vide';
      const reservee = id === 'conclusion' && !droits.conclusion;
      // La clinique de l'enfant est une mesure pour l'API, pas celle de l'adulte.
      const lectureSeule =
        reservee ||
        (id === 'technical' && !droits.technique) ||
        (id === 'clinical' && !(enfant ? droits.technique : droits.clinique)) ||
        (id === 'complementary' && !droits.clinique);
      const etat = reservee
        ? conducteur && accueil
          ? 'Aptitude seule'
          : 'Réservée'
        : lectureSeule && !termine
          ? 'Lecture seule'
          : fait === 'fait'
            ? 'Faite'
            : !termine && (fait === 'partiel' || active === id)
              ? 'En cours'
              : 'À faire';
      return {
        id,
        titre: TITRES[id],
        avancement: fait,
        lectureSeule,
        reservee,
        etat,
      };
    });
}

/** Étape demandée si la personne peut l'ouvrir, sinon la première du parcours. */
export const etapeOuverte = (
  etapes: readonly EtapeExamen[],
  demandee: string,
): IdEtape | undefined =>
  (etapes.find(({ id }) => id === demandee) ?? etapes[0])?.id;
