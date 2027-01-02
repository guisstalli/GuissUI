'use client';

import { Badge } from '@/components/ui/badge';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { LienExplorer } from '@/components/ui/lien-explorer/lien-explorer';
import { LigneLien, ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';
import { useAOrienter } from '@/features/a-relire/api/get-a-orienter';
import { useARelireParAnciennete } from '@/features/a-relire/api/get-a-relire';
import { useARelireComptes } from '@/features/a-relire/api/get-a-relire-comptes';
import { useRelecturesSuggerees } from '@/features/a-relire/api/get-relectures-suggerees';
import {
  LIBELLES_LISTE,
  LISTES_RELECTURE,
  type Motif,
} from '@/features/a-relire/types/schemas';
import {
  LIBELLES_TYPE,
  jourEcrit,
  lienExamen,
  nomPatient,
} from '@/features/a-relire/utils/examen';
import { useRdvDuJour } from '@/features/appointments/api/get-rdv-du-jour';
import { LignesRdv } from '@/features/appointments/components/lignes-rdv';
import { resumerJournee } from '@/features/appointments/utils/journee';
import { useDashboard } from '@/features/dashboard/api/get-dashboard';
import { useNombreArbitrages } from '@/features/qualite/api/get-arbitrages';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';
import { aujourdhui, plusJours } from '@/utils/dates-fr';

import { BandeauEchec } from './bandeau-echec';
import { ChiffreCharge } from './chiffre-charge';
import { ExamensDeLaSemaine } from './examens-de-la-semaine';

const LIGNES_VISIBLES = 7;
const RDV_VISIBLES = 5;

// Les motifs que la liste « à lire et conclure » ne montre pas. Ils restent en
// vue : un drapeau rouge jamais ouvert ne doit pas attendre qu'on le cherche.
const AUTRES_MOTIFS: Partial<Record<Motif, string>> = {
  drapeau_rouge: 'drapeaux rouges jamais ouverts',
  conclusion_a_valider: 'conclusions à valider',
  conclusion_a_viser: 'conclusions à viser',
  signale_qualite: 'signalés',
};

/** Médecin et super-utilisateur : ce qui attend une lecture, puis le reste. */
export function VueMedecin() {
  const { user } = useUser();
  const { data: capacites } = useMyCapabilities();
  const peutArbitrer = hasCapability(capacites, CAPABILITY.QUALITY_ARBITRATE);
  const litRendezVous = hasPermission(user, 'appointments:view');

  const dashboard = useDashboard();
  const aConclure = useARelireParAnciennete('sans_conclusion');
  const comptes = useARelireComptes();
  const relectures = useRelecturesSuggerees();
  const aOrienter = useAOrienter();
  const arbitrages = useNombreArbitrages({ enabled: peutArbitrer });
  const rdv = useRdvDuJour({ enabled: litRendezVous });

  const limite = plusJours(aujourdhui(), -7);
  const examens = aConclure.data?.results ?? [];
  const anciens = examens.filter(({ date }) => date < limite).length;
  const nAConclure = aConclure.data?.count ?? 0;
  // Liste coupée : les plus anciens peuvent être dans ce qui n'est pas lu.
  const lectureLimitee = examens.length < nAConclure;

  const autres = Object.entries(AUTRES_MOTIFS)
    .map(([motif, libelle]) => ({
      libelle,
      n: comptes.data?.par_motif[motif] ?? 0,
    }))
    .filter(({ n }) => n > 0);
  const drapeaux = comptes.data?.par_motif.drapeau_rouge ?? 0;

  const nParListe = (liste: (typeof LISTES_RELECTURE)[number]) =>
    relectures.data?.examens.filter(({ listes }) => listes.includes(liste))
      .length ?? 0;
  const detailRelectures = LISTES_RELECTURE.map((liste) => ({
    libelle: LIBELLES_LISTE[liste].toLowerCase(),
    n: nParListe(liste),
  })).filter(({ n }) => n > 0);

  const orienter = aOrienter.data;
  // Au-delà de 200 personnes, l'API ne rend pas toutes les lignes : un compte
  // partiel serait faux, on ne l'écrit pas.
  const sansStade =
    orienter && orienter.results.length === orienter.count
      ? orienter.results.filter((p) => p.stade_non_renseigne).length
      : 0;

  const journee = rdv.data && resumerJournee(rdv.data);

  return (
    <div className="flex flex-col gap-7">
      <BandeauEchec
        requetes={[
          dashboard,
          aConclure,
          comptes,
          relectures,
          aOrienter,
          arbitrages,
          rdv,
        ]}
      />

      <div className="grid items-start gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-label="À lire et conclure" className="min-w-0 space-y-4">
          <ChiffreCharge
            requete={aConclure}
            valeur={nAConclure}
            unite={nAConclure > 1 ? 'examens' : 'examen'}
            libelle={
              'à lire et conclure' +
              (anciens > 0
                ? ` · ${lectureLimitee ? 'au moins ' : ''}${anciens} depuis plus de 7 jours`
                : '')
            }
            ton={anciens > 0 ? 'surveiller' : 'neutre'}
            href={paths.aRelire.getHref('sans_conclusion')}
          />
          {aConclure.isPending ? (
            <Skeleton className="h-48" />
          ) : (
            aConclure.data &&
            (examens.length === 0 ? (
              <EtatVide>Aucun examen n&apos;attend votre lecture.</EtatVide>
            ) : (
              <div>
                <p className="mb-1.5 text-xs text-muted-foreground">
                  Mesures faites, sans conclusion
                  {lectureLimitee
                    ? `. ${examens.length} ${examens.length > 1 ? 'examens lus' : 'examen lu'} sur ${nAConclure} : de plus anciens peuvent manquer ici.`
                    : ', du plus ancien au plus récent'}
                </p>
                <ListeLignes aria-label="Examens à lire et conclure">
                  {examens.slice(0, LIGNES_VISIBLES).map((examen) => (
                    <li key={`${examen.type_examen}-${examen.examen_id}`}>
                      <LigneLien
                        href={lienExamen(examen)}
                        className="grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_80px_minmax(0,1fr)_auto]"
                      >
                        <span className="truncate font-semibold">
                          {nomPatient(examen) ||
                            `Dossier n° ${examen.patient_id}`}
                        </span>
                        <span>
                          <Badge variant={examen.type_examen}>
                            {LIBELLES_TYPE[examen.type_examen]}
                          </Badge>
                        </span>
                        <span className="truncate text-muted-foreground">
                          {examen.site_nom}
                        </span>
                        <span className="text-right tabular-nums">
                          <span className="text-muted-foreground">
                            Examen du {jourEcrit(examen.date)}
                          </span>
                          {examen.date < limite && (
                            <span className="ml-1.5 text-xs font-semibold text-warning">
                              plus de 7 jours
                            </span>
                          )}
                        </span>
                      </LigneLien>
                    </li>
                  ))}
                </ListeLignes>
                {nAConclure > LIGNES_VISIBLES && (
                  <LienExplorer
                    href={paths.aRelire.getHref('sans_conclusion')}
                    className="mt-3"
                  >
                    Voir les {nAConclure} examens
                  </LienExplorer>
                )}
              </div>
            ))
          )}
        </section>

        <aside aria-label="Aussi à faire" className="flex flex-col gap-4">
          <ChiffreCharge
            requete={comptes}
            valeur={comptes.data?.total}
            libelle="Examens à relire"
            sousTexte={
              autres.length > 0
                ? `dont ${autres.map(({ n, libelle }) => `${libelle} ${n}`).join(' · ')}`
                : 'aucun drapeau rouge ni conclusion en attente'
            }
            ton={drapeaux > 0 ? 'anormal' : 'neutre'}
            href={paths.aRelire.examens.getHref()}
          />
          <ChiffreCharge
            requete={relectures}
            valeur={relectures.data?.total}
            libelle="Relectures suggérées"
            sousTexte={`sans diagnostic, 4 dernières semaines${
              detailRelectures.length > 0
                ? ` : ${detailRelectures.map(({ n, libelle }) => `${libelle} ${n}`).join(' · ')}`
                : ''
            }`}
            ton={relectures.data?.total ? 'surveiller' : 'neutre'}
            href={paths.aRelire.getHref()}
          />
          <ChiffreCharge
            requete={aOrienter}
            valeur={orienter?.count}
            libelle="À orienter"
            sousTexte={
              orienter &&
              `meilleur œil < ${orienter.seuil_dixiemes}/10 · conducteurs compris · 4 dernières semaines${
                sansStade > 0 ? ` · dont ${sansStade} sans stade` : ''
              }`
            }
            ton={orienter?.count ? 'anormal' : 'neutre'}
            href={paths.aRelire.getHref()}
          />
          {peutArbitrer && arbitrages.data !== null && (
            <ChiffreCharge
              requete={arbitrages}
              valeur={arbitrages.data}
              libelle="Valeurs à arbitrer"
              sousTexte="deux examens, deux valeurs"
              ton={arbitrages.data ? 'surveiller' : 'neutre'}
              href={paths.administration.arbitrations.getHref()}
            />
          )}
        </aside>
      </div>

      <div className="grid items-start gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ExamensDeLaSemaine />
        <div className="flex min-w-0 flex-col gap-7">
          <ChiffreCharge
            requete={dashboard}
            valeur={dashboard.data?.examens.today.total}
            libelle="Examens aujourd'hui"
            sousTexte={
              dashboard.data &&
              `${dashboard.data.examens.today.adult} adultes · ${dashboard.data.examens.today.child} enfants`
            }
            href={paths.exams.list.getHref()}
          />
          {litRendezVous && (
            <section aria-labelledby="prochains-rdv">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <h2 id="prochains-rdv" className="text-lg font-semibold">
                  Prochains rendez-vous
                </h2>
                {journee && (
                  <span className="text-[13px] tabular-nums text-muted-foreground">
                    {journee.maintenus.length} aujourd&apos;hui
                  </span>
                )}
              </div>
              {rdv.isPending ? (
                <Skeleton className="h-32" />
              ) : !journee ? (
                <p className="text-[13px] text-danger">
                  Rendez-vous indisponibles. Ce n&apos;est pas une journée vide.
                </p>
              ) : journee.aVenir.length === 0 ? (
                <EtatVide>Aucun rendez-vous à venir aujourd&apos;hui.</EtatVide>
              ) : (
                <LignesRdv
                  libelle="Prochains rendez-vous"
                  rendezVous={journee.aVenir.slice(0, RDV_VISIBLES)}
                />
              )}
              {journee && journee.passes > 0 && (
                <LienExplorer
                  href={paths.rdv.staff.agenda.getHref()}
                  className="mt-3"
                >
                  Présents : {journee.presents} sur {journee.passes} rendez-vous
                  passés
                </LienExplorer>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
