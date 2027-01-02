import { act, renderHook, waitFor } from '@testing-library/react';
import { HttpResponse } from 'msw';

import { useNotifications } from '@/components/ui/notifications';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

import { useAdultExamPage } from '../use-adult-exam-page';

import {
  creerEnveloppe,
  EXAMEN_ADULTE,
  installerServeur,
} from './serveur-examen';

const routeur = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '10' }),
  useRouter: () => routeur,
  usePathname: () => '/exams/adult/10',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { id: '7', role: 'DOCTEUR' } }),
}));

const CLE_EXAMEN = ['exams', 'adult', 10];
const CLE_BROUILLON = 'guiss.brouillon.examen.adulte.10.7';

async function ouvrir(
  options: { avecVersion?: boolean; examen?: Record<string, unknown> } = {},
) {
  const serveur = installerServeur({
    type: 'adultes',
    examen: options.examen ?? EXAMEN_ADULTE,
    avecVersion: options.avecVersion,
  });
  const { queryClient, wrapper } = creerEnveloppe();
  const view = renderHook(() => useAdultExamPage(), { wrapper });
  await waitFor(() => expect(view.result.current.examData).toBeDefined());
  const lire = (champ: string) =>
    view.result.current.form.getValues(champ as never) as unknown;
  const taper = (champ: string, valeur: unknown) =>
    act(() => {
      view.result.current.form.setValue(champ as never, valeur as never);
    });
  const recharger = () =>
    act(async () => {
      await queryClient.refetchQueries({ queryKey: CLE_EXAMEN, exact: true });
      // TanStack Query prévient les composants au tour de boucle suivant.
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  const enregistrer = (section: 'technical' | 'clinical' | 'conclusion') =>
    act(async () => {
      await view.result.current.handleSaveSection(section);
    });
  return { ...view, serveur, queryClient, lire, taper, recharger, enregistrer };
}

const messages = () =>
  useNotifications
    .getState()
    .notifications.map((n) => `${n.title} ${n.message ?? ''}`)
    .join(' | ');

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe('A. le rechargement ne perd rien de ce qui est tapé', () => {
  it('garde la saisie du volet clinique quand on enregistre le volet technique', async () => {
    const page = await ouvrir();
    page.taper('conclusion.observation', 'Texte non enregistré');
    page.taper('visualAcuity.avsc_od', 0.5);

    await page.enregistrer('technical');
    await waitFor(() => expect(page.serveur.lectures()).toBeGreaterThan(1));
    await page.recharger();

    expect(page.lire('conclusion.observation')).toBe('Texte non enregistré');
    expect(page.lire('visualAcuity.avsc_od')).toBe(0.5);
  });

  it('garde la saisie et met à jour les champs non modifiés au rechargement', async () => {
    const page = await ouvrir();
    page.taper('conclusion.observation', 'En cours');
    page.serveur.ecrireAilleurs({
      technical_examen: { ocular_tension: { od: '21' } },
    });

    await page.recharger();

    expect(page.lire('conclusion.observation')).toBe('En cours');
    expect(page.lire('ocularTension.od')).toBe(21);
  });

  it("garde ce qui est tapé PENDANT l'envoi", async () => {
    const page = await ouvrir();
    page.taper('visualAcuity.avsc_od', 0.5);
    const liberer = page.serveur.retenir();

    let envoi: unknown;
    act(() => {
      envoi = page.result.current.handleSaveSection('technical');
    });
    await waitFor(() => expect(page.serveur.envois).toHaveLength(1));
    page.taper('visualAcuity.avsc_od', 0.6);
    page.taper('visualAcuity.avsc_og', 0.7);
    await act(async () => {
      liberer();
      await envoi;
    });
    await page.recharger();

    expect(page.lire('visualAcuity.avsc_od')).toBe(0.6);
    expect(page.lire('visualAcuity.avsc_og')).toBe(0.7);
    expect(page.result.current.saisie.conflits).toEqual([]);
  });
});

describe('B. blocs modifiés et version', () => {
  it("n'envoie que le bloc modifié, avec If-Match", async () => {
    const page = await ouvrir();
    page.taper('ocularTension.od', 18);

    await page.enregistrer('technical');

    expect(page.serveur.envois).toEqual([
      expect.objectContaining({
        ifMatch: 'v1',
        corps: { ocular_tension: { od: 18, og: 15 } },
      }),
    ]);
  });

  it("n'envoie qu'un segment d'un seul œil", async () => {
    const page = await ouvrir();
    page.taper('od.bp_sg_posterieur.cd', 0.4);

    await page.enregistrer('clinical');

    expect(Object.keys(page.serveur.envois[0].corps)).toEqual(['od']);
    expect(Object.keys(page.serveur.envois[0].corps.od as object)).toEqual([
      'bp_sg_posterieur',
    ]);
  });

  it('ouvre un volet clinique vide pour joindre un fichier, sans rien affirmer', async () => {
    const page = await ouvrir({
      examen: { ...EXAMEN_ADULTE, clinical_examen: null },
    });
    page.taper('plaintes.autre', 'En cours');
    let volet: number | null = null;
    await act(async () => {
      volet = await page.result.current.ouvrirClinique();
    });

    expect(volet).toEqual(expect.any(Number));
    expect(page.serveur.envois).toEqual([
      expect.objectContaining({ ifMatch: 'v1', corps: {} }),
    ]);
    expect(page.lire('plaintes.autre')).toBe('En cours');

    await page.enregistrer('clinical');
    expect(page.serveur.envois[1].ifMatch).toBe('v2');
  });

  it('enregistre deux fois de suite avec la nouvelle version, sans attendre le rechargement', async () => {
    const page = await ouvrir();
    page.taper('ocularTension.od', 18);
    page.taper('plaintes.autre', 'Gêne');

    await act(async () => {
      await Promise.all([
        page.result.current.handleSaveSection('technical'),
        page.result.current.handleSaveSection('clinical'),
      ]);
    });

    expect(page.serveur.envois.map((e) => e.ifMatch)).toEqual(['v1', 'v2']);
    expect(messages()).not.toMatch(/modifié/i);
  });

  it('sans modification, ne contacte pas le serveur et laisse continuer', async () => {
    const page = await ouvrir();
    let suite = false;
    await act(async () => {
      suite = await page.result.current.handleSaveSection('technical');
    });
    expect(suite).toBe(true);
    expect(page.serveur.envois).toHaveLength(0);
    expect(messages()).toBe('');
  });

  it("une erreur sur l'écran ouvert bloque, se lit en bas de l'écran et s'efface une fois corrigée", async () => {
    const page = await ouvrir();
    page.taper('ocularTension.od', 0);
    let suite = true;
    await act(async () => {
      suite = await page.result.current.handleSaveSection('technical', [
        'ocularTension',
        'pachymetry',
      ]);
    });
    expect(suite).toBe(false);
    expect(page.serveur.envois).toHaveLength(0);
    expect(page.result.current.retour?.texte).toBe(
      'Corrigez ou complétez ce qui est en rouge.',
    );

    page.taper('ocularTension.od', 16);
    await waitFor(() => expect(page.result.current.retour).toBeNull());
  });

  it("une acuité refusée pour un champ de l'écran Réfraction dit où aller", async () => {
    const page = await ouvrir();
    page.taper('visualAcuity.correction', true);
    page.taper('visualAcuity.avsc_od', 7);
    await act(async () => {
      await page.result.current.handleSaveSection('technical', [
        'visualAcuity',
      ]);
    });
    expect(page.serveur.envois).toHaveLength(0);
    expect(page.result.current.retour?.texte).toBe(
      "Complétez d'abord l'acuité avec la nouvelle correction, à l'écran Réfraction.",
    );
  });

  it("une erreur d'un autre écran n'empêche pas d'enregistrer celui-ci, et elle est nommée", async () => {
    const page = await ouvrir();
    page.taper('pachymetry.od', 900);
    page.taper('visualAcuity.avsc_od', 7);
    let suite = false;
    await act(async () => {
      suite = await page.result.current.handleSaveSection('technical', [
        'visualAcuity',
      ]);
    });
    expect(suite).toBe(true);
    expect(Object.keys(page.serveur.envois[0].corps)).toEqual([
      'visual_acuity',
    ]);
    expect(page.result.current.retour?.texte).toBe(
      'Reste à corriger : Pachymétrie.',
    );
    expect(page.lire('pachymetry.od')).toBe(900);
  });

  it("un examen ancien s'enregistre sans être jugé sur ses anciennes valeurs", async () => {
    const page = await ouvrir({
      examen: {
        ...EXAMEN_ADULTE,
        technical_examen: {
          ...EXAMEN_ADULTE.technical_examen,
          ocular_tension: { od: '0', og: '15' },
        },
      },
    });
    page.taper('ocularTension.og', 17);
    await page.enregistrer('technical');
    // Le zéro ancien n'est pas jugé, et il repart tel quel.
    expect(page.serveur.envois[0].corps).toEqual({
      ocular_tension: { od: 0, og: 17 },
    });
  });

  it("envoie toujours la conclusion quand on l'enregistre explicitement (validation du médecin)", async () => {
    const page = await ouvrir();
    await page.enregistrer('conclusion');
    expect(Object.keys(page.serveur.envois[0].corps)).toEqual(['conclusion']);
  });

  it("la conclusion seule n'affirme ni symptôme ni examen de l'œil", async () => {
    const page = await ouvrir({
      examen: { ...EXAMEN_ADULTE, clinical_examen: null },
    });
    page.taper('conclusion.observation', 'À revoir');
    await page.enregistrer('conclusion');
    expect(Object.keys(page.serveur.envois[0].corps)).toEqual(['conclusion']);
    expect(page.result.current.sectionStatus.clinical).toEqual({
      plaintes: false,
      biomicroscopy: false,
      perimetry: false,
      attachments: false,
    });
  });

  it("une conclusion commencée ne part pas avec un écran clinique : l'enregistrer la signerait", async () => {
    const page = await ouvrir();
    page.taper('conclusion.cat', 'Surveillance');
    page.taper('plaintes.eye_symptom', ['ROUGEUR']);
    await act(async () => {
      await page.result.current.handleSaveSection('clinical', ['plaintes']);
    });
    expect(page.serveur.envois).toHaveLength(1);
    expect(page.serveur.envois[0].corps).not.toHaveProperty('conclusion');
    // Une plainte non cochée n'a pas été demandée : ce n'est pas un « non ».
    expect(page.serveur.envois[0].corps).toMatchObject({
      plaintes: { eye_symptom: ['ROUGEUR'], diplopie: null, ptosis: null },
    });
    expect(page.lire('conclusion.cat')).toBe('Surveillance');
  });

  it("premier enregistrement du volet : seule la saisie part, rien n'est affirmé pour les autres blocs", async () => {
    const page = await ouvrir({
      examen: { ...EXAMEN_ADULTE, clinical_examen: null },
    });
    page.taper('perimetry.score_esternmen', 5);
    await page.enregistrer('clinical');
    expect(Object.keys(page.serveur.envois[0].corps)).toEqual(['perimetry']);
    expect(page.result.current.sectionStatus.clinical).toMatchObject({
      plaintes: false,
      biomicroscopy: false,
      perimetry: true,
    });
  });

  it('409 sur un autre bloc : recharge, réessaie une fois et prévient', async () => {
    const page = await ouvrir();
    page.taper('ocularTension.od', 18);
    page.serveur.ecrireAilleurs({
      technical_examen: { pachymetry: { od: '600' } },
    });

    await page.enregistrer('technical');

    expect(page.serveur.envois.map((e) => e.ifMatch)).toEqual(['v1', 'v2']);
    expect(page.lire('pachymetry.od')).toBe(600);
    expect(page.lire('ocularTension.od')).toBe(18);
    expect(messages()).toContain('modifié');
    expect(messages()).not.toContain("Impossible d'enregistrer");
    expect(page.result.current.saisie.conflits).toEqual([]);
  });

  it('409 sur le même champ : rien écrit, saisie gardée, choix proposé', async () => {
    const page = await ouvrir();
    page.taper('ocularTension.od', 18);
    page.serveur.ecrireAilleurs({
      technical_examen: { ocular_tension: { od: '22', og: '23' } },
    });

    await page.enregistrer('technical');

    expect(page.serveur.envois).toHaveLength(1);
    expect(page.lire('ocularTension.od')).toBe(18);
    expect(page.lire('ocularTension.og')).toBe(23);
    expect(page.result.current.saisie.conflits).toEqual([
      { bloc: 'ocularTension', champ: 'od', mien: 18, serveur: 22 },
    ]);

    act(() => page.result.current.saisie.resoudre({ ocularTension: 'mien' }));
    await page.enregistrer('technical');
    expect(page.serveur.envois[1]).toMatchObject({
      ifMatch: 'v2',
      corps: { ocular_tension: { od: 18, og: 23 } },
    });
  });

  it('choisir la version enregistrée la remet dans le formulaire', async () => {
    const page = await ouvrir();
    page.taper('ocularTension.od', 18);
    page.serveur.ecrireAilleurs({
      technical_examen: { ocular_tension: { od: '22' } },
    });
    await page.recharger();
    act(() =>
      page.result.current.saisie.resoudre({ ocularTension: 'serveur' }),
    );
    expect(page.lire('ocularTension.od')).toBe(22);
    expect(page.result.current.saisie.estModifie()).toBe(false);
  });

  it("409 d'une autre nature : garde le message du serveur", async () => {
    const page = await ouvrir();
    page.taper('ocularTension.od', 18);
    page.serveur.echouerUneFois(() =>
      HttpResponse.json({ detail: 'Examen verrouillé.' }, { status: 409 }),
    );
    await page.enregistrer('technical');
    expect(messages()).toContain('Examen verrouillé.');
    expect(page.lire('ocularTension.od')).toBe(18);
    expect(page.result.current.saisie.estModifie()).toBe(true);
  });

  it('ancienne API (sans version) : tous les blocs, sans If-Match', async () => {
    const page = await ouvrir({ avecVersion: false });
    page.taper('ocularTension.od', 18);
    await page.enregistrer('technical');
    expect(page.serveur.envois[0].ifMatch).toBeNull();
    expect(Object.keys(page.serveur.envois[0].corps).sort()).toEqual([
      'ocular_tension',
      'pachymetry',
      'refraction',
      'visual_acuity',
    ]);
  });
});

describe('C. brouillon et finalisation', () => {
  const lireStockage = () => window.sessionStorage.getItem(CLE_BROUILLON);

  it('garde un brouillon en sessionStorage, sans nom de patient, puis l’efface après enregistrement', async () => {
    const page = await ouvrir();
    expect(lireStockage()).toBeNull();
    page.taper('ocularTension.od', 18);

    expect(lireStockage()).toContain('"valeur":18');
    expect(lireStockage()).not.toMatch(/Essai|Fictif|P002/);
    expect(JSON.stringify({ ...window.localStorage })).not.toContain(
      'brouillon',
    );

    await page.enregistrer('technical');
    expect(lireStockage()).toBeNull();
  });

  it('propose le brouillon au retour sans l’imposer, puis le reprend', async () => {
    const premiere = await ouvrir();
    premiere.taper('ocularTension.od', 18);
    premiere.unmount();

    const page = await ouvrir();
    await waitFor(() =>
      expect(page.result.current.saisie.brouillonPropose).not.toBeNull(),
    );
    expect(page.lire('ocularTension.od')).toBe(14);

    act(() => page.result.current.saisie.reprendreBrouillon());
    expect(page.lire('ocularTension.od')).toBe(18);
    expect(page.result.current.saisie.brouillonPropose).toBeNull();
    expect(page.result.current.saisie.conflits).toEqual([]);
  });

  it('une valeur changée sur le serveur depuis le brouillon passe par un choix', async () => {
    const premiere = await ouvrir();
    premiere.taper('ocularTension.od', 18);
    premiere.unmount();

    const page = await ouvrir({
      examen: {
        ...EXAMEN_ADULTE,
        technical_examen: {
          ...EXAMEN_ADULTE.technical_examen,
          ocular_tension: { od: '30', og: '15' },
        },
      },
    });
    await waitFor(() =>
      expect(page.result.current.saisie.brouillonPropose).not.toBeNull(),
    );
    act(() => page.result.current.saisie.reprendreBrouillon());
    expect(page.result.current.saisie.conflits).toEqual([
      { bloc: 'ocularTension', champ: 'od', mien: 18, serveur: 30 },
    ]);
  });

  it('un brouillon non repris survit à une nouvelle saisie ; le supprimer l’efface', async () => {
    const premiere = await ouvrir();
    premiere.taper('ocularTension.od', 18);
    premiere.unmount();
    const page = await ouvrir();
    await waitFor(() =>
      expect(page.result.current.saisie.brouillonPropose).not.toBeNull(),
    );
    page.taper('plaintes.autre', 'Gêne');
    expect(lireStockage()).toContain('"valeur":18');
    expect(lireStockage()).toContain('Gêne');

    act(() => page.result.current.saisie.supprimerBrouillon());
    expect(lireStockage()).not.toContain('"valeur":18');
    expect(lireStockage()).toContain('Gêne');
  });

  it.each([
    ['avec version', true],
    ['API sans version', false],
  ])(
    'enregistrer une autre partie garde le brouillon non repris (%s)',
    async (_, avecVersion) => {
      const premiere = await ouvrir();
      premiere.taper('refraction.od_sphere', -2.5);
      premiere.unmount();
      // Examen neuf : aucun volet enregistré, donc tous les blocs partent.
      const page = await ouvrir({
        avecVersion,
        examen: { ...EXAMEN_ADULTE, technical_examen: null },
      });
      await waitFor(() =>
        expect(page.result.current.saisie.brouillonPropose).not.toBeNull(),
      );
      page.taper('ocularTension.od', 18);

      await page.enregistrer('technical');

      expect(page.result.current.saisie.brouillonPropose).not.toBeNull();
      expect(lireStockage()).toContain('-2.5');
      expect(lireStockage()).not.toContain('"valeur":18');
      act(() => page.result.current.saisie.reprendreBrouillon());
      expect(page.lire('refraction.od_sphere')).toBe(-2.5);
    },
  );

  it('terminer avec un brouillon sans réponse demande confirmation', async () => {
    const premiere = await ouvrir();
    premiere.taper('ocularTension.od', 18);
    premiere.unmount();
    const page = await ouvrir();
    await waitFor(() =>
      expect(page.result.current.saisie.brouillonPropose).not.toBeNull(),
    );

    await act(async () => {
      await page.result.current.terminer();
    });

    expect(useGardeNavigationStore.getState().demande?.titre).toBe(
      'Terminer sans enregistrer ?',
    );
    expect(page.serveur.envois).toHaveLength(0);
    expect(lireStockage()).toContain('"valeur":18');
    act(() => useGardeNavigationStore.getState().repondre(false));
  });

  it('une sortie acceptée qui échoue : la frappe suivante est de nouveau protégée', async () => {
    const page = await ouvrir();
    page.taper('ocularTension.od', 18);
    act(() => {
      useGardeNavigationStore.getState().demanderAvant(() => {});
      useGardeNavigationStore.getState().repondre(true);
    });

    page.taper('ocularTension.od', 19);

    expect(useGardeNavigationStore.getState().resteUneSaisie()).toBe(true);
    expect(lireStockage()).toContain('"valeur":19');
  });

  it('terminer avec une mesure non enregistrée demande confirmation', async () => {
    const page = await ouvrir();
    page.taper('ocularTension.od', 18);
    await act(async () => {
      await page.result.current.terminer();
    });
    expect(useGardeNavigationStore.getState().demande?.titre).toBe(
      'Terminer sans enregistrer ?',
    );
    expect(page.serveur.envois).toHaveLength(0);
    expect(page.result.current.saisie.estModifie()).toBe(true);
    expect(page.result.current.isCompleting).toBe(false);
    act(() => useGardeNavigationStore.getState().repondre(false));
  });
});

describe('terminer en un geste', () => {
  const terminer = (
    page: Awaited<ReturnType<typeof ouvrir>>,
    demande?: Parameters<typeof page.result.current.terminer>[0],
  ) =>
    act(async () => {
      await page.result.current.terminer(demande);
    });
  const chemins = (page: Awaited<ReturnType<typeof ouvrir>>) =>
    page.serveur.envois.map((e) => e.chemin.split('/').at(-2));

  it('sans modification, termine sans renvoyer la conclusion, et reste sur l’examen', async () => {
    const page = await ouvrir();
    await terminer(page);
    expect(chemins(page)).toEqual(['complete']);
    await waitFor(() => expect(page.result.current.isComplete).toBe(true));
    expect(routeur.push).not.toHaveBeenCalled();
  });

  it('enregistre la conclusion écrite, puis l’ordonnance, puis termine', async () => {
    const page = await ouvrir();
    page.taper('conclusion.cat', 'Contrôle dans 6 mois');
    const ordre: string[] = [];
    const enregistrerOrdonnances = vi.fn(async () => {
      ordre.push(...(chemins(page) as string[]), 'ordonnance');
      return true;
    });

    await terminer(page, { enregistrerOrdonnances });

    expect(ordre).toEqual(['add-clinical', 'ordonnance']);
    expect(chemins(page)).toEqual(['add-clinical', 'complete']);
    expect(page.serveur.envois[0].corps).toEqual({
      conclusion: expect.objectContaining({ cat: 'Contrôle dans 6 mois' }),
    });
    expect(useGardeNavigationStore.getState().resteUneSaisie()).toBe(false);
  });

  it('ne termine pas si l’ordonnance n’est pas enregistrée', async () => {
    const page = await ouvrir();
    await terminer(page, { enregistrerOrdonnances: async () => false });
    expect(chemins(page)).toEqual([]);
  });

  it('ne termine pas si la conclusion est refusée', async () => {
    const page = await ouvrir();
    page.taper('conclusion.cat', 'Contrôle');
    page.serveur.echouerUneFois(() =>
      HttpResponse.json({ detail: 'Refus' }, { status: 400 }),
    );
    await terminer(page);
    expect(chemins(page)).toEqual(['add-clinical']);
    expect(page.lire('conclusion.cat')).toBe('Contrôle');
  });

  it('un médecin valide une conclusion préparée en terminant (PRE-8)', async () => {
    const { clinical_examen } = EXAMEN_ADULTE;
    const page = await ouvrir({
      examen: {
        ...EXAMEN_ADULTE,
        clinical_examen: {
          ...clinical_examen,
          conclusion: {
            ...clinical_examen.conclusion,
            statut_validation: 'a_valider',
          },
        },
      },
    });
    await terminer(page);
    expect(chemins(page)).toEqual(['add-clinical', 'complete']);
  });

  it('garde les mesures réclamées par l’API, puis envoie les motifs', async () => {
    const page = await ouvrir();
    page.serveur.echouerUneFois(() =>
      HttpResponse.json(
        { mesures_manquantes: ['pachymetrie'] },
        { status: 400 },
      ),
    );
    await terminer(page);
    expect(page.result.current.mesuresManquantes).toEqual(['pachymetrie']);

    await terminer(page, { motifs: { pachymetrie: 'Appareil en panne' } });

    expect(page.serveur.envois.at(-1)?.corps).toEqual({
      mark_completed: true,
      mesures_non_faites: { pachymetrie: 'Appareil en panne' },
    });
    expect(page.result.current.mesuresManquantes).toBeNull();
  });

  it('oublie les mesures réclamées dès qu’une mesure est enregistrée', async () => {
    const page = await ouvrir();
    page.serveur.echouerUneFois(() =>
      HttpResponse.json({ mesures_manquantes: ['tension'] }, { status: 400 }),
    );
    await terminer(page);
    page.taper('ocularTension.od', 18);
    await page.enregistrer('technical');
    expect(page.result.current.mesuresManquantes).toBeNull();
  });
});
