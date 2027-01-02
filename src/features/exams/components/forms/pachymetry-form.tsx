'use client';

import { useFormContext, useWatch } from 'react-hook-form';

import { avisPachymetrie } from '../../utils/avis-tension';

import { CarteMesure } from './carte-mesure';

interface PachymetryFormProps {
  namePrefix?: string;
}

/**
 * Pachymétrie, commune à l'adulte et à l'enfant : l'épaisseur de la cornée, et
 * la tension en mmHg donnée avec elle. Deux cartes, à poser dans la même grille
 * que la tension oculaire.
 */
export function PachymetryForm({ namePrefix = '' }: PachymetryFormProps) {
  const form = useFormContext();
  const prefix = namePrefix ? `${namePrefix}.` : '';
  const [od, og] = useWatch({
    control: form.control,
    name: [`${prefix}od`, `${prefix}og`],
  });
  return (
    <>
      <CarteMesure
        titre="Pachymétrie"
        sousTitre="Épaisseur de la cornée"
        unite="µm"
        prefixe={prefix}
        avis={avisPachymetrie}
      />
      <CarteMesure
        titre="Tension oculaire (TO)"
        sousTitre="Avec la pachymétrie"
        unite="mmHg"
        prefixe={`${prefix}cto_`}
        avis={(_, oeil) =>
          typeof (oeil === 'od' ? od : og) === 'number'
            ? null
            : 'Pachymétrie non saisie pour cet œil : vérifiez.'
        }
      />
    </>
  );
}
