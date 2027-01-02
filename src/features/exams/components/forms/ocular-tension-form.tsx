'use client';

import { avisTension } from '../../utils/avis-tension';

import { CarteMesure } from './carte-mesure';

interface OcularTensionFormProps {
  namePrefix?: string;
}

/** Tension oculaire, commune à l'adulte et à l'enfant. */
export function OcularTensionForm({ namePrefix = '' }: OcularTensionFormProps) {
  return (
    <CarteMesure
      titre="Tension oculaire"
      sousTitre="Mesurée"
      unite="mmHg"
      prefixe={namePrefix ? `${namePrefix}.` : ''}
      avis={avisTension}
    />
  );
}
