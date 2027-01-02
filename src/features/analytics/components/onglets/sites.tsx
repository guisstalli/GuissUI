'use client';

import { CarteGraphique } from '@/components/ui/carte-graphique/carte-graphique';
import { COULEUR_SERIE } from '@/components/ui/carte-graphique/series';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';

import { useAnalyticsSites } from '../../api/get-analytics-sites';
import { decimale, ecrire, estMasque } from '../../utils/ecriture';
import { publicDe, versApi } from '../../utils/filtres-page';
import { raisonDuVide } from '../carte-barres';
import { EtatOnglet } from '../etat-onglet';

import type { PropsOnglet } from './props';

const SANS_SITE = 'Sans site';

export function Sites({ filtres, fin, plancher, lienExamens }: PropsOnglet) {
  const api = versApi(filtres, fin);
  const choisi = publicDe(filtres);
  const tous = useAnalyticsSites({ filters: api });
  // L'API ne sépare pas les enfants dans la même réponse. Public sans adulte
  // ni conducteur : tout est enfant, rien à demander.
  const deuxPublics = choisi.enfants && choisi.adultes;
  const enfants = useAnalyticsSites({
    filters: { ...api, exam_type: 'child' },
    enabled: deuxPublics,
  });
  if (!tous.data || (deuxPublics && !enfants.data)) {
    return <EtatOnglet requetes={[tous, enfants]} />;
  }

  const lignes = tous.data.sites.map((site) => ({
    ...site,
    nom: site.site_id === null ? SANS_SITE : site.site_libelle,
    enfants: !choisi.enfants
      ? 0
      : deuxPublics
        ? (enfants.data?.sites.find(({ site_id }) => site_id === site.site_id)
            ?.examens_total ?? 0)
        : site.examens_total,
  }));
  const total = lignes.reduce((somme, { examens_total: n }) => somme + n, 0);
  const sansSite =
    lignes.find(({ site_id }) => site_id === null)?.examens_total ?? 0;
  const max = Math.max(1, ...lignes.map(({ examens_total: n }) => n));
  const nomAdultes = choisi.conducteurs
    ? choisi.adultes
      ? 'Adultes et conducteurs'
      : 'Conducteurs'
    : 'Adultes';
  const couleurAdultes =
    choisi.conducteurs && !choisi.adultes
      ? COULEUR_SERIE.conducteur
      : COULEUR_SERIE.adulte;
  const aAdultes = choisi.adultes || choisi.conducteurs;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Chiffre
          valeur={lignes.filter(({ site_id }) => site_id !== null).length}
          libelle="Sites actifs"
          sousTexte="ont examiné sur la période"
        />
        <Chiffre
          valeur={ecrire(total, plancher)}
          libelle="Examens"
          sousTexte={`dont « ${SANS_SITE} » : ${ecrire(sansSite, plancher)}`}
        />
      </div>

      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <CarteGraphique
          titre="Examens par site et par public"
          effectif={{ valeur: ecrire(total, plancher), unite: 'examens' }}
          lien={lienExamens}
          legende={[
            ...(aAdultes
              ? [{ libelle: nomAdultes, couleur: couleurAdultes }]
              : []),
            ...(choisi.enfants
              ? [{ libelle: 'Enfants', couleur: COULEUR_SERIE.enfant }]
              : []),
          ]}
          tableau={{
            colonnes: ['Site', nomAdultes, 'Enfants'],
            lignes: lignes.map(({ nom, examens_total: n, enfants: e }) => [
              nom,
              ecrire(n - e, plancher),
              ecrire(e, plancher),
            ]),
          }}
          vide={raisonDuVide(total, plancher)}
        >
          <div
            role="img"
            aria-label="Examens par site et par public. Les valeurs sont écrites au bout de chaque barre et dans « Voir en tableau »."
            className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-x-3 gap-y-2"
          >
            {lignes.map(({ nom, examens_total: n, enfants: e }) => (
              <div key={nom} className="contents">
                <span className="text-right text-xs text-text-secondary">
                  {nom}
                </span>
                <span className="flex items-center gap-0.5">
                  {[
                    [n - e, couleurAdultes] as const,
                    [e, COULEUR_SERIE.enfant] as const,
                  ].map(
                    ([valeur, couleur]) =>
                      valeur > 0 &&
                      !estMasque(valeur, plancher) && (
                        <span
                          key={couleur}
                          className="h-5 shrink-0"
                          style={{
                            width: `${(valeur / max) * 70}%`,
                            backgroundColor: couleur,
                          }}
                        />
                      ),
                  )}
                  <span className="ml-1.5 whitespace-nowrap text-xs font-semibold tabular-nums">
                    {ecrire(n, plancher)}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </CarteGraphique>

        <section
          aria-labelledby="synthese-sites"
          className="min-w-0 rounded-xl border border-border bg-card p-5 shadow-sm"
        >
          <h2 id="synthese-sites" className="mb-3 text-sm font-semibold">
            Tableau de synthèse
          </h2>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Site</TableHead>
                  <TableHead className="text-right">Examens</TableHead>
                  <TableHead className="text-right">Enfants</TableHead>
                  <TableHead className="text-right">Acuité moyenne</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lignes.map((site) => (
                  <TableRow key={site.nom}>
                    <TableCell className="font-medium">{site.nom}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {ecrire(site.examens_total, plancher)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {ecrire(site.enfants, plancher)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {(site.av_sample_size ?? 0) < plancher
                        ? `< ${plancher}`
                        : `${decimale(site.av_mean)}/10 · ${site.av_sample_size} ex.`}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      </div>
    </div>
  );
}
