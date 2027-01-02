'use client';

import { CarteGraphique } from '@/components/ui/carte-graphique/carte-graphique';
import { COULEUR_SERIE } from '@/components/ui/carte-graphique/series';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { cn } from '@/lib/utils';

import { useAnalyticsGlaucoma } from '../../api/get-analytics-glaucoma';
import { useAnalyticsOcularTension } from '../../api/get-analytics-ocular-tension';
import { useAnalyticsPachymetry } from '../../api/get-analytics-pachymetry';
import { decimale, ecrire, surTotal } from '../../utils/ecriture';
import { versApi } from '../../utils/filtres-page';
import { CarteBarres, raisonDuVide } from '../carte-barres';
import { ChiffreSur } from '../chiffre-sur';
import { EtatOnglet } from '../etat-onglet';

import type { PropsOnglet } from './props';

/** Seuil validé : tension élevée au-dessus de 21 mmHg. */
const TENSION_ELEVEE = 21;
/** L'API ne rend pas plus de mesures croisées que cela. */
const LIMITE_CROISEMENT = 500;

export function Glaucome({ filtres, fin, plancher, lienExamens }: PropsOnglet) {
  const api = versApi(filtres, fin);
  const glaucome = useAnalyticsGlaucoma({ filters: api });
  const tension = useAnalyticsOcularTension({ filters: api });
  const pachymetrie = useAnalyticsPachymetry({ filters: api });
  if (!glaucome.data || !tension.data || !pachymetrie.data) {
    return <EtatOnglet requetes={[glaucome, tension, pachymetrie]} />;
  }

  const gl = glaucome.data.kpis;
  const to = tension.data.kpis;
  const pachy = pachymetrie.data.kpis;
  const parOeil = tension.data.by_eye;
  const enfants = filtres.public === 'enfants';
  const evaluables = gl.glaucoma_evaluable_exams ?? gl.sample_size;
  const seuilCd = gl.cd_threshold ?? 0.4;
  const seuilCdEcrit = decimale(seuilCd, 2);
  const plusDe21 = to.count_to_above_21 ?? 0;
  const plusDe25 = to.count_to_above_25 ?? 0;

  const paires = glaucome.data.scatter_to_cd;
  const partiel = paires.length >= LIMITE_CROISEMENT;
  const compter = (cdHaut: boolean, toHaute: boolean) =>
    paires.filter(
      ({ cd, to: mmHg }) =>
        cd >= seuilCd - 1e-9 === cdHaut && mmHg > TENSION_ELEVEE === toHaute,
    ).length;
  const lignes = [
    {
      libelle: `C/D ${seuilCdEcrit} et plus`,
      cases: [compter(true, false), compter(true, true)],
    },
    {
      libelle: `C/D sous ${seuilCdEcrit}`,
      cases: [compter(false, false), compter(false, true)],
    },
  ];
  const colonnes = [
    `${TENSION_ELEVEE} mmHg ou moins`,
    `Plus de ${TENSION_ELEVEE} mmHg`,
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ChiffreSur
          n={gl.glaucoma_suspect_count}
          total={evaluables}
          plancher={plancher}
          libelle="Glaucome suspect"
          sousTexte={
            enfants
              ? 'C/D et écart de C/D ; tension rarement mesurée'
              : 'au moins un des trois critères'
          }
          ton="anormal"
        />
        <ChiffreSur
          n={gl.glaucoma_high_risk_count}
          total={evaluables}
          plancher={plancher}
          libelle="Haut risque"
          // Règle en vigueur dans l'API : le C/D seul, sur l'un des yeux.
          sousTexte={`C/D ≥ ${seuilCdEcrit} sur l'un des yeux`}
          ton="anormal"
        />
        {enfants ? (
          <Chiffre
            valeur={undefined}
            libelle={`Yeux au-dessus de ${TENSION_ELEVEE} mmHg`}
            sousTexte="non publiée chez l'enfant"
          />
        ) : (
          <ChiffreSur
            n={plusDe21}
            total={to.sample_size}
            plancher={plancher}
            libelle={`Yeux au-dessus de ${TENSION_ELEVEE} mmHg`}
            sousTexte="chaque œil compte"
            ton="surveiller"
          />
        )}
        {enfants ? (
          <Chiffre
            valeur={undefined}
            libelle="Cornées fines"
            sousTexte="adultes seulement"
          />
        ) : (
          <ChiffreSur
            n={pachy.thin_cornea_count ?? 0}
            total={pachy.sample_size}
            plancher={plancher}
            libelle="Cornées fines"
            sousTexte={
              pachy.sample_size >= plancher && pachy.pachymetry_mean !== null
                ? `yeux, pachymétrie < 450 µm · épaisseur moyenne ${decimale(pachy.pachymetry_mean, 0)} µm`
                : 'yeux, pachymétrie < 450 µm'
            }
            ton="surveiller"
          />
        )}
      </div>

      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <CarteGraphique
          titre="Tension et rapport C/D, sur le même œil"
          sousTitre={
            partiel
              ? `Échantillon partiel : les ${LIMITE_CROISEMENT} premiers yeux seulement, pas tous ceux de la période. Réduisez la période ou choisissez un site.`
              : 'Yeux où les deux mesures ont été prises'
          }
          effectif={{
            valeur: ecrire(paires.length, plancher),
            unite: partiel ? 'yeux, partiel' : 'yeux',
          }}
          lien={lienExamens}
          tableau={{
            colonnes: ['Rapport C/D', ...colonnes],
            lignes: lignes.map(({ libelle, cases }) => [
              libelle,
              ...cases.map((n) => ecrire(n, plancher)),
            ]),
          }}
          vide={
            enfants
              ? "Tension non publiée chez l'enfant (rarement mesurée)."
              : raisonDuVide(paires.length, plancher)
          }
          lecture={`Cases teintées : au-delà d'un seuil (${TENSION_ELEVEE} mmHg ou C/D ${seuilCdEcrit}).`}
        >
          <div
            role="img"
            aria-label="Yeux par tension et par rapport C/D. Les valeurs sont écrites dans les cases et dans « Voir en tableau »."
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)] gap-1.5 text-center text-xs"
          >
            <span />
            {colonnes.map((colonne) => (
              <span key={colonne} className="text-muted-foreground">
                {colonne}
              </span>
            ))}
            {lignes.map(({ libelle, cases }, i) => (
              <div key={libelle} className="contents">
                <span className="self-center text-right text-muted-foreground">
                  {libelle}
                </span>
                {cases.map((n, j) => (
                  <span
                    key={colonnes[j]}
                    className={cn(
                      'rounded-md py-5 text-sm font-semibold tabular-nums',
                      i === 0 || j === 1
                        ? 'bg-danger-subtle text-danger'
                        : 'bg-surface-muted text-foreground',
                    )}
                  >
                    {ecrire(n, plancher)}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </CarteGraphique>

        <CarteBarres
          titre="Tension oculaire, par œil"
          sousTitre="Chaque œil compte · mmHg"
          effectif={to.sample_size}
          unite="yeux"
          plancher={plancher}
          lien={lienExamens}
          vide={
            enfants
              ? "Tension non publiée chez l'enfant (rarement mesurée)."
              : undefined
          }
          colonnes={['Classe (mmHg)', 'Yeux']}
          barres={[
            {
              libelle: '21 ou moins',
              valeur: to.sample_size - plusDe21,
              couleur: COULEUR_SERIE.bon,
            },
            {
              libelle: 'Plus de 21, jusqu’à 25',
              valeur: plusDe21 - plusDe25,
              couleur: COULEUR_SERIE.surveiller,
            },
            {
              libelle: 'Plus de 25',
              valeur: plusDe25,
              couleur: COULEUR_SERIE.grave,
            },
          ]}
          pieds={
            parOeil && [
              {
                libelle: `Au-dessus de ${TENSION_ELEVEE} mmHg`,
                valeur: (
                  [
                    ['OD', parOeil.od],
                    ['OG', parOeil.og],
                  ] as const
                )
                  .filter(([, oeil]) => oeil)
                  .map(
                    ([nom, oeil]) =>
                      `${nom} ${surTotal(oeil.count_to_above_21, oeil.sample_size, plancher)}`,
                  )
                  .join(' · '),
              },
            ]
          }
        />
      </div>
    </div>
  );
}
