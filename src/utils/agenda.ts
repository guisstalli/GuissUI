export interface EntreeAgenda {
  identifiant: string;
  titre: string;
  /** « AAAA-MM-JJ ». */
  date: string;
  dateFin?: string | null;
  heureDebut: string;
  heureFin: string;
  lieu: string;
  description?: string;
}

const proteger = (texte: string) =>
  texte
    .replace(/\\/g, '\\\\')
    .replace(/([,;])/g, '\\$1')
    .replace(/\r?\n/g, '\\n');

// Heure de Dakar = temps universel toute l'année : le « Z » suffit.
const horodatage = (date: string, heure: string) =>
  `${date.replace(/-/g, '')}T${heure.slice(0, 5).replace(':', '')}00Z`;

/** Contenu d'un fichier .ics, lisible par tous les agendas. */
export function fichierAgenda(entree: EntreeAgenda): string {
  const maintenant = new Date().toISOString();
  const lignes = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Guiss//Agenda//FR',
    'BEGIN:VEVENT',
    `UID:${proteger(entree.identifiant)}@guiss`,
    `DTSTAMP:${horodatage(maintenant.slice(0, 10), maintenant.slice(11, 16))}`,
    `DTSTART:${horodatage(entree.date, entree.heureDebut)}`,
    `DTEND:${horodatage(entree.dateFin || entree.date, entree.heureFin)}`,
    `SUMMARY:${proteger(entree.titre)}`,
    `LOCATION:${proteger(entree.lieu)}`,
    ...(entree.description
      ? [`DESCRIPTION:${proteger(entree.description)}`]
      : []),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ];
  return lignes.join('\r\n');
}

export function telechargerAgenda(entree: EntreeAgenda): void {
  const adresse = URL.createObjectURL(
    new Blob([fichierAgenda(entree)], { type: 'text/calendar;charset=utf-8' }),
  );
  const lien = document.createElement('a');
  lien.href = adresse;
  lien.download = `${entree.identifiant}.ics`;
  document.body.append(lien);
  lien.click();
  lien.remove();
  URL.revokeObjectURL(adresse);
}
