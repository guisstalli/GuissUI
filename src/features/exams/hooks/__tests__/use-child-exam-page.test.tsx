import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

import { useChildExamPage } from '../use-child-exam-page';

import {
  creerEnveloppe,
  EXAMEN_ENFANT,
  installerServeur,
} from './serveur-examen';

vi.mock('next/navigation', () => {
  const routeur = { push: vi.fn(), replace: vi.fn() };
  return {
    useParams: () => ({ id: '20' }),
    useRouter: () => routeur,
    usePathname: () => '/exams/child/20',
    useSearchParams: () => new URLSearchParams(),
  };
});

vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { id: '7', role: 'DOCTEUR' } }),
}));

const relecture = vi.hoisted(() => ({ valeur: {} as Record<string, unknown> }));
vi.mock('@/components/ui/dictation/use-dictee-relecture-payload', () => ({
  useDicteeRelecturePayload: () => relecture.valeur,
}));

async function ouvrir(
  options: { avecVersion?: boolean; examen?: Record<string, unknown> } = {},
) {
  const serveur = installerServeur({
    type: 'enfants',
    examen: options.examen ?? EXAMEN_ENFANT,
    avecVersion: options.avecVersion,
  });
  const { queryClient, wrapper } = creerEnveloppe();
  const view = renderHook(() => useChildExamPage(), { wrapper });
  await waitFor(() => expect(view.result.current.examData).toBeDefined());
  const page = () => view.result.current;
  return {
    ...view,
    queryClient,
    serveur,
    page,
    lire: (champ: string) => page().form.getValues(champ as never) as unknown,
    taper: (champ: string, valeur: unknown) =>
      act(() => {
        page().form.setValue(champ as never, valeur as never);
      }),
    recharger: () =>
      act(async () => {
        await queryClient.refetchQueries({
          queryKey: ['exams', 'child', 20],
          exact: true,
        });
        await new Promise((resolve) => setTimeout(resolve, 0));
      }),
    chemins: () => serveur.envois.map((e) => e.chemin.split('/').at(-2)),
  };
}

beforeEach(() => {
  relecture.valeur = {};
  window.sessionStorage.clear();
  window.localStorage.clear();
});

describe('examen enfant : saisie conservée et envois réduits', () => {
  it("garde la conclusion en cours quand on enregistre la partie technique, et n'envoie que le bloc modifié", async () => {
    const view = await ouvrir();
    view.taper('conclusion.observation', 'En cours');
    view.taper('ocularTension.od', 18);

    await act(() => view.page().handleSaveTechnical());
    await view.recharger();

    expect(view.serveur.envois).toEqual([
      expect.objectContaining({
        ifMatch: 'v1',
        corps: { ocular_tension: { od: 18, og: 15 } },
      }),
    ]);
    expect(view.lire('conclusion.observation')).toBe('En cours');
  });

  it('garde la latéralité du reflet anormal, sans second appel inutile', async () => {
    const view = await ouvrir();
    view.taper('visionBinoculaire.pupillary_reflex', 'leucocorie');
    view.taper('visionBinoculaire.pupillary_reflex_laterality', 'od');
    view.taper('visionBinoculaire.pupillary_reflex_detail', 'Reflet blanc');

    await act(() => view.page().handleSaveClinical());

    expect(view.chemins()).toEqual(['technical']);
    expect(view.serveur.envois[0].corps).toEqual({
      vision_binoculaire: expect.objectContaining({
        reflet_pupillaire: 'leucocorie',
        reflet_lateralite: 'od',
        reflet_pupillaire_detail: 'Reflet blanc',
      }),
    });
  });

  // Le champ à préciser est resté vide : seule la réponse a changé.
  it.each([
    [
      'visionBinoculaire.pupillary_reflex',
      'leucocorie',
      'visionBinoculaire.pupillary_reflex_laterality',
    ],
    [
      'visionBinoculaire.pupillary_reflex',
      'anormal',
      'visionBinoculaire.pupillary_reflex_detail',
    ],
    [
      'visionBinoculaire.hirschberg_type',
      'esotropie',
      'visionBinoculaire.hirschberg_detail',
    ],
    [
      'visionBinoculaire.cover_test_vl_type',
      'tropie',
      'visionBinoculaire.cover_test_vl_direction',
    ],
    [
      'visionBinoculaire.cover_test_vp_type',
      'phorie',
      'visionBinoculaire.cover_test_vp_direction',
    ],
    ['clinicalCheck.fond_oeil', 'anormal', 'clinicalCheck.fo_detail'],
    [
      'clinicalCheck.reflet_pupillaire',
      'anormal',
      'clinicalCheck.reflet_pupillaire_detail',
    ],
  ])(
    '%s « %s » sans sa précision : rien ne part, le champ est montré',
    async (champ, valeur, precision) => {
      const view = await ouvrir({
        examen: {
          ...EXAMEN_ENFANT,
          vision_binoculaire: { id: 1 },
          reflet_pupillaire: null,
          reflet_pupillaire_detail: null,
          fo: null,
          fo_detail: null,
        },
      });
      view.taper(champ, valeur);

      await act(() => view.page().handleSaveClinical());

      expect(view.serveur.envois).toEqual([]);
      expect(
        view.page().form.getFieldState(precision as never).error,
      ).toBeDefined();
    },
  );

  it('un reflet rouge vide la latéralité et la précision du dossier', async () => {
    const view = await ouvrir();
    view.taper('visionBinoculaire.pupillary_reflex', 'rouge');
    await act(() => view.page().handleSaveClinical());
    expect(view.serveur.envois[0].corps.vision_binoculaire).toMatchObject({
      reflet_pupillaire: 'rouge',
      reflet_lateralite: null,
      reflet_pupillaire_detail: null,
    });
  });

  it('un reflet retiré part à null : il ne reste pas dans le dossier', async () => {
    const view = await ouvrir({
      examen: {
        ...EXAMEN_ENFANT,
        vision_binoculaire: { reflet_pupillaire: 'rouge' },
      },
    });
    view.taper('visionBinoculaire.pupillary_reflex', null);
    await act(() => view.page().handleSaveClinical());
    expect(view.serveur.envois[0].corps.vision_binoculaire).toMatchObject({
      reflet_pupillaire: null,
    });
  });

  it.each([
    ['technique', 'handleSaveTechnical'],
    ['clinique', 'handleSaveClinical'],
    ['complémentaire', 'handleSaveComplementary'],
  ] as const)(
    'rouvrir puis enregistrer le volet %s sans rien changer n’envoie rien et laisse continuer',
    async (_, enregistrer) => {
      const view = await ouvrir();
      let fait = false;
      await act(async () => {
        fait = await view.page()[enregistrer]();
      });
      expect(fait).toBe(true);
      expect(view.serveur.envois).toEqual([]);
    },
  );

  it('sans version (ancienne API), rouvrir puis enregistrer renvoie les mêmes valeurs', async () => {
    const view = await ouvrir({
      avecVersion: false,
      examen: {
        ...EXAMEN_ENFANT,
        vision_binoculaire: {
          hirschberg_type: 'esotropie',
          hirschberg_detail: 'iris',
          reflet_pupillaire: 'leucocorie',
          reflet_lateralite: 'od',
          reflet_pupillaire_detail: 'Reflet blanc',
        },
        reflet_pupillaire: 'anormal',
        reflet_pupillaire_detail: 'Reflet blanc',
      },
    });
    await act(() => view.page().handleSaveClinical());
    expect(view.serveur.envois).toHaveLength(1);
    expect(view.serveur.envois[0].corps).toMatchObject({
      vision_binoculaire: {
        hirschberg_type: 'esotropie',
        hirschberg_detail: 'iris',
        reflet_pupillaire: 'leucocorie',
        reflet_lateralite: 'od',
        reflet_pupillaire_detail: 'Reflet blanc',
      },
      reflet_pupillaire: 'anormal',
      reflet_pupillaire_detail: 'Reflet blanc',
      fo: 'normal',
      fo_detail: null,
    });
  });

  it('rend faux quand le serveur refuse : l’écran ne passe pas à la suite', async () => {
    const view = await ouvrir();
    view.taper('ocularTension.od', 18);
    view.serveur.echouerUneFois(() =>
      HttpResponse.json({ detail: 'Refus' }, { status: 400 }),
    );
    let fait = true;
    await act(async () => {
      fait = await view.page().handleSaveTechnical();
    });
    expect(fait).toBe(false);
  });

  describe('dictée non relue', () => {
    beforeEach(() => {
      relecture.valeur = { dictee_non_relue: ['enfant.fond_oeil_detail'] };
    });

    it('le second appel part avec la version rendue par le premier, sans toucher au volet', async () => {
      const view = await ouvrir();
      view.taper('visionBinoculaire.hirschberg_type', 'esotropie');
      view.taper('visionBinoculaire.hirschberg_detail', 'iris');

      await act(() => view.page().handleSaveClinical());

      expect(view.chemins()).toEqual(['technical', 'clinical']);
      expect(view.serveur.envois.map((e) => e.ifMatch)).toEqual(['v1', 'v2']);
      expect(view.serveur.envois[1].corps).toMatchObject({
        simplified_clinical_exam: true,
      });
      expect(view.serveur.examen().clinical_examen).not.toBeNull();
    });

    it('le technicien, qui n’a pas l’adresse clinique, n’est pas retenu sur l’écran', async () => {
      server.use(
        http.get(`${env.API_URL}/users/me/capabilities/`, () =>
          HttpResponse.json({
            capabilities: ['patients.write', 'exams.technical.write'],
          }),
        ),
      );
      const view = await ouvrir();
      await waitFor(() => expect(view.queryClient.isFetching()).toBe(0));
      view.taper('visionBinoculaire.hirschberg_type', 'esotropie');
      view.taper('visionBinoculaire.hirschberg_detail', 'iris');
      let fait = false;
      await act(async () => {
        fait = await view.page().handleSaveClinical();
      });
      expect(fait).toBe(true);
      expect(view.chemins()).toEqual(['technical']);
    });

    it('sans volet clinique, le second appel n’en crée pas', async () => {
      const view = await ouvrir({
        examen: {
          ...EXAMEN_ENFANT,
          simplified_clinical_exam: false,
          clinical_examen: null,
        },
      });
      await act(() => view.page().handleSaveClinical());
      expect(view.serveur.envois.at(-1)?.corps).toMatchObject({
        simplified_clinical_exam: false,
      });
    });
  });

  it("n'envoie que le segment modifié du volet complémentaire", async () => {
    const view = await ouvrir();
    view.taper('og.bp_sg_posterieur.cd', 0.4);
    await act(() => view.page().handleSaveComplementary());
    expect(Object.keys(view.serveur.envois[0].corps)).toEqual([
      'simplified_clinical_exam',
      'biomicro_post_og',
    ]);
  });

  it("un examen complémentaire vierge n'écrit que ce qui a été saisi", async () => {
    const view = await ouvrir({
      examen: { ...EXAMEN_ENFANT, clinical_examen: null },
    });
    view.taper('plaintes.eye_symptom', ['AUCUN']);
    await act(() => view.page().handleSaveComplementary());
    expect(Object.keys(view.serveur.envois[0].corps)).toEqual([
      'simplified_clinical_exam',
      'plaintes',
    ]);
  });

  it('enregistre toujours la conclusion demandée', async () => {
    const view = await ouvrir();
    await act(() => view.page().handleSaveConclusion());
    expect(view.serveur.envois[0].corps).toHaveProperty('conclusion');
  });
});

describe('examen enfant : conclusion toujours là', () => {
  const SANS_VOLET = {
    ...EXAMEN_ENFANT,
    simplified_clinical_exam: false,
    clinical_examen: null,
  };

  it('une conclusion s’enregistre sur un examen sans volet clinique', async () => {
    const view = await ouvrir({ examen: SANS_VOLET });
    view.taper('conclusion.observation', 'Contrôle');
    await act(() => view.page().handleSaveConclusion());
    expect(view.chemins()).toEqual(['clinical']);
    expect(view.serveur.envois[0].corps).toMatchObject({
      simplified_clinical_exam: true,
      conclusion: { observation: 'Contrôle' },
    });
  });

  it('un brouillon de conclusion se reprend sur un examen sans volet clinique', async () => {
    const premiere = await ouvrir({ examen: SANS_VOLET });
    premiere.taper('conclusion.observation', 'Brouillon');
    premiere.unmount();

    const view = await ouvrir({ examen: SANS_VOLET });
    await waitFor(() =>
      expect(view.page().saisie.brouillonPropose).not.toBeNull(),
    );
    act(() => {
      view.page().saisie.reprendreBrouillon();
    });
    expect(view.lire('conclusion.observation')).toBe('Brouillon');
  });

  it('terminer enregistre la conclusion écrite, puis termine', async () => {
    const view = await ouvrir();
    view.taper('conclusion.cat', 'Lunettes');
    await act(async () => {
      await view.page().terminer();
    });
    expect(view.chemins()).toEqual(['clinical', 'complete']);
  });

  it('terminer sans rien changer ne renvoie pas la conclusion', async () => {
    const view = await ouvrir();
    await act(async () => {
      await view.page().terminer({ motifs: { tension: 'Enfant agité' } });
    });
    expect(view.chemins()).toEqual(['complete']);
    expect(view.serveur.envois[0].corps).toMatchObject({
      mesures_non_faites: { tension: 'Enfant agité' },
    });
  });
});
