export interface Site {
  id?: number;
  libelle: string;
  code: string;
  /** Absente des listes : lire la fiche du site avant de la modifier. */
  adresse?: string | null;
  is_active: boolean;
  created?: string;
  modified?: string;
}

export type SiteListResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Site[];
};
