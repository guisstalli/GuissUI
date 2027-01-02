/**
 * Rangement du registre à l'écran. L'API donne une liste plate, des libellés
 * techniques et des codes : familles, noms courts et mots des choix sont tenus
 * ici. Aucune valeur ni borne n'est écrite dans ce fichier : elles viennent
 * toujours de l'API. Un réglage inconnu d'ici reste visible, dans « Autres ».
 */
export const AUTRES = 'Autres réglages';

/** Familles dans l'ordre de l'écran, avec le début des clés qu'elles tiennent. */
const FAMILLES: ReadonlyArray<[string, readonly string[]]> = [
  ['Affichage', ['effectif_minimal_affichage', 'classes_age_tableau']],
  ['Patients', ['age_formulaire_adulte', 'import_']],
  ['Examens', ['garde_examen_']],
  ['Finalisation', ['finalisation_', 'protocole_']],
  ['Acuité · moyenne LogMAR', ['logmar_']],
  [
    'Textes des alertes de saisie',
    [
      'alerte_acuite_myopie_message_',
      'alerte_tension_a_confirmer_message',
      'alerte_anisometropie_message',
      'alerte_correction_moins_bonne_message',
    ],
  ],
  ['Acuité', ['acuite_', 'alerte_acuite_', 'alerte_correction_']],
  [
    'Conclusion',
    [
      'myopie_',
      'hypermetropie_',
      'astigmatisme_',
      'refraction_legere_',
      'refraction_forte_',
      'anisometropie_',
      'rappel_ametropie_',
    ],
  ],
  [
    'Réfraction',
    ['refraction_', 'cylindre_', 'retinoscopie_', 'alerte_anisometropie_'],
  ],
  ['Tension et pachymétrie', ['tension_', 'pachymetrie_', 'alerte_tension_']],
  ['Glaucome et champ visuel', ['cd_', 'esterman_']],
  ['Conducteurs', ['age_minimal_permis']],
  ['Fiabilité des dossiers', ['fiabilite_']],
  [
    'Automatisations de qualité',
    [
      'rafale_',
      'ruptures_',
      'detecteurs_nuit_',
      'constats_',
      'alerte_dossiers_',
      'rappel_examens_',
      'nettoyage_',
      'sites_doublons_',
      'rapport_qualite_',
      'questions_pre_',
    ],
  ],
  ['Événements', ['evenement_']],
  ['Rendez-vous et notifications', ['rdv_', 'notification_']],
  ['Journaux et accès', ['journal_', 'portee_site_']],
  [
    'Assistant IA · limites et protections',
    ['agent_', 'canal_', 'tache_planifiee_', 'rapport_en_attente_'],
  ],
  ['Assistant IA · évaluation', ['evaluation_', 'comparaison_']],
  ["Passerelle d'IA", ['passerelle_ia_']],
];

/** Ordre des blocs à l'écran, distinct de l'ordre de recherche ci-dessus. */
const ORDRE = [
  'Affichage',
  'Patients',
  'Examens',
  'Finalisation',
  'Acuité',
  'Acuité · moyenne LogMAR',
  'Réfraction',
  'Tension et pachymétrie',
  'Glaucome et champ visuel',
  'Conclusion',
  'Conducteurs',
  'Textes des alertes de saisie',
  'Fiabilité des dossiers',
  'Automatisations de qualité',
  'Événements',
  'Rendez-vous et notifications',
  'Journaux et accès',
  'Assistant IA · limites et protections',
  'Assistant IA · évaluation',
  "Passerelle d'IA",
  AUTRES,
];

export const rangDeFamille = (famille: string) => ORDRE.indexOf(famille);

/** Réglages qui ont leur propre rubrique, « Assistant IA ». */
const AILLEURS = ['agent_profil_', 'dictee_'];
export const estAilleurs = (cle: string) =>
  AILLEURS.some((debut) => cle.startsWith(debut));

export const familleDe = (cle: string): string =>
  FAMILLES.find(([, debuts]) =>
    debuts.some((debut) => cle.startsWith(debut)),
  )?.[0] ?? AUTRES;

/** Noms de la maquette ; à défaut, le libellé de l'API. */
export const NOMS: Record<string, string> = {
  effectif_minimal_affichage:
    'Effectif minimal pour afficher un chiffre ou un pourcentage',
  age_formulaire_adulte: "Âge à partir duquel l'examen est adulte",
  garde_examen_fenetre_heures:
    'Examen du jour : fenêtre (0 = même jour calendaire)',
  garde_examen_portee: 'Examen du jour : portée',
  garde_examen_action: 'Examen du jour : action (une reprise exige un motif)',
  finalisation_exigees_adulte:
    'Examen adulte : mesures exigées (sinon un motif)',
  finalisation_exigees_enfant:
    'Examen enfant : mesures exigées (sinon un motif)',
  finalisation_exigees_conducteur:
    'Examen de conducteur : mesures exigées (sinon un motif)',
  alerte_acuite_myopie_acuite_min:
    'Alerte « bonne acuité avec une myopie » : acuité sans correction à partir de',
  alerte_acuite_myopie_seuil_d:
    "Alerte « bonne acuité avec une myopie » : myopie d'au moins (équivalent sphérique)",
  alerte_correction_moins_bonne_seuil:
    "Alerte « moins bien avec les lunettes » : écart d'au moins",
  logmar_zero_sans_stade:
    'Acuité 0 sans stade (vide : exclue de la moyenne, comptée à part)',
  logmar_stade_cld: 'Acuité 0, compte les doigts',
  logmar_stade_vblm: 'Acuité 0, voit bouger la main',
  logmar_stade_pl_plus: 'Acuité 0, perçoit la lumière',
  logmar_stade_pl_moins: 'Acuité 0, ne perçoit pas la lumière',
  cylindre_positif_mode: 'Cylindre saisi sans le signe moins',
  alerte_anisometropie_seuil:
    "Alerte de saisie : écart entre les deux yeux d'au moins",
  alerte_tension_a_confirmer_seuil: 'Tension à faire confirmer au-dessus de',
  cd_seuil_suspect: 'Glaucome suspect : rapport C/D à partir de',
  rappel_ametropie_seuil_d: 'Rappel « amétropie sans diagnostic » dès',
  age_minimal_permis: 'Âge minimal du permis de conduire',
  alerte_acuite_myopie_message_adulte:
    'Bonne acuité avec une myopie, examen adulte',
  alerte_acuite_myopie_message_enfant:
    'Bonne acuité avec une myopie, examen enfant',
  alerte_tension_a_confirmer_message: 'Tension à confirmer',
  alerte_anisometropie_message: 'Écart entre les deux yeux',
  alerte_correction_moins_bonne_message: 'Moins bien avec les lunettes',
  fiabilite_penalite_mesure_absente:
    'Retrait pour une mesure exigée absente sans motif',
  fiabilite_penalite_critique: 'Retrait pour une anomalie critique',
  fiabilite_penalite_majeure: 'Retrait pour une anomalie majeure',
  fiabilite_penalite_mineure: 'Retrait pour une anomalie mineure',
  fiabilite_seuil_fiable: 'Dossier « fiable » à partir de',
  fiabilite_seuil_a_verifier:
    'Dossier « à vérifier » à partir de (en dessous : douteux)',
  rafale_seuil_examens:
    'Rafale : examens créés dans la même seconde, au même site, à partir de',
  constats_dossiers_max:
    'Constats : dossiers consignés par constat et par nuit',
  rapport_qualite_mode: 'Rapport qualité de la période : mode (jamais envoyé)',
  rapport_qualite_destinataires:
    'Rapport qualité : destinataires prévus (rôles)',
  questions_pre_fenetre_jours:
    'Questions à la professeure : anomalies lues sur',
};

const MESURES = {
  acuite: 'Acuité',
  refraction: 'Réfraction',
  tension: 'Tension',
  pachymetrie: 'Pachymétrie',
  clinique: 'Examen clinique',
  conclusion: 'Conclusion',
  reflet: 'Reflet pupillaire',
  champ_visuel: 'Champ visuel (Esterman)',
  biomicroscopie: 'Biomicroscopie',
  biomicroscopie_od: 'Biomicroscopie, œil droit',
  biomicroscopie_og: 'Biomicroscopie, œil gauche',
  conduite: 'Fiche de conduite',
};
const DETECTEURS = {
  nuit_rupture_collecte: 'Ruptures de collecte',
  nuit_ecart_aux_pairs: 'Écart aux pairs',
  nuit_codes_sentinelles: 'Codes « non mesuré »',
  nuit_recopie_od_og: 'Œil droit recopié',
  nuit_huitiemes_de_dioptrie: 'Huitièmes de dioptrie',
};

/** Réglages à plusieurs réponses : l'API ne le dit pas dans sa liste. */
export const A_COCHER: Record<string, string> = {
  finalisation_exigees_adulte: 'Mesures exigées',
  finalisation_exigees_enfant: 'Mesures exigées',
  finalisation_exigees_conducteur: 'Mesures exigées',
  detecteurs_nuit_notifies: 'Détecteurs qui notifient',
};

const MOTS: Record<string, string> = {
  ...MESURES,
  ...DETECTEURS,
  patient: 'Tout examen récent du patient',
  patient_et_site: 'Seulement au même site',
  bloquer: 'Bloquer',
  confirmer: 'Demander confirmation',
  avertir: 'Avertir',
  normaliser: 'Rendre le signe moins, sans transposition',
  refuser: 'Refuser la saisie',
  arret: 'Arrêt',
  observation: 'Observation',
  simulation: 'Simulation',
  active: 'Active',
  actif: 'Actif',
  strict: 'Stricte',
  permissif: 'Permissive',
  replay: 'Rejeu, sans modèle',
  live: 'Réel, avec modèle',
};
/** Mot d'un choix ; le code de l'API s'il est nouveau. */
export const motDe = (code: string) => MOTS[code] ?? code;

/** Valeurs de départ que la professeure doit encore confirmer. */
const A_CONFIRMER = [
  'classes_age_tableau',
  'finalisation_exigees_',
  'logmar_stade_',
  'fiabilite_',
];
export const aConfirmer = (cle: string) =>
  A_CONFIRMER.some((debut) => cle.startsWith(debut));
