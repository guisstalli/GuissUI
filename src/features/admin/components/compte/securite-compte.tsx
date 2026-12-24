'use client';

import type { FicheCompte } from '../../types/compte';

import { ActionSecurite } from './action-securite';
import { SectionCompte } from './section-compte';

interface SecuriteCompteProps {
  userId: number;
  fiche: FicheCompte;
}

export function SecuriteCompte({ userId, fiche }: SecuriteCompteProps) {
  const { actif, lie, joignable, second_facteur } = fiche.compte_unique;

  return (
    <SectionCompte titre="Sécurité">
      <ul className="divide-y rounded-md border">
        <ActionSecurite
          userId={userId}
          action="mot-de-passe"
          titre="Mot de passe"
          etat="La personne reçoit un lien par e-mail et choisit elle-même."
          bouton="Envoyer le lien"
          question="Envoyer un lien de mot de passe ?"
          consequence="L'ancien mot de passe reste valable tant qu'un nouveau n'est pas choisi."
          fait="Lien envoyé"
        />
        {actif && lie && joignable && (
          <ActionSecurite
            userId={userId}
            action="second-facteur"
            titre="Code de sécurité sur téléphone"
            etat={second_facteur ? 'Configuré' : 'Pas encore configuré'}
            bouton="Réinitialiser"
            question="Réinitialiser le code de sécurité ?"
            consequence="À utiliser si le téléphone est perdu ou changé. La personne est déconnectée et configure un nouveau code."
            fait="Code réinitialisé"
            desactive={!second_facteur}
          />
        )}
        <ActionSecurite
          userId={userId}
          action="deconnexion"
          titre="Sessions ouvertes"
          etat="Ferme la session sur tous ses appareils."
          bouton="Déconnecter"
          question="Déconnecter de tous les appareils ?"
          consequence="La personne devra se reconnecter partout. Une saisie non enregistrée peut être perdue."
          fait="Sessions fermées"
        />
      </ul>
    </SectionCompte>
  );
}
