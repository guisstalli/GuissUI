import type { EventPublic } from '../../types/schemas';
import { etatJournee, FERMETURE } from '../../utils/journee';

import { LienInscription } from './lien-inscription';

/** La journée s'est fermée pendant que la personne remplissait le formulaire. */
export function AvisFermeture({ journee }: { journee: EventPublic }) {
  const etat = etatJournee(journee);
  return (
    <div className="alerte grid gap-2" role="alert">
      <p>
        <strong>
          {etat === 'ouverte'
            ? 'L’inscription se fait maintenant sur un autre site.'
            : FERMETURE[etat]}
        </strong>
      </p>
      {etat === 'ouverte' ? (
        <p>
          <LienInscription journee={journee} className="ln">
            Aller à cette inscription
          </LienInscription>
        </p>
      ) : (
        <p>
          Votre inscription n’est pas encore envoyée, et elle risque d’être
          refusée.
        </p>
      )}
    </div>
  );
}
