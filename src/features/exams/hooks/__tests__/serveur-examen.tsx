import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';

import { server } from '@/testing/mocks/server';

/**
 * Faux serveur d'examen à état, fidèle au contrat commun : seuls les blocs
 * présents sont écrits, `version` change à chaque écriture, `If-Match` périmé
 * donne 409 `examen_modifie` sans rien écrire. `avecVersion: false` = ancienne API.
 */
const API = 'http://localhost:8000/depistage/examens';

type Objet = Record<string, unknown>;

export interface EnvoiRecu {
  corps: Objet;
  ifMatch: string | null;
  chemin: string;
}

const fusionProfonde = (cible: Objet, source: Objet): Objet =>
  Object.entries(source).reduce<Objet>((acc, [cle, valeur]) => {
    const estObjet =
      valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);
    return {
      ...acc,
      [cle]: estObjet
        ? fusionProfonde((acc[cle] as Objet | null) ?? {}, valeur as Objet)
        : valeur,
    };
  }, cible);

const VOLET_CLINIQUE_ENFANT: Record<string, string[]> = {
  biomicro_ant_od: ['od', 'bp_sg_anterieur'],
  biomicro_post_od: ['od', 'bp_sg_posterieur'],
  biomicro_ant_og: ['og', 'bp_sg_anterieur'],
  biomicro_post_og: ['og', 'bp_sg_posterieur'],
};

function appliquerCliniqueEnfant(examen: Objet, corps: Objet): Objet {
  const { simplified_clinical_exam: simplifie, ...blocs } = corps;
  if (simplifie === false) {
    return {
      ...examen,
      simplified_clinical_exam: false,
      clinical_examen: null,
    };
  }
  const clinique = Object.entries(blocs).reduce<Objet>(
    (acc, [cle, valeur]) => {
      const chemin = VOLET_CLINIQUE_ENFANT[cle];
      return fusionProfonde(
        acc,
        chemin ? { [chemin[0]]: { [chemin[1]]: valeur } } : { [cle]: valeur },
      );
    },
    (examen.clinical_examen as Objet | null) ?? {},
  );
  return {
    ...examen,
    simplified_clinical_exam: true,
    clinical_examen: clinique,
  };
}

export function installerServeur({
  type,
  examen: initial,
  avecVersion = true,
}: {
  type: 'adultes' | 'enfants';
  examen: Objet;
  avecVersion?: boolean;
}) {
  let numero = 1;
  let examen = initial;
  const envois: EnvoiRecu[] = [];
  let attente: Promise<void> | null = null;
  let lectures = 0;
  let prochaineErreur: (() => Response) | null = null;

  const version = () => `v${numero}`;
  const reponse = () => ({
    ...examen,
    ...(avecVersion && { version: version() }),
  });

  const ecrire =
    (appliquer: (e: Objet, corps: Objet) => Objet) =>
    async ({ request }: { request: Request }) => {
      const corps = (await request.json()) as Objet;
      const ifMatch = request.headers.get('If-Match');
      envois.push({ corps, ifMatch, chemin: new URL(request.url).pathname });
      if (attente) await attente;
      if (prochaineErreur) {
        const erreur = prochaineErreur();
        prochaineErreur = null;
        return erreur;
      }
      if (avecVersion && ifMatch !== null && ifMatch !== version()) {
        return HttpResponse.json(
          {
            code: 'examen_modifie',
            detail: 'Cet examen a été modifié entre-temps.',
            version: version(),
          },
          { status: 409 },
        );
      }
      examen = appliquer(examen, corps);
      numero += 1;
      // L'API adulte enveloppe la réponse des écritures par volet.
      const enveloppee = new URL(request.url).pathname.includes('/add-');
      return HttpResponse.json(
        enveloppee ? { examen: reponse(), completion_status: {} } : reponse(),
      );
    };

  const base = `${API}/${type}/:id`;
  server.use(
    http.get(`${base}/`, () => {
      lectures += 1;
      return HttpResponse.json(reponse());
    }),
    http.post(
      `${base}/add-technical/`,
      ecrire((e, corps) => fusionProfonde(e, { technical_examen: corps })),
    ),
    http.post(
      `${base}/add-clinical/`,
      ecrire((e, corps) =>
        fusionProfonde(e, { clinical_examen: { id: 77, ...corps } }),
      ),
    ),
    http.put(
      `${base}/technical/`,
      ecrire((e, corps) => fusionProfonde(e, corps)),
    ),
    http.put(`${base}/clinical/`, ecrire(appliquerCliniqueEnfant)),
    http.post(
      `${base}/complete/`,
      ecrire((e) => ({ ...e, is_completed: true })),
    ),
    http.get(
      'http://localhost:8000/depistage/clinical-examens/:id/attachments/',
      () => HttpResponse.json([]),
    ),
  );

  return {
    envois,
    version,
    examen: () => examen,
    lectures: () => lectures,
    /** Un AUTRE utilisateur écrit sur l'examen. */
    ecrireAilleurs(modification: Objet) {
      examen = fusionProfonde(examen, modification);
      numero += 1;
    },
    /** Retient les réponses d'écriture jusqu'à l'appel de la fonction rendue. */
    retenir() {
      let liberer = () => {};
      attente = new Promise<void>((resolve) => {
        liberer = () => {
          attente = null;
          resolve();
        };
      });
      return () => liberer();
    },
    echouerUneFois(construire: () => Response) {
      prochaineErreur = construire;
    },
  };
}

export const PATIENT = {
  id: 2,
  numero_identifiant: 'P002',
  last_name: 'Essai',
  name: 'Fictif',
  full_name: 'Fictif Essai',
  age: 40,
  sex: 'H',
  is_adult: true,
  phone_number: null,
  created: '2024-01-01T00:00:00Z',
};

export const EXAMEN_ADULTE = {
  id: 10,
  numero_examen: 'EX-TEST-1',
  patient: PATIENT,
  is_completed: false,
  created: '2024-01-01T00:00:00Z',
  modified: '2024-01-01T00:00:00Z',
  technical_examen: {
    visual_acuity: { avsc_od: '0.800', avsc_og: '0.900', correction: false },
    refraction: { od_s: '1.000', correction_prescrite: false },
    ocular_tension: { od: '14', og: '15' },
    pachymetry: { od: '540', og: '545' },
  },
  clinical_examen: {
    id: 77,
    plaintes: { eye_symptom: ['BAV'] },
    perimetry: { pbo: ['NORMAL'] },
    od: {
      bp_sg_anterieur: { segment: 'NORMAL' },
      bp_sg_posterieur: { segment: 'NORMAL' },
    },
    og: {
      bp_sg_anterieur: { segment: 'NORMAL' },
      bp_sg_posterieur: { segment: 'NORMAL' },
    },
    conclusion: {
      vision: 'compatible',
      observation: 'RAS',
      diagnostic_cim_11: [],
    },
  },
};

export const EXAMEN_ENFANT = {
  id: 20,
  numero_examen: 'EX-TEST-2',
  patient: { ...PATIENT, age: 7, is_adult: false },
  is_completed: false,
  created: '2024-01-01T00:00:00Z',
  modified: '2024-01-01T00:00:00Z',
  simplified_clinical_exam: true,
  visual_acuity: EXAMEN_ADULTE.technical_examen.visual_acuity,
  refraction: EXAMEN_ADULTE.technical_examen.refraction,
  ocular_tension: EXAMEN_ADULTE.technical_examen.ocular_tension,
  pachymetry: EXAMEN_ADULTE.technical_examen.pachymetry,
  vision_binoculaire: { hirschberg_type: 'orthotropie' },
  reflet_pupillaire: 'normal',
  reflet_pupillaire_detail: null,
  fo: 'normal',
  fo_detail: null,
  clinical_examen: EXAMEN_ADULTE.clinical_examen,
};

export function creerEnveloppe() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 60_000 },
      mutations: { retry: false },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}
