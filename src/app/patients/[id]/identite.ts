import dayjs from 'dayjs';
import { isValidPhoneNumber } from 'react-phone-number-input';
import { z } from 'zod';

import {
  createDriverForPatient,
  type DriverForPatientInput,
} from '@/features/drivers/api/create-driver-for-patient';
import { updateDriver } from '@/features/drivers/api/update-driver';
import { updateDriverAccidents } from '@/features/drivers/api/update-driver-accidents';
import type { DriverAccidentsInput } from '@/features/drivers/types/accidents';
import {
  erreursPermis,
  PERMIS_VIDE,
  permisDepuisFiche,
  permisPourApi,
  PermisSaisieSchema,
} from '@/features/drivers/types/permis';
import type { Driver } from '@/features/drivers/types/schemas';
import { corrigerNaissance } from '@/features/patients/api/corriger-dossier';
import { patchPatient } from '@/features/patients/api/update-patient';
import type { Patient } from '@/features/patients/types/types';

/** Motifs d'une correction de date, tels que la maquette les propose. */
export const MOTIFS_NAISSANCE = [
  'Erreur de saisie',
  "Pièce d'identité présentée",
  'Autre',
] as const;

/** Tout l'onglet Identité en un seul formulaire, en texte jusqu'à l'envoi. */
const champs = z.object({
  nom: z.string(),
  prenom: z.string(),
  naissance: z.string(),
  motif: z.string(),
  motifAutre: z.string(),
  approximative: z.boolean(),
  sexe: z.string(),
  telephone: z.string(),
  tuteur: z.string(),
  site: z.number().nullable(),
  permis: PermisSaisieSchema,
  accidents: z.object({
    nombre: z.string(),
    date: z.string(),
    corporel: z.string(),
    corporelType: z.string(),
    materiel: z.string(),
    materielType: z.string(),
  }),
});
export type SaisieIdentite = z.infer<typeof champs>;
export type SaisieAccidents = SaisieIdentite['accidents'];

const OUI_NON = new Map<boolean | null | undefined, string>([
  [true, 'oui'],
  [false, 'non'],
]);

export function saisieDepuis(
  patient: Patient,
  driver?: Driver | null,
): SaisieIdentite {
  return {
    nom: patient.last_name,
    prenom: patient.name,
    naissance: patient.date_de_naissance,
    motif: '',
    motifAutre: '',
    approximative: patient.date_naissance_approximative ?? false,
    sexe: patient.sex,
    telephone: patient.phone_number ?? '',
    tuteur: patient.guardian_phone_number ?? '',
    site: patient.site ?? null,
    permis: driver ? permisDepuisFiche(driver) : PERMIS_VIDE,
    accidents: {
      nombre: driver?.nombre_accidents?.toString() ?? '',
      date: driver?.date_dernier_accident ?? '',
      corporel: OUI_NON.get(driver?.corporel_dommage) ?? '',
      corporelType: driver?.corporel_dommage_type ?? '',
      materiel: OUI_NON.get(driver?.materiel_dommage) ?? '',
      materielType: driver?.materiel_dommage_type ?? '',
    },
  };
}

// =============================================================================
// CONTRÔLES
// =============================================================================

interface Contexte {
  /** Date enregistrée : la changer demande un motif s'il y a des examens. */
  naissance: string;
  aDesExamens: boolean;
  /** Le permis et les accidents font partie de ce qu'on enregistre. */
  conduite: boolean;
}

const TELEPHONE_INVALIDE = 'Numéro invalide : 9 chiffres, ex. 77 123 45 67.';

export const schemaIdentite = (contexte: () => Contexte) =>
  champs.superRefine((saisie, ctx) => {
    const { naissance, aDesExamens, conduite } = contexte();
    const aujourdhui = dayjs().format('YYYY-MM-DD');
    const refuser = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

    if (!saisie.nom.trim()) refuser(['nom'], 'Écrivez le nom.');
    if (!saisie.prenom.trim()) refuser(['prenom'], 'Écrivez le prénom.');
    if (!saisie.naissance) {
      refuser(['naissance'], 'Écrivez une date valide (JJ/MM/AAAA).');
    } else if (saisie.naissance > aujourdhui) {
      refuser(
        ['naissance'],
        "La date de naissance ne peut pas être après aujourd'hui.",
      );
    }
    if (aDesExamens && saisie.naissance !== naissance) {
      if (!saisie.motif) {
        refuser(['motif'], 'Choisissez le motif du changement de date.');
      } else if (saisie.motif === 'Autre' && !saisie.motifAutre.trim()) {
        refuser(['motifAutre'], 'Précisez le motif.');
      }
    }
    if (saisie.telephone && !isValidPhoneNumber(saisie.telephone)) {
      refuser(['telephone'], TELEPHONE_INVALIDE);
    }
    if (saisie.tuteur && !isValidPhoneNumber(saisie.tuteur)) {
      refuser(['tuteur'], TELEPHONE_INVALIDE);
    }
    if (!conduite) return;

    Object.entries(erreursPermis(saisie.permis, saisie.naissance)).forEach(
      ([champ, message]) => refuser(['permis', champ], message),
    );
    const { nombre, date } = saisie.accidents;
    if (nombre && !/^\d{1,3}$/.test(nombre)) {
      refuser(['accidents', 'nombre'], 'Écrivez un nombre.');
    } else if (date && Number(nombre || 1) === 0) {
      refuser(
        ['accidents', 'nombre'],
        "Zéro accident ne va pas avec une date d'accident.",
      );
    }
    if (date > aujourdhui) {
      refuser(
        ['accidents', 'date'],
        "La date ne peut pas être après aujourd'hui.",
      );
    }
  });

// =============================================================================
// ENREGISTREMENT
// =============================================================================

/** Les entrées de `apres` qui ne sont plus celles de `avant`. */
const changements = <T extends object>(avant: T, apres: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(apres).filter(
      ([cle, valeur]) => avant[cle as keyof T] !== valeur,
    ),
  ) as Partial<T>;

const civilPourApi = (saisie: SaisieIdentite) => ({
  last_name: saisie.nom.trim(),
  name: saisie.prenom.trim(),
  sex: saisie.sexe as Patient['sex'],
  date_naissance_approximative: saisie.approximative,
  phone_number: saisie.telephone,
  guardian_phone_number: saisie.tuteur,
  site: saisie.site,
});

const reponse = (valeur: string) =>
  valeur === 'oui' ? true : valeur === 'non' ? false : null;

const accidentsPourApi = (a: SaisieAccidents): DriverAccidentsInput => ({
  nombre_accidents: a.nombre === '' ? null : Number(a.nombre),
  date_dernier_accident: a.date || null,
  corporel_dommage: reponse(a.corporel),
  // Le type n'a de sens que si le dommage est « oui » : l'API le refuse sinon.
  corporel_dommage_type: ((a.corporel === 'oui' && a.corporelType) ||
    null) as DriverAccidentsInput['corporel_dommage_type'],
  materiel_dommage: reponse(a.materiel),
  materiel_dommage_type: ((a.materiel === 'oui' && a.materielType) ||
    null) as DriverAccidentsInput['materiel_dommage_type'],
});

export type PartieIdentite = 'naissance' | 'civil' | 'permis' | 'accidents';

/** Ce qui est déjà enregistré ; avance à chaque partie acceptée par l'API. */
export interface Acquis {
  saisie: SaisieIdentite;
  driverId: number | null;
}

export class EchecIdentite extends Error {
  constructor(
    readonly partie: PartieIdentite,
    readonly cause: unknown,
    /** Une partie au moins est passée avant l'échec. */
    readonly enPartie: boolean,
  ) {
    super(`Échec de l'enregistrement : ${partie}`);
  }
}

/**
 * L'API n'a pas de route unique pour la fiche entière : chaque partie modifiée
 * part à son tour. `acquis` garde ce qui est passé : après un refus, le second
 * envoi ne rejoue que le reste.
 */
export async function enregistrerIdentite({
  patientId,
  saisie,
  acquis,
  conduite,
}: {
  patientId: number;
  saisie: SaisieIdentite;
  acquis: Acquis;
  conduite: boolean;
}): Promise<void> {
  let passees = 0;
  const envoyer = async (partie: PartieIdentite, envoi: Promise<unknown>) => {
    try {
      await envoi;
      passees += 1;
    } catch (cause) {
      throw new EchecIdentite(partie, cause, passees > 0);
    }
  };
  const garder = (partie: Partial<SaisieIdentite>) => {
    acquis.saisie = { ...acquis.saisie, ...partie };
  };

  if (saisie.naissance !== acquis.saisie.naissance) {
    await envoyer(
      'naissance',
      corrigerNaissance({
        patientId,
        dateDeNaissance: saisie.naissance,
        motif:
          saisie.motif === 'Autre' ? saisie.motifAutre.trim() : saisie.motif,
      }),
    );
    garder({ naissance: saisie.naissance });
  }

  const civil = changements(civilPourApi(acquis.saisie), civilPourApi(saisie));
  if (Object.keys(civil).length > 0) {
    await envoyer('civil', patchPatient({ id: patientId, data: civil }));
    garder({
      ...saisie,
      permis: acquis.saisie.permis,
      accidents: acquis.saisie.accidents,
    });
  }
  if (!conduite) return;

  if (acquis.driverId === null) {
    const donnees: DriverForPatientInput = {
      ...permisPourApi(saisie.permis),
      patient_id: patientId,
    };
    await envoyer(
      'permis',
      createDriverForPatient(donnees).then(({ id }) => {
        acquis.driverId = id;
      }),
    );
    garder({ permis: saisie.permis });
  } else {
    const permis = changements(
      permisPourApi(acquis.saisie.permis),
      permisPourApi(saisie.permis),
    );
    if (Object.keys(permis).length > 0) {
      await envoyer(
        'permis',
        updateDriver({ id: acquis.driverId, data: permis }),
      );
      garder({ permis: saisie.permis });
    }
  }

  const accidents = changements(
    accidentsPourApi(acquis.saisie.accidents),
    accidentsPourApi(saisie.accidents),
  );
  if (acquis.driverId !== null && Object.keys(accidents).length > 0) {
    await envoyer(
      'accidents',
      updateDriverAccidents({ driverId: acquis.driverId, data: accidents }),
    );
    garder({ accidents: saisie.accidents });
  }
}
