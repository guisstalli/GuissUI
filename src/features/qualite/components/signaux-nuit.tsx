'use client';

import { Skeleton } from '@/components/ui/skeleton';

import { useDetecteurs } from '../api/get-detecteurs';
import type { Constat } from '../types/types';

import { EchecChargement } from './echec-chargement';
import { BadgeGravite } from './gravite';

const TITRES: Record<string, string> = {
  nuit_rupture_collecte: 'Rupture de collecte',
  nuit_ecart_aux_pairs: "Site qui s'écarte de ses pairs",
  nuit_codes_sentinelles: 'Codes « non mesuré » saisis comme des valeurs',
  nuit_recopie_od_og: "Œil droit recopié sur l'œil gauche",
  nuit_huitiemes_de_dioptrie:
    'Valeurs en huitièmes de dioptrie (autoréfractomètre)',
};
const MESURES: Record<string, string> = {
  tension: 'tension oculaire',
  pachymetrie: 'pachymétrie',
  acuite: 'acuité',
  sphere: 'sphère',
};
const INDICATEURS: Record<string, string> = {
  renseignee: 'mesure renseignée',
  zero: 'zéros',
  non_renseignee: 'mesure non renseignée',
};

interface SignauxNuitProps {
  nomDuSite: (id: number | null) => string;
  /** Effectif minimal affiché : en dessous, « < 10 ». */
  plancher: number;
  /** Examens comparés avant et après une rupture (réglage du serveur). */
  fenetre?: number;
}

/** Ce que les détecteurs de séries relèvent : où regarder, sans conclure. */
export function SignauxNuit({
  nomDuSite,
  plancher,
  fenetre,
}: SignauxNuitProps) {
  const detecteurs = useDetecteurs();
  if (detecteurs.isPending) return <Skeleton className="h-72 rounded-xl" />;
  if (!detecteurs.data) {
    return (
      <EchecChargement
        quoi="Les signaux n'ont pas pu être chargés."
        onReessayer={detecteurs.refetch}
      />
    );
  }

  const ecrire = (n: number | undefined) =>
    n !== undefined && n > 0 && n < plancher ? `moins de ${plancher}` : `${n}`;
  const pourcent = (part = 0) => `${Math.round(part * 100)} %`;
  const phrase = (code: string, constat: Constat): string => {
    const sujet = `${nomDuSite(constat.site_id)} — ${MESURES[constat.mesure] ?? constat.mesure}`;
    const indicateur = constat.indicateur
      ? ` (${INDICATEURS[constat.indicateur] ?? constat.indicateur})`
      : '';
    switch (code) {
      case 'nuit_rupture_collecte': {
        const date = constat.date?.split('-').reverse().join('/');
        // Un pourcentage ne se donne qu'avec l'effectif qui le porte.
        return fenetre !== undefined && fenetre >= plancher
          ? `${sujet}${indicateur} : de ${pourcent(constat.avant)} à ${pourcent(constat.apres)} depuis le ${date} (fenêtre de ${fenetre} examens)`
          : `${sujet}${indicateur} : rupture depuis le ${date}`;
      }
      case 'nuit_ecart_aux_pairs':
        return `${sujet}${indicateur} : écart aux autres sites sur ${constat.examens} examens`;
      case 'nuit_codes_sentinelles':
        return `${sujet} : ${ecrire(constat.valeurs)} codes « non mesuré » sur ${constat.renseignees} valeurs`;
      case 'nuit_recopie_od_og':
        return `${sujet} : ${ecrire(constat.identiques)} paires identiques sur ${constat.paires}`;
      case 'nuit_huitiemes_de_dioptrie':
        return `${sujet} : ${ecrire(constat.huitiemes)} valeurs en huitièmes sur ${constat.renseignees}`;
      default:
        return sujet;
    }
  };
  const total = detecteurs.data.reduce(
    (somme, { constats }) => somme + constats.length,
    0,
  );

  return (
    <section
      aria-labelledby="signaux-nuit"
      className="rounded-xl border border-border bg-card p-5 shadow-sm"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 id="signaux-nuit" className="text-sm font-semibold">
            Signaux de la nuit
          </h2>
          <p className="text-xs text-muted-foreground">
            Tous les examens · un écart est un signal à regarder, pas une erreur
          </p>
        </div>
        <p className="text-right text-xs text-muted-foreground">
          Constats{' '}
          <strong className="block text-lg font-bold tabular-nums leading-6 text-foreground">
            {total}
          </strong>
        </p>
      </div>
      <ul className="divide-y divide-border">
        {detecteurs.data.map(({ code, gravite, constats }) => (
          <li
            key={code}
            className="grid gap-2 py-3 text-sm md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
          >
            <div className="space-y-1">
              <h3 className="font-medium">{TITRES[code] ?? code}</h3>
              <BadgeGravite gravite={gravite} />
            </div>
            {constats.length === 0 ? (
              <p className="text-muted-foreground">Aucun constat.</p>
            ) : (
              <ul className="space-y-1">
                {constats.map((constat, i) => (
                  <li key={i}>{phrase(code, constat)}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
