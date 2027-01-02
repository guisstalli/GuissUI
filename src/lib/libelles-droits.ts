/**
 * Ce que chaque droit du serveur permet, en mots simples.
 *
 * L'API rend les codes seuls à la personne connectée (`/users/me/permissions/`) :
 * les libellés de `/users/capabilities/` sont réservés à l'administration. Un code
 * absent d'ici (réglage interne, destinataire d'un courriel…) n'est pas affiché.
 */
type Famille = { nom: string; droits: Record<string, string> };

const FAMILLES: Famille[] = [
  {
    nom: 'Patients',
    droits: {
      'patients.read': 'Voir les patients',
      'patients.write': 'Créer et modifier un patient',
      'patients.delete': 'Mettre un patient à la corbeille',
      'patients.egress': 'Partager et exporter un dossier',
    },
  },
  {
    nom: 'Examens',
    droits: {
      'exams.read': 'Voir les examens',
      'exams.create': 'Ouvrir un examen',
      'exams.technical.write': 'Saisir les mesures',
      'exams.clinical.write': 'Saisir la partie médicale',
      'exams.conclusion.write': 'Rédiger la conclusion',
      'exams.conclusion.validate': 'Valider la conclusion',
    },
  },
  {
    nom: 'Ordonnances',
    droits: { 'prescriptions.write': 'Rédiger une ordonnance' },
  },
  {
    nom: 'Rendez-vous',
    droits: {
      'appointments.read': 'Voir les rendez-vous',
      'appointments.gestion': 'Gérer les rendez-vous',
    },
  },
  {
    nom: 'Activité',
    droits: {
      'events.gestion': 'Gérer les événements',
      'billing.view': 'Voir la facturation',
      'billing.manage': 'Créer et encaisser les factures',
      'notifications.appels': 'Appeler les personnes non prévenues',
    },
  },
  {
    nom: 'Analyse',
    droits: {
      'analytics.read': 'Voir les analytiques',
      'access.dossier': 'Voir la qualité des données',
      'quality.signal': 'Signaler une donnée à corriger',
      'quality.clean': 'Nettoyer les doublons',
      'quality.arbitrate': 'Trancher les valeurs en conflit',
    },
  },
  {
    nom: 'Assistant IA',
    droits: {
      'ai.chat.access': "Poser des questions à l'assistant",
      'ai.reports.view': 'Lire les rapports IA',
      'ai.reports.generate': 'Créer un rapport IA',
      'ai.reports.deliver': 'Diffuser un rapport IA',
      'ai.models.manage': "Choisir le modèle de l'assistant",
    },
  },
  {
    nom: 'Comptes et droits',
    droits: {
      'access.supervision': 'Voir la liste des comptes',
      'users.manage': 'Gérer les comptes',
      'permissions.manage': 'Gérer les droits',
      'access.administration': "Gérer les canaux de l'assistant",
      'analytics.admin': "Voir la vue d'ensemble de l'administration",
    },
  },
  {
    nom: 'Journaux',
    droits: {
      'security.audit.view':
        'Lire les journaux de sécurité et des modifications',
      'logs.reads.view': 'Lire le journal des lectures',
    },
  },
  {
    nom: 'Réglages',
    droits: {
      'config.view': 'Voir les réglages',
      'config.manage': 'Modifier les réglages',
      'notifications.reglages': 'Régler les notifications',
    },
  },
];

/** Le nom du droit, ou `undefined` pour un code inconnu (jamais de code à l'écran). */
export const libelleDuDroit = (
  code: string | null | undefined,
): string | undefined => {
  if (!code) return undefined;
  const famille = FAMILLES.find(({ droits }) => Object.hasOwn(droits, code));
  return famille?.droits[code];
};

const enMinuscule = (texte: string) =>
  texte.charAt(0).toLowerCase() + texte.slice(1);

/** Une ligne par famille : ce que ces codes permettent, ou « Aucun ». */
export const resumerDroits = (
  codes: readonly string[],
): { famille: string; resume: string }[] =>
  FAMILLES.map(({ nom, droits }) => {
    const libelles = Object.entries(droits)
      .filter(([code]) => codes.includes(code))
      .map(([, libelle]) => libelle);
    return {
      famille: nom,
      resume:
        libelles
          .map((libelle, rang) => (rang === 0 ? libelle : enMinuscule(libelle)))
          .join(', ') || 'Aucun',
    };
  });
