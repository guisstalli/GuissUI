'use client';

import { paths } from '@/config/paths';
import { useAdminDashboard } from '@/features/administration/api/get-admin-dashboard';
import { dateLongue } from '@/utils/dates-fr';

import { Carte, Ligne } from './carte';

export function Assistant() {
  const tableau = useAdminDashboard();
  const trafic = tableau.data?.ai_traffic;
  const charge = trafic?.runs_per_day.reduce(
    (a, b) => (b.runs > a.runs ? b : a),
    { date: '', runs: 0 },
  );

  return (
    <Carte
      titre="Assistant IA"
      sousTitre="7 derniers jours"
      effectif={trafic && { libelle: 'Exécutions', valeur: trafic.runs_window }}
      requetes={[tableau]}
      pied={{
        texte: 'Modèles, plafonds et pauses',
        lien: "Profils de l'assistant",
        href: paths.parametres.getHref(),
      }}
    >
      <Ligne
        libelle="Jour le plus chargé"
        requete={tableau}
        valeur={
          charge?.runs
            ? `${dateLongue(charge.date)} · ${charge.runs}`
            : 'Aucune exécution'
        }
      />
    </Carte>
  );
}
