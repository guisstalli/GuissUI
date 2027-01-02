/** Une inscription, telle que la rend l'API au personnel. */
export interface Inscription {
  id: number;
  numero_inscription: string;
  nom: string;
  prenom: string;
  phone_number: string | null;
  statut: 'inscrit' | 'present' | 'absent' | 'annule';
  presente_at: string | null;
}
