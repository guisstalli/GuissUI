import { useCallback, useRef } from 'react';

/** UUID v4. `crypto.randomUUID` n'existe qu'en HTTPS ou sur localhost. */
function uuidV4(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const octets = crypto.getRandomValues(new Uint8Array(16));
  const hexa = Array.from(octets, (octet, i) => {
    const valeur =
      i === 6 ? (octet % 16) + 0x40 : i === 8 ? (octet % 64) + 0x80 : octet;
    return valeur.toString(16).padStart(2, '0');
  }).join('');
  return hexa.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

/**
 * Identifiant d'une tentative d'enregistrement.
 *
 * Renvoyer le MÊME contenu garde la même clé : l'API reconnaît la fiche déjà
 * créée au lieu d'en créer une autre. Un contenu modifié est une autre
 * tentative, et une fiche enregistrée clôt la sienne (`oublier`).
 */
export function useCleEnvoi() {
  const tentative = useRef<{ contenu: string; cle: string } | null>(null);

  const clePour = useCallback((donnees: unknown): string => {
    const contenu = JSON.stringify(donnees);
    if (tentative.current?.contenu !== contenu) {
      tentative.current = { contenu, cle: uuidV4() };
    }
    return tentative.current.cle;
  }, []);

  const oublier = useCallback(() => {
    tentative.current = null;
  }, []);

  return { clePour, oublier };
}
