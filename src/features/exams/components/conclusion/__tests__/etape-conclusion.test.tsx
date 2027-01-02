import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { server } from '@/testing/mocks/server';

import {
  adulte,
  API,
  avecConclusion,
  enfant,
  installerApi,
  ORDONNANCE_OPTIQUE,
  rendreConclusion,
} from './cadre-conclusion';

const session = vi.hoisted(() => ({ role: 'DOCTEUR' }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: { id: '7', name: 'Awa Sarr', role: session.role },
  }),
}));

const PREPAREE = { observation: 'Myopie', statut_validation: 'a_valider' };
const VALIDEE = {
  observation: 'Normal',
  cat: 'Contrôle dans un an',
  statut_validation: 'validee',
  a_viser: false,
  valide_par: { id: 7, nom_affiche: 'Dr Aïssatou Wane' },
  valide_le: '2026-12-16T10:05:00Z',
};
const A_VISER = {
  observation: 'Normal',
  statut_validation: 'validee',
  a_viser: true,
  valide_par: null,
};

const bouton = (nom: string | RegExp) =>
  screen.findByRole('button', { name: nom });

beforeEach(() => {
  session.role = 'DOCTEUR';
});

describe('médecin, examen en cours', () => {
  test('les mesures du jour, puis un seul geste pour terminer', async () => {
    installerApi({ role: 'DOCTEUR' });
    const onTerminer = vi.fn();
    rendreConclusion({ examen: adulte(), onTerminer });

    const mesures = await screen.findByRole('region', {
      name: 'Mesures du jour',
    });
    expect(mesures).toHaveTextContent('Acuité sans correction');
    expect(mesures).toHaveTextContent('OD 0,8/10 · OG 0,9/10');
    expect(screen.getByText('En cours')).toBeInTheDocument();
    expect(
      screen.getByText('Enregistrée au nom de Awa Sarr (Médecin)'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /préparer|sauvegarder/i }),
    ).not.toBeInTheDocument();

    await userEvent.click(await bouton("Terminer l'examen"));
    expect(onTerminer).toHaveBeenCalledWith({
      enregistrerOrdonnances: expect.any(Function),
    });
  });

  test('les documents n’apparaissent pas avant la fin', async () => {
    installerApi({ role: 'DOCTEUR' });
    rendreConclusion({ examen: adulte() });
    await bouton("Terminer l'examen");
    expect(
      screen.queryByRole('button', { name: /PDF/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Partager' }),
    ).not.toBeInTheDocument();
  });

  test('une conclusion préparée se relit, se valide, ou se termine d’un geste', async () => {
    installerApi({ role: 'DOCTEUR' });
    rendreConclusion({ examen: avecConclusion(PREPAREE) });
    expect(
      await screen.findByText('À valider par un médecin'),
    ).toBeInTheDocument();
    expect(await bouton('Valider la conclusion')).toBeEnabled();
    expect(await bouton("Valider et terminer l'examen")).toBeEnabled();
  });

  test('valider appelle l’API ; une version retouchée s’enregistre à la place', async () => {
    installerApi({ role: 'DOCTEUR' });
    const valides: string[] = [];
    server.use(
      http.post(
        `${API}/depistage/examens/adultes/10/conclusion/valider/`,
        () => {
          valides.push('valider');
          return HttpResponse.json({});
        },
      ),
    );
    const onEnregistrer = vi.fn();
    rendreConclusion({ examen: avecConclusion(PREPAREE), onEnregistrer });

    await userEvent.click(await bouton('Valider la conclusion'));
    await waitFor(() => expect(valides).toEqual(['valider']));

    await userEvent.type(screen.getByLabelText('Traitement'), 'Larmes');
    await userEvent.click(await bouton('Valider la conclusion'));
    expect(onEnregistrer).toHaveBeenCalledTimes(1);
    expect(valides).toEqual(['valider']);
  });

  test('« à viser » est une information : on peut terminer', async () => {
    installerApi({ role: 'DOCTEUR' });
    rendreConclusion({ examen: avecConclusion(A_VISER) });
    expect(
      await screen.findByText('À viser par un médecin'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/aucune aptitude/i)).not.toBeInTheDocument();
    expect(await bouton("Terminer l'examen")).toBeEnabled();
  });

  test('l’aptitude n’est pas exigée pour terminer, ni choisie d’avance', async () => {
    installerApi({ role: 'DOCTEUR' });
    rendreConclusion({
      examen: avecConclusion({ observation: 'RAS' }),
      conducteur: true,
    });
    expect(
      await screen.findByRole('combobox', { name: 'Aptitude visuelle' }),
    ).toHaveTextContent('Choisir…');
    expect(await bouton("Terminer l'examen")).toBeEnabled();
  });

  test('les motifs se donnent dans la page, et sont exigés', async () => {
    installerApi({ role: 'DOCTEUR' });
    server.use(
      http.get(`${API}/depistage/protocole/motifs-mesures/`, () =>
        HttpResponse.json({
          motifs_biomicroscopie: [
            { code: 'non_examinable', libelle: 'Non examinable' },
            { code: 'prothese', libelle: 'Prothèse' },
          ],
        }),
      ),
    );
    const onTerminer = vi.fn();
    rendreConclusion({
      examen: adulte(),
      mesuresManquantes: ['pachymetrie', 'tension', 'biomicroscopie_od'],
      onTerminer,
    });
    expect(
      await screen.findByText(
        /Pachymétrie, Tension oculaire, Biomicroscopie — œil droit : mesure exigée non faite/,
      ),
    ).toBeInTheDocument();

    await userEvent.click(await bouton("Terminer l'examen"));
    expect(onTerminer).not.toHaveBeenCalled();
    expect(screen.getByText(/Il manque : le motif/)).toBeInTheDocument();

    await userEvent.click(
      screen.getAllByRole('button', {
        name: 'Non disponible sur le dossier papier',
      })[0],
    );
    await userEvent.type(
      screen.getByLabelText('Motif · Tension oculaire'),
      ' appareil en panne ',
    );
    // Un œil : un motif de la liste de l'API, jamais un texte libre (PRE-1).
    const oeil = screen.getByRole('radiogroup', {
      name: 'Motif · Biomicroscopie — œil droit',
    });
    await userEvent.click(
      await within(oeil).findByRole('radio', { name: 'Prothèse' }),
    );
    await userEvent.click(await bouton("Terminer l'examen"));

    expect(onTerminer).toHaveBeenCalledWith(
      expect.objectContaining({
        motifs: {
          pachymetrie: 'Non disponible sur le dossier papier',
          tension: 'appareil en panne',
          biomicroscopie_od: 'Prothèse',
        },
      }),
    );
  });
});

describe('agent de saisie', () => {
  beforeEach(() => {
    session.role = 'DATA_ENTRY';
  });

  test('prépare la conclusion, sans ordonnance, et ne la termine pas', async () => {
    installerApi({ role: 'DATA_ENTRY' });
    const onEnregistrer = vi.fn();
    rendreConclusion({ examen: avecConclusion(PREPAREE), onEnregistrer });

    await userEvent.click(await bouton('Préparer la conclusion'));
    expect(onEnregistrer).toHaveBeenCalled();
    expect(await bouton("Terminer l'examen")).toBeDisabled();
    expect(
      screen.getByText('Enregistré — à valider par un médecin'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Un médecin doit valider la conclusion/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /ordonnance|Valider/ }),
    ).not.toBeInTheDocument();
  });

  test('ce qu’il écrit attend un médecin avant la fin', async () => {
    installerApi({ role: 'DATA_ENTRY' });
    rendreConclusion({ examen: avecConclusion(null) });
    expect(await bouton("Terminer l'examen")).toBeEnabled();
    expect(screen.getByText('Aucune conclusion saisie.')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Conduite à tenir'), 'Contrôle');
    expect(await bouton("Terminer l'examen")).toBeDisabled();
  });
});

describe('sécurité et rappels', () => {
  const GLAUCOME = {
    code: 'glaucome_haut_risque',
    libelle: 'Haut risque de glaucome sans diagnostic saisi',
    gravite: 'majeure',
  };
  const avecCd = (od: string, og: string) =>
    adulte({
      clinical_examen: {
        id: 77,
        od: { bp_sg_posterieur: { cd: od } },
        og: { bp_sg_posterieur: { cd: og } },
      },
    });

  test('le haut risque de glaucome vient de l’API, jamais d’un calcul de l’écran', async () => {
    installerApi({ role: 'DOCTEUR' });
    const { unmount } = rendreConclusion({ examen: avecCd('0.8', '0.8') });
    await bouton("Terminer l'examen");
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    unmount();

    installerApi({ role: 'DOCTEUR', rappels: [GLAUCOME] });
    rendreConclusion({ examen: avecCd('0.5', '0.3') });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Haut risque de glaucome : rapport C/D OD 0,5 · OG 0,3.',
    );
  });

  test('un rappel se confirme', async () => {
    const api = installerApi({ role: 'DOCTEUR', rappels: [GLAUCOME] });
    rendreConclusion({ examen: adulte() });
    await userEvent.click(await bouton('Confirmer'));
    await waitFor(() =>
      expect(api.appels.find((a) => a.methode === 'POST')).toEqual({
        methode: 'POST',
        chemin: expect.stringMatching(/\/analytics\/rappels\/adulte\/10\/$/),
        corps: { code: 'glaucome_haut_risque', decision: 'confirme' },
      }),
    );
  });

  test('écarter un rappel exige un motif', async () => {
    const api = installerApi({ role: 'DOCTEUR', rappels: [GLAUCOME] });
    rendreConclusion({ examen: adulte() });
    await userEvent.click(await bouton('Écarter'));
    expect(await bouton('Écarter avec ce motif')).toBeDisabled();
    await userEvent.type(
      screen.getByLabelText('Motif de l’écart'),
      'Papille physiologique',
    );
    await userEvent.click(await bouton('Écarter avec ce motif'));
    await waitFor(() =>
      expect(api.appels.find((a) => a.methode === 'POST')?.corps).toEqual({
        code: 'glaucome_haut_risque',
        decision: 'ecarte',
        motif: 'Papille physiologique',
      }),
    );
  });

  test('un rappel déjà écarté montre son motif et peut changer', async () => {
    installerApi({
      role: 'DOCTEUR',
      rappels: [{ ...GLAUCOME, reponse: 'ecarte', motif: 'Connu' }],
    });
    rendreConclusion({ examen: adulte() });
    expect(await screen.findByText('Écarté')).toBeInTheDocument();
    expect(screen.getByText('Motif : Connu')).toBeInTheDocument();
    await userEvent.click(await bouton('Changer'));
    expect(await bouton('Confirmer')).toBeEnabled();
  });

  test('des rappels illisibles se disent, et se relisent', async () => {
    installerApi({ role: 'DOCTEUR' });
    server.use(
      http.get(`${API}/analytics/rappels/:type/:id/`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    rendreConclusion({ examen: adulte() });
    expect(
      await screen.findByText(
        /rappels de cet examen n'ont pas pu être chargés/,
      ),
    ).toBeInTheDocument();
    installerApi({ role: 'DOCTEUR', rappels: [GLAUCOME] });
    await userEvent.click(await bouton('Réessayer'));
    expect(await bouton('Écarter')).toBeInTheDocument();
  });

  test('leucocorie de l’enfant : en rouge en tête, même examen terminé', async () => {
    installerApi({ role: 'DOCTEUR' });
    rendreConclusion({
      type: 'enfant',
      examen: enfant({
        is_completed: true,
        vision_binoculaire: { reflet_pupillaire: 'leucocorie' },
      }),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Leucocorie : adressez l'enfant à un spécialiste.",
    );
  });
});

describe('examen terminé', () => {
  const termine = (surcharge: object = {}) =>
    avecConclusion(VALIDEE, { is_completed: true, ...surcharge });

  test('résumé, motifs des mesures non faites et visa du médecin qui a validé', async () => {
    installerApi({ role: 'DOCTEUR', ordonnances: [ORDONNANCE_OPTIQUE] });
    rendreConclusion({
      examen: termine({
        mesures_non_faites: {
          pachymetrie: 'Appareil en panne',
          tension: 'Non disponible sur le dossier papier',
        },
      }),
    });
    expect(
      await screen.findByText('Pachymétrie : Appareil en panne'),
    ).toBeInTheDocument();
    expect(screen.getByText('Absentes du dossier papier')).toBeInTheDocument();
    expect(screen.getByText('Tension oculaire')).toBeInTheDocument();
    expect(screen.getByText('Aucun diagnostic saisi')).toBeInTheDocument();
    expect(
      await screen.findByText(
        'Correction optique : OD −1,25 (−0,75) 90° · OG −2,00 · DP 62 mm',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /Visa : .*Dr Aïssatou Wane/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  test('sans médecin connu, aucun tampon', async () => {
    installerApi({ role: 'DOCTEUR' });
    rendreConclusion({
      examen: avecConclusion(A_VISER, { is_completed: true }),
    });
    expect(
      await screen.findByText('Terminé · médecin validant non enregistré'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  test('le médecin a les PDF, le partage, la réouverture et l’examen suivant', async () => {
    installerApi({
      role: 'DOCTEUR',
      aRelire: [
        {
          type_examen: 'adulte',
          examen_id: 10,
          patient_nom: 'Ici',
          patient_prenom: 'Même',
        },
        {
          type_examen: 'enfant',
          examen_id: 31,
          patient_nom: 'Ndiaye',
          patient_prenom: 'Ibou',
        },
      ],
    });
    const onRouvrir = vi.fn();
    rendreConclusion({ examen: termine(), onRouvrir });
    expect(await bouton('Dossier PDF')).toBeEnabled();
    expect(await bouton('Conclusion PDF')).toBeEnabled();
    expect(screen.getByRole('link', { name: 'Partager' })).toHaveAttribute(
      'href',
      '/exams/adult/10/partager',
    );
    expect(
      await screen.findByRole('link', {
        name: 'Examen suivant à lire : Ndiaye Ibou',
      }),
    ).toHaveAttribute('href', '/exams/child/31?section=conclusion');
    await userEvent.click(await bouton("Rouvrir l'examen"));
    expect(onRouvrir).toHaveBeenCalled();
  });

  test('conducteur : ni dossier complet, ni partage', async () => {
    installerApi({ role: 'DOCTEUR' });
    rendreConclusion({ examen: termine(), conducteur: true });
    expect(await bouton('Conclusion PDF')).toBeEnabled();
    expect(screen.getByText('Non rendue')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Dossier PDF' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Partager' }),
    ).not.toBeInTheDocument();
  });

  test('une conclusion repassée « à valider » ne sort pas', async () => {
    installerApi({ role: 'DOCTEUR' });
    rendreConclusion({
      examen: avecConclusion(
        { ...VALIDEE, statut_validation: 'a_valider' },
        { is_completed: true },
      ),
    });
    await bouton('Dossier PDF');
    expect(
      screen.queryByRole('button', { name: 'Conclusion PDF' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  test('la saisie lit l’ordonnance à l’écran, sans aucun PDF', async () => {
    session.role = 'DATA_ENTRY';
    installerApi({ role: 'DATA_ENTRY', ordonnances: [ORDONNANCE_OPTIQUE] });
    rendreConclusion({ examen: termine() });
    await userEvent.click(await bouton('Ordonnance'));
    const vue = screen.getByRole('region', { name: 'Ordonnance' });
    expect(vue).toHaveTextContent('Ordonnance · prescrite par Awa Sarr');
    expect(
      screen.queryByRole('button', { name: /PDF|Imprimer/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Patient suivant' }),
    ).toBeInTheDocument();
  });
});

describe('conclusion réservée', () => {
  const SECRET = avecConclusion({
    ...VALIDEE,
    vision: 'a_risque',
    diagnostic_cim_11: ['9B71 - Rétinopathie'],
  });

  test('technicien : les mesures, rien de la conclusion ni de l’ordonnance', async () => {
    session.role = 'TECHNICIEN';
    const api = installerApi({
      role: 'TECHNICIEN',
      ordonnances: [ORDONNANCE_OPTIQUE],
    });
    rendreConclusion({
      examen: { ...SECRET, is_completed: true },
      conducteur: true,
    });
    expect(
      await screen.findByText(
        'Conclusion réservée au médecin et à l’agent de saisie.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Mesures du jour' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Rétinopathie|Contrôle dans un an|À risque/),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name: /terminer|rouvrir|ordonnance|PDF/i,
      }),
    ).not.toBeInTheDocument();
    expect(api.vers('/ordonnances/')).toHaveLength(0);
    expect(api.vers('/rappels/adulte/10/')).toHaveLength(0);
  });

  test('accueil : sans mesures ; aptitude seule et ordonnance à imprimer', async () => {
    session.role = 'STAFF';
    installerApi({ role: 'STAFF', ordonnances: [ORDONNANCE_OPTIQUE] });
    rendreConclusion({
      examen: { ...SECRET, is_completed: true },
      conducteur: true,
    });
    expect(await screen.findByText('À risque')).toBeInTheDocument();
    expect(screen.queryByText('Mesures du jour')).not.toBeInTheDocument();
    expect(screen.queryByText(/Rétinopathie/)).not.toBeInTheDocument();
    await userEvent.click(await bouton('Consulter l’ordonnance'));
    expect(await bouton('Imprimer')).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: /rouvrir|PDF/i }),
    ).not.toBeInTheDocument();
  });

  test.each([
    ['examen en cours', { ...SECRET, is_completed: false }],
    [
      'conclusion à valider',
      avecConclusion(
        { ...PREPAREE, vision: 'compatible' },
        { is_completed: true },
      ),
    ],
  ])('accueil : aptitude pas encore rendue (%s)', async (_, examen) => {
    session.role = 'STAFF';
    installerApi({ role: 'STAFF' });
    rendreConclusion({ examen, conducteur: true });
    expect(await screen.findByText('Pas encore rendue')).toBeInTheDocument();
    expect(screen.queryByText(/À risque|Compatible/)).not.toBeInTheDocument();
  });

  // Q-4 : ce que ces comptes voient attend la Pre. D'ici là, comme avant : rien.
  test.each([
    ['STAFF', 'leucocorie'],
    ['STAFF', 'anormal'],
    ['TECHNICIEN', 'leucocorie'],
    ['TECHNICIEN', 'anormal'],
  ])('%s, reflet %s : aucune ligne rouge', async (role, reflet) => {
    session.role = role;
    installerApi({ role });
    rendreConclusion({
      type: 'enfant',
      examen: enfant({ vision_binoculaire: { reflet_pupillaire: reflet } }),
    });
    expect(
      await screen.findByText(
        'Conclusion réservée au médecin et à l’agent de saisie.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/drapeau rouge/)).not.toBeInTheDocument();
  });

  test('des droits illisibles ne passent pas pour un refus', async () => {
    installerApi({ role: 'DOCTEUR' });
    server.use(
      http.get(`${API}/users/me/capabilities/`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    rendreConclusion({ examen: adulte() });
    expect(
      await screen.findByText('Impossible de vérifier vos droits'),
    ).toBeInTheDocument();
  });
});
