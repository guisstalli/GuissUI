function aplatir(valeur: unknown, chemin: string): [string, string][] {
  if (typeof valeur === 'string') return [[chemin, valeur]];
  if (Array.isArray(valeur)) {
    const textes = valeur.filter((v): v is string => typeof v === 'string');
    return textes.length > 0 ? [[chemin, textes.join(' ')]] : [];
  }
  if (typeof valeur === 'object' && valeur !== null) {
    return Object.entries(valeur).flatMap(([cle, v]) =>
      aplatir(v, chemin ? `${chemin}.${cle}` : cle),
    );
  }
  return [];
}

/**
 * Erreurs de validation de l'API, champ par champ (« driver_data.type_permis »).
 * Vide quand le refus ne vise aucun champ.
 */
export function erreursParChamp(erreur: unknown): Record<string, string> {
  if (typeof erreur !== 'object' || erreur === null) return {};
  const data = (erreur as { data?: unknown }).data;
  if (typeof data !== 'object' || data === null) return {};
  const { extra, detail } = data as {
    extra?: { fields?: unknown };
    detail?: unknown;
  };
  const champs = extra?.fields ?? detail;
  if (typeof champs !== 'object' || champs === null || Array.isArray(champs)) {
    return {};
  }
  return Object.fromEntries(aplatir(champs, ''));
}
