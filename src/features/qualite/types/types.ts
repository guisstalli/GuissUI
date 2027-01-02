import { z } from 'zod';

/**
 * Gravité d'une anomalie de saisie.
 *
 * On distingue trois niveaux parce qu'ils appellent des réactions distinctes :
 * `critique` exige une reprise immédiate (les données se dispersent),
 * `majeure` fausse les analyses, `mineure` encombre sans nuire.
 * Seules les deux premières déclenchent une alerte — une alerte que l'on
 * apprend à ignorer ne sert à rien.
 */
export const graviteSchema = z.enum(['critique', 'majeure', 'mineure']);
export type Gravite = z.infer<typeof graviteSchema>;

/**
 * `examens` = la saisie d'une séance ; `dossiers` = la cohérence d'une fiche
 * patient ou conducteur. Les deux ne se corrigent pas au même endroit ni par
 * les mêmes personnes, d'où deux sections distinctes à l'écran.
 */
export const familleSchema = z.enum(['examens', 'dossiers']);
export type Famille = z.infer<typeof familleSchema>;

export const regleQualiteSchema = z.object({
  code: z.string(),
  famille: familleSchema,
  libelle: z.string(),
  gravite: graviteSchema,
  explication: z.string(),
  nombre: z.number(),
  // Servis pour les seules règles « dossiers ». Une anomalie saisie dans
  // l'application se corrige — l'opérateur est identifiable, le patient
  // joignable. Une anomalie héritée de l'ancienne plateforme, souvent pas.
  importes: z.number().optional(),
  saisis: z.number().optional(),
});
export type RegleQualite = z.infer<typeof regleQualiteSchema>;

export const doublonSchema = z.object({
  jour: z.string(),
  patient_id: z.number(),
  examens: z.number(),
});
export type Doublon = z.infer<typeof doublonSchema>;

export type FiltresQualite = {
  dateDebut?: string;
  dateFin?: string;
};

/**
 * Une valeur écartée par un nettoyage, en attente d'un choix médical.
 *
 * Le nettoyage fusionne ce qui ne se contredit pas. Quand l'examen conservé
 * portait DÉJÀ une autre valeur, aucune règle mécanique ne départage : sphère
 * +0,500 contre −0,750, c'est hypermétropie contre myopie.
 */
export const arbitrageSchema = z.object({
  id: z.number(),
  jour: z.string(),
  patient_id: z.number(),
  patient_nom: z.string().nullable().optional(),
  examen_conserve_id: z.number(),
  // Une réfraction d'enfant ne se lit pas comme celle d'un adulte : le
  // médecin qui tranche doit savoir de quel formulaire vient la valeur.
  type_examen: z.enum(['adulte', 'enfant']).optional(),
  examen_ecarte_id: z.number(),
  numero_examen_ecarte: z.string(),
  composant: z.string(),
  champ: z.string(),
  // Intitulés servis par l'API : « Sphère OD » plutôt que « refraction.od_s ».
  composant_libelle: z.string(),
  champ_libelle: z.string(),
  valeur_conservee: z.string(),
  valeur_ecartee: z.string(),
  statut: z.enum(['en_attente', 'conservee', 'remplacee', 'ignoree']),
  commentaire: z.string().nullable().optional(),
  decide_le: z.string().nullable().optional(),
  decide_par_email: z.string().nullable().optional(),
});
export type Arbitrage = z.infer<typeof arbitrageSchema>;

export type DecisionArbitrage = 'conservee' | 'remplacee' | 'ignoree';

export type StatutArbitrage = Arbitrage['statut'];

/**
 * Une exécution de nettoyage — manuelle ou planifiée.
 *
 * La tâche de 5 h fusionnait, archivait et supprimait sans que personne puisse
 * voir son effet. Ces lignes sont ce qui rend l'automatisation inspectable.
 */
export const nettoyageRunSchema = z.object({
  id: z.number(),
  operation: z.string(),
  jour: z.string().nullable(),
  declencheur: z.enum(['automatique', 'manuel', 'commande']),
  lance_le: z.string(),
  lance_par_email: z.string().nullable().optional(),
  statut: z.enum(['simulation', 'applique', 'restaure', 'echoue']),
  examens_concernes: z.number(),
  fusions: z.number(),
  supprimes: z.number(),
  arbitrages_crees: z.number(),
  rattaches_site: z.number(),
  archive: z.string(),
  est_restaurable: z.boolean(),
  restaure_le: z.string().nullable().optional(),
  restaure_par_email: z.string().nullable().optional(),
});
export type NettoyageRun = z.infer<typeof nettoyageRunSchema>;

/**
 * Ce que le nettoyage sait faire.
 *
 * `doublons` recolle les examens adulte saisis deux fois. `coquilles_enfant`
 * supprime les examens enfant restés vides : la campagne scolaire du
 * 17/09/2026 en a produit 98 sur 189, comptés partout comme des examens
 * réalisés.
 */
export const operationNettoyageSchema = z.enum([
  'doublons',
  'doublons_enfant',
  'coquilles_enfant',
]);
export type OperationNettoyage = z.infer<typeof operationNettoyageSchema>;

/** Ce que la simulation annonce avant toute écriture. */
export const planNettoyageSchema = z.object({
  jour: z.string(),
  examens_concernes: z.number(),
  // Absents du plan de purge enfant, qui ne fusionne ni n'arbitre rien.
  patients: z.number().optional(),
  reprises_epargnees: z.number().optional(),
  fusions: z.number().optional(),
  supprimes: z.number(),
  conflits: z.number().optional(),
  numeros: z.array(z.string()).optional(),
  // Ce que le nettoyage refuse de toucher, et pourquoi. Un examen laissé de
  // côté sans explication ressemble à un oubli.
  alertes: z.array(z.string()).optional(),
  simulation: z.boolean(),
  rapport: z.string(),
});
export type PlanNettoyage = z.infer<typeof planNettoyageSchema>;

/**
 * Date du jour au format `AAAA-MM-JJ`, en heure LOCALE.
 *
 * `toISOString().slice(0, 10)` renvoie la date UTC : passé minuit dans un
 * fuseau en avance, elle désigne le lendemain, et la veille dans un fuseau en
 * retard. Les champs `type="date"` et les filtres du serveur attendent une
 * date locale — c'est la même erreur que celle déjà corrigée à l'affichage
 * des journées.
 */
export const jourLocal = (decalageJours = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() + decalageJours);
  const mois = String(d.getMonth() + 1).padStart(2, '0');
  const quantieme = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mois}-${quantieme}`;
};

export const siteBrefSchema = z.object({
  id: z.number(),
  libelle: z.string(),
  code: z.string(),
  is_active: z.boolean(),
});
export type SiteBref = z.infer<typeof siteBrefSchema>;

/** Deux écritures du même lieu — « CLAIRE AMITIÉ » et « Claire amitie ». */
export const groupeSitesDoublonsSchema = z.object({
  cle: z.string(),
  sites: z.array(siteBrefSchema),
});
export type GroupeSitesDoublons = z.infer<typeof groupeSitesDoublonsSchema>;

/** Examens du jour d'un site, avec les anomalies vues à l'enregistrement. */
export const siteDuJourSchema = z.object({
  site_id: z.number().nullable(),
  examens: z.number(),
  finalises: z.number(),
  constats: z.record(z.number()),
});
export type SiteDuJour = z.infer<typeof siteDuJourSchema>;

const constatSchema = z.object({
  site_id: z.number().nullable(),
  mesure: z.string(),
  indicateur: z.string().optional(),
  // Rupture de collecte : parts de 0 à 1 autour d'une date.
  date: z.string().optional(),
  avant: z.number().optional(),
  apres: z.number().optional(),
  // Effectifs propres à chaque détecteur.
  examens: z.number().optional(),
  valeurs: z.number().optional(),
  identiques: z.number().optional(),
  paires: z.number().optional(),
  huitiemes: z.number().optional(),
  renseignees: z.number().optional(),
});
export type Constat = z.infer<typeof constatSchema>;

export const detecteurSchema = z.object({
  code: z.string(),
  gravite: graviteSchema,
  constats: z.array(constatSchema),
});
export type Detecteur = z.infer<typeof detecteurSchema>;

/** Sort réservé par les médecins à un rappel de conclusion. */
export const rappelSchema = z.object({
  code: z.string(),
  libelle: z.string(),
  emis: z.number(),
  confirmes: z.number(),
  ecartes: z.number(),
});
export type Rappel = z.infer<typeof rappelSchema>;
