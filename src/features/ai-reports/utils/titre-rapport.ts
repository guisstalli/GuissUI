/** Recettes de rapport proposées, avec les titres de la maquette. */
export const TYPES_DE_RAPPORT: Record<string, string> = {
  journee_consultation: 'Journée de consultation',
  periodic_secaa: 'Activités de campagne (type SECAA)',
  single_site: "Bilan d'un site",
  comparative_sites: 'Comparatif des sites',
};

/** Une demande libre n'a pas de type ; un type inconnu garde un titre neutre. */
export const titreDuRapport = (type: string | null | undefined): string =>
  type ? (TYPES_DE_RAPPORT[type] ?? 'Rapport') : 'Autre demande';

const jour = (iso: string) => iso.split('-').reverse().join('/');

/** La période demandée, telle qu'elle suit le titre du rapport. */
export function periodeDuRapport(filtres: Record<string, unknown>): string {
  const { date_start: debut, date_end: fin } = filtres;
  if (typeof debut !== 'string' || typeof fin !== 'string') return '';
  return debut === fin
    ? `du ${jour(debut)}`
    : `du ${jour(debut)} au ${jour(fin)}`;
}

/** « 26/10/2026 à 11 h 25 » */
export const dateEtHeure = (iso: string): string => {
  const date = new Date(iso);
  const heure = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${date.toLocaleDateString('fr-FR')} à ${heure.replace(':', ' h ')}`;
};
