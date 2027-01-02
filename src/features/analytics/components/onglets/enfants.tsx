'use client';

import { COULEUR_SERIE } from '@/components/ui/carte-graphique/series';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';

import { useAnalyticsOverview } from '../../api/get-analytics-overview';
import { useAnalyticsPediatric } from '../../api/get-analytics-pediatric';
import { ecrire, effectifDepuisPart, surTotal } from '../../utils/ecriture';
import { publicDe, versApi } from '../../utils/filtres-page';
import { CarteBarres } from '../carte-barres';
import { ChiffreSur } from '../chiffre-sur';
import { EtatOnglet } from '../etat-onglet';

import type { PropsOnglet } from './props';

export function Enfants(props: PropsOnglet) {
  return publicDe(props.filtres).enfants ? (
    <ContenuEnfants {...props} />
  ) : (
    <EtatVide>Aucun enfant dans ce public.</EtatVide>
  );
}

const ALIGNEMENTS = [
  ['orthotropie', 'Orthotropie'],
  ['esotropie', 'Ésotropie'],
  ['exotropie', 'Exotropie'],
] as const;

function ContenuEnfants({ filtres, fin, plancher, lienExamens }: PropsOnglet) {
  const api = { ...versApi(filtres, fin), exam_type: 'child' as const };
  const ensemble = useAnalyticsOverview({ filters: api });
  const pediatrie = useAnalyticsPediatric({ filters: api });
  if (!ensemble.data || !pediatrie.data) {
    return <EtatOnglet requetes={[ensemble, pediatrie]} />;
  }

  const { population } = ensemble.data;
  const examens = population.examens_total;
  const {
    alignment,
    sample_size: nHirschberg,
    stereopsis_lang_ii: lang,
    cover_test_vl: loin,
    cover_test_vp: pres,
  } = pediatrie.data;
  const langTestes = lang.tested_count ?? 0;
  const nonRenseigne = (n: number) => ({
    libelle: 'Non renseigné',
    valeur: `${ecrire(Math.max(0, examens - n), plancher)} examens`,
  });
  const coverTest = (
    [
      ['De loin', loin],
      ['De près', pres],
    ] as const
  ).flatMap(([distance, test]) => {
    const ortho = effectifDepuisPart(test.orthotropie_pct, test.sample_size);
    return [
      {
        libelle: `${distance} · orthotropie`,
        valeur: test.sample_size === 0 ? 0 : ortho,
        couleur: COULEUR_SERIE.enfant,
      },
      {
        libelle: `${distance} · phorie ou tropie`,
        valeur:
          test.sample_size === 0
            ? 0
            : ortho === null
              ? null
              : test.sample_size - ortho,
        couleur: COULEUR_SERIE.enfant,
      },
    ];
  });

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Chiffre
          valeur={ecrire(
            population.patients_examined ?? population.patients_total,
            plancher,
          )}
          libelle="Enfants examinés"
          sousTexte={`${ecrire(examens, plancher)} examens`}
        />
        <ChiffreSur
          n={langTestes}
          total={examens}
          plancher={plancher}
          libelle="Lang II testé"
          sousTexte="examens avec un résultat saisi"
        />
        <ChiffreSur
          n={lang.success_count}
          total={langTestes}
          plancher={plancher}
          libelle="Lang II réussi"
          sousTexte="éléphant ou voiture vus, sur les examens testés"
        />
      </div>

      <div className="grid items-stretch gap-5 lg:grid-cols-3">
        <CarteBarres
          titre="Alignement (Hirschberg)"
          sousTitre="Valeurs saisies seulement"
          effectif={nHirschberg}
          unite="examens"
          plancher={plancher}
          lien={lienExamens}
          colonnes={['Alignement', 'Examens']}
          barres={ALIGNEMENTS.map(([cle, libelle]) => ({
            libelle,
            valeur: alignment.distribution[cle] ?? 0,
            couleur: COULEUR_SERIE.enfant,
          }))}
          pieds={[nonRenseigne(nHirschberg)]}
        />
        <CarteBarres
          titre="Cover test"
          sousTitre="De loin et de près · valeurs saisies seulement"
          effectif={Math.max(loin.sample_size, pres.sample_size)}
          unite="examens"
          plancher={plancher}
          lien={lienExamens}
          colonnes={['Résultat', 'Examens']}
          barres={coverTest}
          pieds={[
            {
              libelle: 'Mesurés',
              valeur: `de loin ${ecrire(loin.sample_size, plancher)} · de près ${ecrire(pres.sample_size, plancher)}`,
            },
          ]}
        />
        <CarteBarres
          titre="Lang II"
          sousTitre="Réussi : éléphant ou voiture · échoué : étoile seule"
          effectif={examens}
          unite="examens"
          plancher={plancher}
          lien={lienExamens}
          colonnes={['Résultat', 'Examens']}
          barres={[
            {
              libelle: 'Réussi',
              valeur: lang.success_count,
              couleur: COULEUR_SERIE.bon,
            },
            {
              libelle: 'Échoué',
              valeur: langTestes - lang.success_count,
              couleur: COULEUR_SERIE.grave,
            },
            {
              libelle: 'Non renseigné',
              valeur: Math.max(0, examens - langTestes),
              couleur: COULEUR_SERIE.autre,
            },
          ]}
          pieds={[
            {
              libelle: 'Réussi, sur les testés',
              valeur: surTotal(lang.success_count, langTestes, plancher),
            },
          ]}
        />
      </div>
    </div>
  );
}
