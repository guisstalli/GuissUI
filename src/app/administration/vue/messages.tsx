'use client';

import { paths } from '@/config/paths';
import { useNombreMessages } from '@/features/administration/api/get-nombre-messages';
import { useSenders } from '@/features/agent-channels/api/get-senders';

import { Carte, Ligne } from './carte';

/** Les canaux de l'assistant, sans destinataire ni texte. */
export function Messages({ jour }: { jour: string }) {
  const remis = useNombreMessages({
    direction: 'out',
    status: 'delivered',
    date_from: jour,
  });
  const nonRemis = useNombreMessages({
    direction: 'out',
    status: 'failed',
    date_from: jour,
  });
  const inconnus = useNombreMessages({
    direction: 'in',
    status: 'rejected',
    date_from: jour,
  });
  const liaisons = useSenders();
  const enAttente = (liaisons.data ?? []).filter(
    ({ confirmed }) => !confirmed,
  ).length;

  return (
    <Carte
      titre="Messages et canaux"
      sousTitre="7 derniers jours · ni destinataire ni texte ici"
      effectif={
        nonRemis.data === undefined
          ? undefined
          : { libelle: 'Non remis', valeur: nonRemis.data }
      }
      requetes={[remis, nonRemis, inconnus, liaisons]}
      pied={{
        texte: 'Texte des conversations, pour dépanner',
        lien: 'Canaux IA',
        href: paths.agentChannels.manage.getHref(),
      }}
    >
      <div>
        <Ligne
          libelle="Réponses de l'assistant remises"
          requete={remis}
          valeur={remis.data}
        />
        <Ligne
          libelle="Réponses de l'assistant non remises"
          requete={nonRemis}
          valeur={nonRemis.data}
          ton={nonRemis.data ? 'danger' : 'neutre'}
        />
        <Ligne
          libelle="Messages d'expéditeurs inconnus"
          sous="Refusés sans réponse"
          requete={inconnus}
          valeur={inconnus.data}
          ton={inconnus.data ? 'alerte' : 'neutre'}
        />
        <Ligne
          libelle="Liaisons en attente de code"
          requete={liaisons}
          valeur={enAttente}
          ton={enAttente ? 'alerte' : 'neutre'}
        />
      </div>
    </Carte>
  );
}
