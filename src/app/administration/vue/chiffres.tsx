'use client';

import { BandeauEchec } from '@/app/tableau-de-bord/bandeau-echec';
import { ChiffreCharge } from '@/app/tableau-de-bord/chiffre-charge';
import { paths } from '@/config/paths';
import { useAdminDashboard } from '@/features/administration/api/get-admin-dashboard';
import { useNombreEvenements } from '@/features/administration/api/get-security-audit';
import { useReglages, valeurDe } from '@/features/reglages/api/get-reglages';

import { Barres } from './carte';

const dollars = (montant: number) =>
  `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(montant)} $`;

const compter = (n: number, un: string, plusieurs: string) =>
  `${n} ${n > 1 ? plusieurs : un}`;

interface ChiffresProps {
  /** Faux quand les connexions passent par le compte unique : ailleurs. */
  compteLesEchecs: boolean;
  /** Il y a 14 et 7 jours, en ISO 8601. */
  semaineAvant: { du: string; au: string };
}

/** Les quatre chiffres du matin. */
export function Chiffres({ compteLesEchecs, semaineAvant }: ChiffresProps) {
  const tableau = useAdminDashboard();
  const avant = useNombreEvenements({
    event: 'LOGIN_FAILED',
    date_from: semaineAvant.du,
    date_to: semaineAvant.au,
  });
  const reglages = useReglages();

  const { users, activity, ai_traffic, security } = tableau.data ?? {};
  const sites = tableau.data?.sites_activity ?? [];
  const parJour =
    activity?.examens_per_day.map(
      ({ adultes, enfants }) => adultes + enfants,
    ) ?? [];
  const plafond =
    reglages.data &&
    Number(valeurDe(reglages.data, 'agent_plafond_depense_mensuelle_usd'));
  const refus = compter(
    security?.access_denied_7d ?? 0,
    'accès refusé',
    'accès refusés',
  );

  return (
    <section aria-label="Chiffres des 7 derniers jours" className="space-y-3">
      <BandeauEchec requetes={[tableau]} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {compteLesEchecs ? (
          <ChiffreCharge
            requete={tableau}
            valeur={security?.login_failed_7d}
            libelle="Connexions échouées"
            sousTexte={`7 derniers jours · ${
              avant.data === undefined
                ? ''
                : `${avant.data} la semaine d'avant · `
            }${refus}`}
            href={paths.administration.security.getHref()}
          />
        ) : (
          <ChiffreCharge
            requete={tableau}
            valeur={security?.access_denied_7d}
            libelle="Accès refusés"
            sousTexte="7 derniers jours · les connexions se suivent dans le compte unique"
            href={paths.administration.security.getHref()}
          />
        )}
        <ChiffreCharge
          requete={tableau}
          valeur={users?.active}
          unite={`sur ${users?.total ?? 0}`}
          libelle="Comptes actifs"
          sousTexte={compter(users?.inactive ?? 0, 'désactivé', 'désactivés')}
          href={paths.admin.users.getHref()}
        />
        <ChiffreCharge
          requete={tableau}
          valeur={activity?.examens_window}
          libelle="Examens enregistrés"
          sousTexte={
            <>
              <Barres valeurs={parJour} className="my-1.5 h-6 w-28" />7 derniers
              jours
              {sites.length > 0 &&
                ` · ${sites.map(({ label, count }) => `${label} ${count}`).join(' · ')}`}
            </>
          }
        />
        <ChiffreCharge
          requete={tableau}
          valeur={ai_traffic && dollars(ai_traffic.cost_usd_window)}
          libelle="Dépense IA"
          sousTexte={`7 derniers jours${
            plafond ? ` · plafond du mois ${dollars(plafond)}` : ''
          }`}
          href={paths.parametres.getHref()}
        />
      </div>
    </section>
  );
}
