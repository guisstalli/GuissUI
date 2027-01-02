import {
  EXAMEN_ADULTE,
  EXAMEN_ENFANT,
} from '../../hooks/__tests__/serveur-examen';
import type {
  ExamenAdultDetailApi,
  ExamenChildDetailApi,
} from '../../types/api-schemas';
import {
  avancementAdulte,
  avancementEnfant,
  type DroitsSaisie,
  etapeOuverte,
  etapesExamen,
} from '../etapes-examen';
import { ecranSuivant } from '../parcours-examen';

const MEDECIN: DroitsSaisie = {
  patient: true,
  technique: true,
  clinique: true,
  conclusion: true,
};
const TECHNICIEN = { ...MEDECIN, clinique: false, conclusion: false };
const ACCUEIL = { ...TECHNICIEN, technique: false };

const lire = (options: Partial<Parameters<typeof etapesExamen>[0]>) =>
  etapesExamen({ droits: MEDECIN, avancement: {}, ...options }).map(
    ({ titre, etat }) => `${titre} : ${etat}`,
  );

describe('étapes selon les droits', () => {
  it('médecin, conducteur : cinq étapes dans l’ordre', () => {
    expect(lire({ conducteur: true, active: 'technical' })).toEqual([
      'Antécédents : À faire',
      'Conduite : À faire',
      'Technique : En cours',
      'Clinique : À faire',
      'Conclusion : À faire',
    ]);
  });

  it('technicien : les mesures, et la clinique de l’adulte en lecture', () => {
    expect(lire({ droits: TECHNICIEN, conducteur: true })).toEqual([
      'Technique : À faire',
      'Clinique : Lecture seule',
      'Conclusion : Réservée',
    ]);
    expect(lire({ droits: TECHNICIEN, enfant: true })).toEqual([
      'Technique : À faire',
      'Clinique : À faire',
      'Compléments : Lecture seule',
      'Conclusion : Réservée',
    ]);
  });

  it('accueil : ni mesures ni clinique, conclusion réservée', () => {
    expect(lire({ droits: ACCUEIL })).toEqual([
      'Antécédents : À faire',
      'Conclusion : Réservée',
    ]);
    expect(lire({ droits: ACCUEIL, conducteur: true })).toEqual([
      'Antécédents : À faire',
      'Conduite : À faire',
      'Conclusion : Aptitude seule',
    ]);
  });

  it('une étape refusée ouvre la première du parcours', () => {
    const etapes = etapesExamen({ droits: TECHNICIEN, avancement: {} });
    expect(etapeOuverte(etapes, 'antecedents')).toBe('technical');
    expect(etapeOuverte(etapes, 'clinical')).toBe('clinical');
  });
});

describe('avancement', () => {
  const examen = EXAMEN_ADULTE as unknown as ExamenAdultDetailApi;

  it('une étape n’est faite que si tout est enregistré', () => {
    expect(avancementAdulte(examen)).toMatchObject({
      technical: 'fait',
      clinical: 'fait',
      experience: 'vide',
    });
    expect(
      avancementAdulte({
        ...examen,
        technical_examen: {
          ...examen.technical_examen!,
          ocular_tension: null,
        },
      }).technical,
    ).toBe('partiel');
  });

  it('un motif consigné couvre une mesure non faite', () => {
    expect(
      avancementAdulte({
        ...examen,
        technical_examen: {
          ...examen.technical_examen!,
          ocular_tension: null,
        },
        mesures_non_faites: { tension: 'Refus' },
      }).technical,
    ).toBe('fait');
  });
});

describe('une valeur annexe entame l’étape sans la finir', () => {
  const ANNEXES = {
    visual_acuity: { parinaud_od: 4 },
    refraction: { dp: 62 },
  };

  it('adulte', () => {
    const technique = (donnees: object) =>
      avancementAdulte({
        ...EXAMEN_ADULTE,
        technical_examen: donnees,
      } as unknown as ExamenAdultDetailApi).technical;
    expect(technique(ANNEXES)).toBe('partiel');
    expect(technique({ ...ANNEXES, ocular_tension: { od: 15 } })).toBe(
      'partiel',
    );
    expect(technique({})).toBe('vide');
  });

  it('enfant', () => {
    expect(
      avancementEnfant({
        ...EXAMEN_ENFANT,
        ...ANNEXES,
      } as unknown as ExamenChildDetailApi).technical,
    ).toBe('partiel');
  });

  it('conducteur : un OCT seul ne remplace pas le champ visuel exigé', () => {
    const clinique = (perimetry: object) =>
      avancementAdulte({
        ...EXAMEN_ADULTE,
        patient: { ...EXAMEN_ADULTE.patient, has_driver: true },
        clinical_examen: { ...EXAMEN_ADULTE.clinical_examen, perimetry },
      } as unknown as ExamenAdultDetailApi).clinical;
    const oct = {
      titre: 'OCT maculaire',
      type_valeur: 'text',
      value: 'Fovéa normale',
    };
    expect(clinique({ examens_additionnels: [oct] })).toBe('partiel');
    expect(clinique({ score_esternmen: 0 })).toBe('fait');
  });
});

describe('avancement chez l’enfant', () => {
  const lireEnfant = (donnees: object) =>
    avancementEnfant({
      ...EXAMEN_ENFANT,
      ...donnees,
    } as unknown as ExamenChildDetailApi);

  it('une étape entamée n’est pas « faite »', () => {
    expect(lireEnfant({ refraction: null }).technical).toBe('partiel');
    expect(
      lireEnfant({ visual_acuity: null, refraction: null }).technical,
    ).toBe('partiel');
    // Un fond d'œil ne remplace pas le reflet, que le protocole exige.
    expect(lireEnfant({}).clinical).toBe('partiel');
    expect(
      lireEnfant({
        clinical_examen: { id: 1, plaintes: { eye_symptom: ['ROUGEUR'] } },
      }).complementary,
    ).toBe('partiel');
  });

  it('faite quand le protocole est rempli, ou couvert par un motif', () => {
    expect(
      lireEnfant({ vision_binoculaire: { reflet_pupillaire: 'rouge' } }),
    ).toMatchObject({
      technical: 'fait',
      clinical: 'fait',
      complementary: 'fait',
    });
    expect(
      lireEnfant({
        refraction: null,
        clinical_examen: null,
        mesures_non_faites: {
          refraction: 'Refus',
          reflet: 'Refus',
          biomicroscopie: 'Non examinable',
        },
      }),
    ).toMatchObject({
      technical: 'fait',
      clinical: 'fait',
      complementary: 'fait',
    });
  });

  it('rien de saisi : rien d’entamé', () => {
    expect(
      lireEnfant({
        visual_acuity: null,
        refraction: null,
        ocular_tension: null,
        pachymetry: null,
        vision_binoculaire: null,
        reflet_pupillaire: null,
        fo: null,
        clinical_examen: null,
      }),
    ).toEqual({
      technical: 'vide',
      clinical: 'vide',
      complementary: 'vide',
      conclusion: 'vide',
    });
  });
});

describe('ecranSuivant', () => {
  const parcours = (droits: DroitsSaisie, conducteur = false) => {
    const etapes = etapesExamen({ droits, conducteur, avancement: {} });
    const ecrans = [];
    let ecran = ecranSuivant(etapes, { section: 'antecedents' });
    while (ecran) {
      ecrans.push(ecran.sub ?? ecran.section);
      ecran = ecranSuivant(etapes, ecran);
    }
    return ecrans;
  };

  it('enchaîne tout le parcours du médecin', () => {
    expect(parcours(MEDECIN, true)).toEqual([
      'experience',
      'acuity',
      'refraction',
      'tension',
      'plaintes',
      'biomicroscopy',
      'biomicroscopy_post',
      'perimetry',
      'conclusion',
    ]);
  });

  it('le technicien finit sur la tension, l’accueil sur la conduite', () => {
    const technicien = etapesExamen({ droits: TECHNICIEN, avancement: {} });
    const tension = { section: 'technical', sub: 'tension' } as const;
    expect(ecranSuivant(technicien, tension)).toBeNull();
    // En lecture, il peut continuer vers la clinique.
    expect(ecranSuivant(technicien, tension, { enLecture: true })).toEqual({
      section: 'clinical',
      sub: 'plaintes',
    });
    expect(parcours(ACCUEIL, true)).toEqual(['experience']);
    expect(parcours(ACCUEIL)).toEqual([]);
  });
});
