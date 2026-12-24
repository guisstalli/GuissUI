import { describe, expect, test } from 'vitest';

import { rtlRender, screen } from '@/testing/test-utils';

import type {
  AnalyticsBiomicroscopy,
  AnalyticsOcularTension,
  AnalyticsPediatric,
  AnalyticsSymptomsFull,
} from '../../types/types';
import { BiomicroscopySection } from '../charts/biomicroscopy-section';
import { OcularTensionBarChart } from '../charts/ocular-tension-bar-chart';
import { PediatricSection } from '../charts/pediatric-section';
import { SymptomsFullChart } from '../charts/symptoms-full-chart';

// Sous le seuil réglé côté serveur, l'API remplace les pourcentages par `null`
// et joint `min_sample` : l'écran Analytiques plantait en entier (24/12/2026).
const symptoms: AnalyticsSymptomsFull = {
  filters: {},
  sample_size: 58,
  no_symptom_pct: 24.1,
  symptom_distribution: [{ symptom: 'BAV', count: 20, pct: 34.5 }],
  diplopie_detail: {
    sample_size: 3,
    min_sample: 12,
    monoculaire_pct: null,
    binoculaire_pct: null,
  },
  strabisme_detail: {
    sample_size: 40,
    convergent_pct: 60,
    divergent_pct: 40,
    od_pct: 0,
    og_pct: 50,
    odg_pct: 50,
  },
};

const coverTest = {
  sample_size: 30,
  orthotropie_pct: 70,
  tropie_pct: 20,
  phorie_pct: 10,
};

const pediatric: AnalyticsPediatric = {
  filters: {},
  sample_size: 13,
  alignment: {
    orthotropie_pct: 80,
    esotropie_pct: 20,
    exotropie_pct: 0,
    distribution: {},
  },
  stereopsis_lang_ii: { tested_pct: 90, success_count: 5, success_pct: 38.5 },
  cover_test_vl: {
    sample_size: 4,
    min_sample: 10,
    orthotropie_pct: null,
    tropie_pct: null,
    phorie_pct: null,
  },
  cover_test_vp: coverTest,
};

const masque = { sample_size: 4, min_sample: 10, distribution: {} };
const vide = { sample_size: 0, distribution: {} };
const biomicroscopy: AnalyticsBiomicroscopy = {
  filters: {},
  anterior: {
    segment_distribution: {},
    cristallin: {
      ...masque,
      normal_pct: null,
      opaque_pct: null,
      pseudophakie_pct: null,
      colobome_pct: null,
      aphakie_pct: null,
    },
    cornee: {
      ...vide,
      sample_size: 90,
      normal_pct: 100,
      opacite_axe_pct: 0,
      opacite_peripherie_pct: 0,
      opacite_totale_pct: 0,
    },
  },
  posterior: {
    segment_distribution: {},
    papille: {
      ...vide,
      normale_pct: 0,
      excavation_elargie_pct: 0,
      atrophie_pct: 0,
      oedeme_pct: 0,
    },
    macula: {
      ...vide,
      normal_pct: 0,
      dmla_pct: 0,
      oedeme_pct: 0,
      cicatrice_pct: 0,
    },
    vaisseaux_retiniens: {
      ...vide,
      normaux_pct: 0,
      arteriosclerose_pct: 0,
      ovr_pct: 0,
      oar_pct: 0,
    },
    retine_peripherique: {
      ...vide,
      normal_pct: 0,
      dehiscence_pct: 0,
      hemorragie_pct: 0,
    },
  },
};

describe('pourcentages masqués par l’API (petit effectif)', () => {
  test('symptômes : le bloc masqué annonce le seuil du serveur, le reste s’affiche', () => {
    rtlRender(<SymptomsFullChart data={symptoms} />);

    expect(screen.getAllByText('moins de 12 mesures')).toHaveLength(1);
    expect(screen.getByText('n = 3')).toBeInTheDocument();
    expect(screen.getByText('60.0 %')).toBeInTheDocument();
    // Un vrai zéro reste un zéro : il ne se confond pas avec une valeur masquée.
    expect(screen.getByText('0.0 %')).toBeInTheDocument();
    expect(screen.getByText('24.1 %')).toBeInTheDocument();
  });

  test('pédiatrie : seul le cover test masqué est remplacé', () => {
    rtlRender(<PediatricSection data={pediatric} />);

    expect(screen.getAllByText('moins de 10 mesures')).toHaveLength(1);
    expect(screen.getByText('70.0 %')).toBeInTheDocument();
  });

  test('biomicroscopie : une structure masquée ne se lit pas « aucune donnée »', () => {
    rtlRender(<BiomicroscopySection data={biomicroscopy} />);

    expect(screen.getAllByText('moins de 10 mesures')).toHaveLength(1);
    expect(screen.getByText('100.0%')).toBeInTheDocument();
  });
});

test('tension : une part masquée ne devient pas « 100 % normale »', () => {
  const tension: AnalyticsOcularTension = {
    filters: {},
    kpis: {
      to_mean: 14,
      sample_size: 6,
      min_sample: 10,
      pct_to_above_21: null,
      pct_to_above_25: null,
      count_to_above_21: 2,
    },
  };
  rtlRender(<OcularTensionBarChart data={tension} />);

  expect(screen.getByText('moins de 10 mesures')).toBeInTheDocument();
  expect(screen.getByText(/2 yeux sur 6/)).not.toHaveTextContent('%');
});
