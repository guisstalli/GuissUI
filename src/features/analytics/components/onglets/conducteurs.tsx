'use client';

import { COULEUR_SERIE } from '@/components/ui/carte-graphique/series';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';

import { useAnalyticsSites } from '../../api/get-analytics-sites';
import { useAnalyticsVisualField } from '../../api/get-analytics-visual-field';
import { decimale, ecrire } from '../../utils/ecriture';
import { publicDe, versApi } from '../../utils/filtres-page';
import { CarteBarres } from '../carte-barres';
import { ChiffreSur } from '../chiffre-sur';
import { EtatOnglet } from '../etat-onglet';

import type { PropsOnglet } from './props';

/** Montre les conducteurs même quand le public par défaut les exclut ailleurs. */
export function Conducteurs(props: PropsOnglet) {
  return publicDe(props.filtres).conducteurs ||
    props.filtres.public === 'sauf-conducteurs' ? (
    <ContenuConducteurs {...props} />
  ) : (
    <EtatVide>Aucun conducteur dans ce public.</EtatVide>
  );
}

function ContenuConducteurs({
  filtres,
  fin,
  plancher,
  lienExamens,
}: PropsOnglet) {
  const api = {
    ...versApi(filtres, fin),
    exam_type: 'all' as const,
    driver_scope: 'only' as const,
  };
  const sites = useAnalyticsSites({ filters: api });
  const champVisuel = useAnalyticsVisualField({ filters: api });
  if (!sites.data || !champVisuel.data) {
    return <EtatOnglet requetes={[sites, champVisuel]} />;
  }

  const examens = sites.data.sites.reduce(
    (somme, { examens_total: n }) => somme + n,
    0,
  );
  const mesures = champVisuel.data.drivers_count ?? 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Chiffre
          valeur={ecrire(examens, plancher)}
          libelle="Examens de conducteurs"
          sousTexte="sur la période"
        />
        <ChiffreSur
          n={champVisuel.data.drivers_deficit_count ?? 0}
          total={mesures}
          plancher={plancher}
          libelle="Déficit d'Esterman"
          sousTexte="plus de 13 % de champ déficitaire · conducteurs"
          ton="surveiller"
        />
      </div>
      <CarteBarres
        titre="Examens de conducteurs, par site"
        effectif={examens}
        unite="examens"
        plancher={plancher}
        lien={lienExamens}
        colonnes={['Site', 'Examens']}
        barres={sites.data.sites.map(
          ({ site_id, site_libelle, examens_total }) => ({
            libelle: site_id === null ? 'Sans site' : site_libelle,
            valeur: examens_total,
            couleur: COULEUR_SERIE.conducteur,
          }),
        )}
        pieds={[
          {
            libelle: 'Champ visuel (Esterman) : score moyen',
            valeur:
              mesures < plancher
                ? '—'
                : `${decimale(champVisuel.data.esterman_mean)} % de champ déficitaire sur ${mesures} conducteurs`,
          },
        ]}
      />
    </div>
  );
}
