import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

interface ChampProps {
  id: string;
  libelle: string;
  facultatif?: boolean;
  aide?: string;
  erreur?: string;
  /** Reçoit les attributs qui relient le champ à son aide et à son erreur. */
  children: (attributs: {
    id: string;
    className: string;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
  }) => ReactNode;
}

/** Un champ de formulaire public : étiquette, aide et erreur reliées à la saisie. */
export function Champ({
  id,
  libelle,
  facultatif,
  aide,
  erreur,
  children,
}: ChampProps) {
  const idAide = aide ? `${id}-aide` : '';
  const idErreur = erreur ? `${id}-erreur` : '';
  return (
    <div className="ch">
      <label htmlFor={id}>
        {libelle}
        {facultatif ? <span> (facultatif)</span> : null}
      </label>
      {children({
        id,
        className: 'in',
        'aria-invalid': Boolean(erreur),
        'aria-describedby':
          [idErreur, idAide].filter(Boolean).join(' ') || undefined,
      })}
      {erreur ? (
        <p className="er" id={idErreur}>
          <CircleAlert size={16} aria-hidden="true" />
          {erreur}
        </p>
      ) : null}
      {aide ? (
        <span className="cap" id={idAide}>
          {aide}
        </span>
      ) : null}
    </div>
  );
}
