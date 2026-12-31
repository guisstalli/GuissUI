import { act, renderHook, waitFor } from '@testing-library/react';
import { HttpResponse } from 'msw';

import { useNotifications } from '@/components/ui/notifications';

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

const messages = () =>
  useNotifications
    .getState()
    .notifications.map((n) => `${n.title} ${n.message ?? ''}`)
    .join(' | ');

beforeEach(() => {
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

  it('un reflet rouge part sans latéralité ni précision', async () => {
    const view = await ouvrir();
    view.taper('visionBinoculaire.pupillary_reflex', 'rouge');
    await act(() => view.page().handleSaveClinical());
    const envoye = view.serveur.envois[0].corps.vision_binoculaire;
    expect(envoye).toMatchObject({ reflet_pupillaire: 'rouge' });
    expect(envoye).not.toHaveProperty('reflet_lateralite');
  });

  it('le second appel part avec la version rendue par le premier', async () => {
    const view = await ouvrir({
      examen: {
        ...EXAMEN_ENFANT,
        simplified_clinical_exam: false,
        clinical_examen: null,
      },
    });
    await act(() => view.page().handleToggleSimplifiedClinicalExam(true));
    view.taper('visionBinoculaire.hirschberg_type', 'esotropie');
    view.taper('visionBinoculaire.hirschberg_detail', 'iris');
    // Un rechargement ne défait pas le bouton qui n'est pas encore enregistré.
    await view.recharger();
    expect(view.page().simplifiedClinicalExam).toBe(true);

    await act(() => view.page().handleSaveClinical());

    expect(view.chemins()).toEqual(['technical', 'clinical']);
    expect(view.serveur.envois.map((e) => e.ifMatch)).toEqual(['v1', 'v2']);
    expect(view.serveur.envois[1].corps).toEqual({
      simplified_clinical_exam: true,
    });
    expect(view.page().saisie.estModifie()).toBe(false);
  });

  it('ancienne API : les deux appels complets, sans If-Match', async () => {
    const view = await ouvrir({ avecVersion: false });
    view.taper('visionBinoculaire.hirschberg_type', 'esotropie');
    view.taper('visionBinoculaire.hirschberg_detail', 'iris');
    await act(() => view.page().handleSaveClinical());
    expect(view.chemins()).toEqual(['technical', 'clinical']);
    expect(view.serveur.envois.map((e) => e.ifMatch)).toEqual([null, null]);
    expect(view.serveur.envois[0].corps).toHaveProperty('fo');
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

  it('un examen complémentaire vierge ne garde que ce qui a été affiché', async () => {
    const view = await ouvrir({
      examen: { ...EXAMEN_ENFANT, clinical_examen: null },
    });
    act(() => view.page().saisie.marquerVu('plaintes'));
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

describe('examen enfant : désactivation du volet allégé', () => {
  it('efface le volet et ne le compte plus comme saisie en cours', async () => {
    const view = await ouvrir();
    await act(() => view.page().handleToggleSimplifiedClinicalExam(false));
    expect(view.serveur.examen().clinical_examen).toBeNull();
    expect(view.page().simplifiedClinicalExam).toBe(false);
    expect(view.page().saisie.estModifie()).toBe(false);
  });

  it("n'efface pas un volet qu'un autre vient de modifier", async () => {
    const view = await ouvrir();
    view.serveur.ecrireAilleurs({
      clinical_examen: { conclusion: { observation: 'Ajout du médecin' } },
    });
    await act(() => view.page().handleToggleSimplifiedClinicalExam(false));

    expect(view.serveur.envois).toHaveLength(1);
    expect(view.serveur.examen().clinical_examen).not.toBeNull();
    expect(view.page().simplifiedClinicalExam).toBe(true);
    expect(view.lire('conclusion.observation')).toBe('Ajout du médecin');
    expect(messages()).toContain("Rien n'a été enregistré");
  });

  it('remet le bouton en place si le serveur refuse', async () => {
    const view = await ouvrir();
    view.serveur.echouerUneFois(() =>
      HttpResponse.json({ detail: 'Refus' }, { status: 400 }),
    );
    await act(() => view.page().handleToggleSimplifiedClinicalExam(false));
    expect(view.page().simplifiedClinicalExam).toBe(true);
  });
});

describe('examen enfant : brouillon', () => {
  it('reprendre un brouillon du volet allégé réactive ce volet', async () => {
    const ferme = {
      ...EXAMEN_ENFANT,
      simplified_clinical_exam: false,
      clinical_examen: null,
    };
    const premiere = await ouvrir({ examen: ferme });
    await act(() => premiere.page().handleToggleSimplifiedClinicalExam(true));
    premiere.taper('conclusion.observation', 'Brouillon');
    premiere.unmount();

    const view = await ouvrir({ examen: ferme });
    await waitFor(() =>
      expect(view.page().saisie.brouillonPropose).not.toBeNull(),
    );
    act(() => {
      view.page().saisie.reprendreBrouillon();
    });
    expect(view.page().simplifiedClinicalExam).toBe(true);
    expect(view.lire('conclusion.observation')).toBe('Brouillon');
  });
});
