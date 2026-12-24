import { isValidPhoneNumber, parsePhoneNumber } from 'react-phone-number-input';
import { z } from 'zod';

/**
 * Schéma Zod pour un numéro de téléphone **optionnel** au format E.164.
 *
 * Règle métier : `phone_number` est toujours optionnel.
 * - Vide / absent (`''`, `null`, `undefined`) → accepté, normalisé en `undefined`.
 * - Renseigné → doit être un numéro valide (format E.164, ex: `+221771234567`).
 *
 * @example
 * const schema = z.object({ phone_number: optionalPhoneSchema });
 */
export const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((value) => (value ? value : undefined))
  .refine((value) => !value || isValidPhoneNumber(value), {
    message: 'Numéro de téléphone invalide',
  });

/**
 * Numéro saisi librement, ramené au format E.164 (« 77 123 45 67 » devient
 * « +221771234567 »). Sans indicatif, il est lu comme un numéro sénégalais.
 * Une saisie illisible est rendue telle quelle : la validation la signale.
 */
export function normaliserTelephone(saisie: string): string {
  const texte = saisie.trim().replace(/^00/, '+');
  if (!texte) return '';
  const chiffres = texte.replace(/\D/g, '');
  const avecIndicatif =
    texte.startsWith('+') || /^221\d{9}$/.test(chiffres)
      ? `+${chiffres}`
      : `+221${chiffres}`;
  return parsePhoneNumber(avecIndicatif)?.number ?? texte;
}
