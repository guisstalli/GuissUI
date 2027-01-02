/** Texte comparable dans une recherche : sans accent ni majuscule. */
export const sansAccent = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
