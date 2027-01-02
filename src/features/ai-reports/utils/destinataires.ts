import { isValidPhoneNumber } from 'react-phone-number-input';

import { normaliserTelephone } from '@/utils/phone';

export const CANAUX = [
  {
    cle: 'email',
    libelle: 'Courriel',
    champ: 'Adresses e-mail',
    exemple: 'nom@exemple.sn, autre@exemple.sn',
  },
  {
    cle: 'whatsapp',
    libelle: 'WhatsApp',
    champ: 'Numéros WhatsApp',
    exemple: '77 123 45 67, +221 76 …',
  },
] as const;

export type Canal = (typeof CANAUX)[number]['cle'];

const ADRESSE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Destinataires écrits à la suite, séparés par des virgules. Un numéro sans
 * indicatif est lu comme sénégalais et envoyé au format international.
 */
export function lireDestinataires(
  canal: Canal,
  saisie: string,
): { liste: string[]; erreur?: string } {
  const morceaux = saisie
    .split(/[\n,;]+/)
    .map((morceau) => morceau.trim())
    .filter(Boolean);
  if (morceaux.length === 0) {
    return { liste: [], erreur: 'Écrivez au moins un destinataire.' };
  }
  if (canal === 'email') {
    const faux = morceaux.find((adresse) => !ADRESSE.test(adresse));
    return faux
      ? { liste: [], erreur: `Adresse invalide : ${faux}` }
      : { liste: morceaux };
  }
  const numeros = morceaux.map(normaliserTelephone);
  const rang = numeros.findIndex((numero) => !isValidPhoneNumber(numero));
  return rang >= 0
    ? { liste: [], erreur: `Numéro invalide : ${morceaux[rang]}` }
    : { liste: numeros };
}
