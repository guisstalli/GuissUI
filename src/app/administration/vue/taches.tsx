'use client';

import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { paths } from '@/config/paths';
import { useLots } from '@/features/administration/api/get-lots';
import { useHistoriqueNettoyage } from '@/features/qualite/api/nettoyage';
import { useMyCapabilities } from '@/lib/capabilities';
import { dateLongue } from '@/utils/dates-fr';

import { Carte, Ligne } from './carte';

const ETATS = {
  applique: 'fait',
  simulation: 'essai sans écriture',
  restaure: 'fait, puis annulé',
  echoue: 'en échec',
} as const;

function Automatisations({ depuis }: { depuis: string }) {
  const lots = useLots();
  const recents = (lots.data ?? []).filter(
    ({ created }) => Date.parse(created) >= Date.parse(depuis),
  );
  const defaits = recents.filter(({ statut }) => statut === 'defait').length;
  return (
    <div>
      <LibelleSection>Réservé au super-utilisateur</LibelleSection>
      <Ligne
        libelle="Écritures des automatisations · 7 jours"
        requete={lots}
        valeur={`${recents.length} lot${recents.length > 1 ? 's' : ''} · ${defaits} défait${defaits > 1 ? 's' : ''}`}
      />
    </div>
  );
}

/** Le seul passage automatique dont l'API garde la trace est le nettoyage. */
export function Taches({ depuis }: { depuis: string }) {
  const { data: droits } = useMyCapabilities();
  const nettoyages = useHistoriqueNettoyage();
  const dernier = (nettoyages.data ?? [])
    .filter(({ declencheur }) => declencheur === 'automatique')
    .reduce<
      (typeof nettoyages.data & object)[number] | undefined
    >((a, b) => (!a || b.lance_le > a.lance_le ? b : a), undefined);

  return (
    <Carte
      titre="Tâches de fond"
      sousTitre="Dernier passage connu"
      requetes={[nettoyages]}
      pied={{
        texte: 'Ce que chaque nettoyage a changé',
        lien: 'Qualité des données',
        href: paths.administration.dataQuality.getHref(),
      }}
    >
      <Ligne
        libelle="Nettoyage automatique des doublons"
        requete={nettoyages}
        valeur={
          dernier
            ? `${dateLongue(dernier.lance_le.slice(0, 10))} · ${ETATS[dernier.statut]}`
            : 'Aucun passage'
        }
        ton={dernier?.statut === 'echoue' ? 'danger' : 'neutre'}
      />
      {droits?.is_superuser && <Automatisations depuis={depuis} />}
    </Carte>
  );
}
