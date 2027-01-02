/** Titres des recettes de rapport, tels que la maquette les écrit. */
const TITRES: Record<string, string> = {
  journee_consultation: 'Journée de consultation',
  periodic_secaa: 'Activités de campagne (type SECAA)',
  single_site: "Bilan d'un site",
  comparative_sites: 'Comparatif des sites',
};

/** Une demande libre n'a pas de type ; un type inconnu garde un titre neutre. */
export const titreDuRapport = (type: string | null | undefined): string =>
  type ? (TITRES[type] ?? 'Rapport') : 'Autre demande';
