import { Phone } from 'lucide-react';

import { heureCourte } from '@/components/ui/affiche/affiche';
import { CENTRE_PUBLIC } from '@/config/site-public';
import {
  enMajuscule,
  jourCourt,
  moisEtAnnee,
  nomDuJour,
} from '@/utils/dates-fr';

import type { ChoixRdv } from '../../utils/demande-rdv';

interface RecapitulatifRdvProps {
  choix: ChoixRdv;
  /** Vide quand on ne le connaît plus, après un rechargement. */
  motif: string;
  action: string;
  /** La prochaine chose à faire ; vide quand tout est prêt. */
  manque: string;
  erreur: string;
  enCours: boolean;
  idFormulaire: string;
}

/** La carte noire : ce qui est choisi, et le bouton d'envoi. */
export function RecapitulatifRdv({
  choix,
  motif,
  action,
  manque,
  erreur,
  enCours,
  idFormulaire,
}: RecapitulatifRdvProps) {
  const { date, heure } = choix;
  return (
    <aside aria-label="Votre rendez-vous" className="recap">
      <div className="carte-noire">
        <p className="se h3">Votre rendez-vous</p>
        <div className="grid min-h-[92px] grid-cols-[auto_1fr] items-start gap-4">
          <span
            className="se"
            style={{
              fontSize: 112,
              lineHeight: 0.78,
              letterSpacing: '-0.03em',
            }}
          >
            {date ? jourCourt(date).numero : '–'}
          </span>
          <span className="font-semibold leading-[1.35]">
            {date ? moisEtAnnee(date) : 'Jour à choisir'}
            {date ? (
              <span className="clair block font-normal">
                {enMajuscule(nomDuJour(date))}
                {heure ? `, ${heureCourte(heure)}` : ''}
              </span>
            ) : null}
          </span>
        </div>
        <div
          className="grid gap-1.5 pt-[18px] text-[15px]"
          style={{ borderTop: '1px solid #444', overflowWrap: 'anywhere' }}
        >
          {motif ? <span>{motif}</span> : null}
          <span className="clair">
            {CENTRE_PUBLIC.nom}, {CENTRE_PUBLIC.lieu}
          </span>
        </div>
        {erreur ? (
          <p
            role="alert"
            className="border-l-4 border-white pl-3 font-semibold"
          >
            {erreur}
          </p>
        ) : null}
        <button
          type="submit"
          form={idFormulaire}
          className="envoi"
          disabled={Boolean(manque) || enCours}
        >
          {enCours ? 'Envoi…' : action}
        </button>
        <p className="clair sm min-h-[42px]" aria-live="polite">
          {manque || 'Le centre vous confirmera l’heure par message.'}
        </p>
      </div>
      <p className="rang sm" style={{ padding: '20px 4px 0' }}>
        <Phone size={18} aria-hidden="true" />
        <span>
          Vous préférez appeler ?{' '}
          <a
            className="whitespace-nowrap font-bold no-underline"
            href={CENTRE_PUBLIC.telephoneHref}
          >
            {CENTRE_PUBLIC.telephone}
          </a>
        </span>
      </p>
    </aside>
  );
}
