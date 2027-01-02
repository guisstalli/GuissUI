'use client';

import { useState } from 'react';

import { Segments } from './segments';

interface QuestionOuiNonProps {
  /** Question posée : nom accessible du groupe. */
  libelle: string;
  /** `null` : pas de réponse. Rien n'est alors choisi. */
  valeur: boolean | null | undefined;
  onChange: (valeur: boolean | null) => void;
  /** Propose « Non renseigné » en plus de Oui et Non. */
  nonRenseigne?: boolean;
  disabled?: boolean;
}

const OUI_NON = [
  { valeur: 'oui', libelle: 'Oui' },
  { valeur: 'non', libelle: 'Non' },
] as const;
const AVEC_NON_RENSEIGNE = [
  ...OUI_NON,
  { valeur: 'nr', libelle: 'Non renseigné' },
] as const;

/**
 * Question d'un formulaire clinique, sans réponse choisie d'avance. « Non
 * renseigné » s'enregistre comme une absence de réponse : il ne reste marqué
 * que le temps de la saisie.
 */
export function QuestionOuiNon({
  libelle,
  valeur,
  onChange,
  nonRenseigne = false,
  disabled,
}: QuestionOuiNonProps) {
  const [ditNonRenseigne, setDitNonRenseigne] = useState(false);
  return (
    <Segments
      libelle={libelle}
      usage="reponse"
      disabled={disabled}
      options={nonRenseigne ? AVEC_NON_RENSEIGNE : OUI_NON}
      valeur={
        valeur === true
          ? 'oui'
          : valeur === false
            ? 'non'
            : ditNonRenseigne
              ? 'nr'
              : null
      }
      onChange={(choix) => {
        setDitNonRenseigne(choix === 'nr');
        onChange(choix === 'nr' ? null : choix === 'oui');
      }}
    />
  );
}
