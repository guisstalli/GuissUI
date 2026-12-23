import { CalendarPlus } from 'lucide-react';
import Link from 'next/link';

import { TitreFocus } from '@/components/public/titre-focus/titre-focus';
import { paths } from '@/config/paths';
import { telechargerAgenda } from '@/utils/agenda';
import { dateLongue } from '@/utils/dates-fr';

import type { EventPublic, InscriptionConfirmation } from '../../types/schemas';
import { entreeAgenda } from '../../utils/journee';

interface InscriptionFaiteProps {
  journee: EventPublic;
  confirmation: InscriptionConfirmation;
  onAutre: () => void;
}

export function InscriptionFaite({
  journee,
  confirmation,
  onAutre,
}: InscriptionFaiteProps) {
  const numero = confirmation.numero_inscription;
  return (
    <div className="pile" style={{ gap: 26 }}>
      <TitreFocus className="se titre-page">Votre place est gardée</TitreFocus>
      <p className="le">
        Montrez ce numéro à l’accueil, le {dateLongue(journee.date_event)}.
      </p>
      <p className="numero">{numero}</p>
      <div className="actions">
        <button
          type="button"
          className="bt"
          onClick={() => telechargerAgenda(entreeAgenda(journee, numero))}
        >
          <CalendarPlus size={18} aria-hidden="true" />
          Ajouter à mon agenda
        </button>
        <button type="button" className="bt s" onClick={onAutre}>
          Inscrire une autre personne
        </button>
      </div>
      {confirmation.token_annulation ? (
        <Link
          className="ln"
          href={paths.events.publicRegistrationCancel.getHref(
            confirmation.token_annulation,
          )}
        >
          Annuler mon inscription
        </Link>
      ) : null}
    </div>
  );
}
