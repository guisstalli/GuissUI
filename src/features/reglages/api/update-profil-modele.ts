import { api } from '@/lib/api-client';

import type { ProfilModele, Reglages, Usage } from '../types';

import { valeurDe } from './get-reglages';
import { modifierReglages } from './update-reglages';

const prefixe = (usage: Usage) => `agent_profil_${usage}_`;
const texte = (valeur: unknown) => (typeof valeur === 'string' ? valeur : '');

export const profilDe = (reglages: Reglages, usage: Usage): ProfilModele => {
  const lire = (champ: string) =>
    texte(valeurDe(reglages, prefixe(usage) + champ));
  return {
    fournisseur: lire('fournisseur'),
    modele: lire('modele'),
    niveau: lire('effort_niveau'),
  };
};

/**
 * Change le modèle d'un usage.
 *
 * Avec un fournisseur et un modèle, l'API prend le profil d'un bloc. Elle n'a
 * pas de bloc pour « celui de l'environnement » ni pour « celui du
 * fournisseur » : on vide alors les réglages un par un, le modèle avant le
 * fournisseur, seul ordre qui reste cohérent à chaque pas.
 */
export async function modifierProfil({
  usage,
  voulu,
  reglages,
  motif,
}: {
  usage: Usage;
  voulu: ProfilModele;
  reglages: Reglages;
  motif: string;
}): Promise<void> {
  const cle = (champ: string) => prefixe(usage) + champ;
  const { fournisseur, modele, niveau } = voulu;

  if (fournisseur && modele) {
    const jetons = valeurDe(reglages, cle('effort'));
    const memeModele = modele === profilDe(reglages, usage).modele;
    await api.put(
      `/reglages/profils-modele/${usage}/`,
      {
        fournisseur,
        modele,
        effort_niveau: niveau,
        // Exigés par l'API, absents de l'écran : la valeur en place, sinon le
        // défaut du serveur. Un budget de jetons ne suit pas un autre modèle.
        effort: memeModele && typeof jetons === 'number' ? jetons : 0,
        cache_ttl: texte(valeurDe(reglages, cle('cache_ttl'))) || '5m',
        motif,
      },
      { silentErrors: true },
    );
    return;
  }

  await modifierReglages(
    [
      { cle: cle('effort_niveau'), valeur: '' },
      { cle: cle('modele'), valeur: '' },
      { cle: cle('fournisseur'), valeur: fournisseur },
      { cle: cle('effort'), valeur: null },
      { cle: cle('cache_ttl'), valeur: '' },
      ...(fournisseur && niveau
        ? [{ cle: cle('effort_niveau'), valeur: niveau }]
        : []),
    ],
    motif,
  );
}
