/** Ajoute les paramètres renseignés à l'adresse. */
function avecParametres(
  adresse: string,
  parametres: Record<string, string | number | undefined>,
): string {
  const recherche = new URLSearchParams();
  for (const [cle, valeur] of Object.entries(parametres)) {
    if (valeur !== undefined) recherche.set(cle, String(valeur));
  }
  const suite = recherche.toString();
  return suite ? `${adresse}?${suite}` : adresse;
}

export const paths = {
  // Authentication
  auth: {
    login: {
      getHref: (returnTo?: string) =>
        returnTo
          ? `/auth/login?returnTo=${encodeURIComponent(returnTo)}`
          : '/auth/login',
    },
    forgotPassword: {
      getHref: () => '/auth/forgot-password',
    },
    resetPassword: {
      getHref: (token?: string) =>
        token
          ? `/auth/reset-password?token=${encodeURIComponent(token)}`
          : '/auth/reset-password',
    },
  },

  // Dashboard
  dashboard: {
    getHref: () => '/tableau-de-bord',
  },

  // Accueil du technicien et de l'agent de saisie
  maJournee: {
    getHref: () => '/ma-journee',
  },

  // Patients
  patients: {
    /** Adultes, enfants et conducteurs dans une seule liste. */
    list: {
      getHref: (type?: 'adulte' | 'enfant' | 'conducteur') =>
        type ? `/patients?type=${type}` : '/patients',
    },
    /** La même fiche pour tous, conducteurs compris. */
    detail: {
      getHref: (id: number | string, onglet?: 'exams' | 'identite') =>
        onglet ? `/patients/${id}?tab=${onglet}` : `/patients/${id}`,
    },
    trash: {
      getHref: () => '/patients/corbeille',
    },
  },

  // Patient Records (Dossier Patient)
  patientRecords: {
    detail: {
      getHref: (patientId: number | string) => `/patients/${patientId}/record`,
    },
  },

  // Conducteurs : ils vivent dans Patients, leurs chiffres dans Analytiques.
  drivers: {
    list: {
      getHref: () => '/patients?type=conducteur',
    },
  },

  // Exams
  exams: {
    // Adultes, enfants et conducteurs dans une seule liste
    list: {
      getHref: (type?: 'adulte' | 'enfant' | 'conducteur') =>
        type ? `/exams?type=${type}` : '/exams',
    },
    // Adult Exams
    adult: {
      detail: {
        getHref: (id: number | string) => `/exams/adult/${id}`,
      },
      conclusion: {
        getHref: (id: number | string) =>
          `/exams/adult/${id}?section=conclusion`,
      },
      partager: {
        getHref: (id: number | string) => `/exams/adult/${id}/partager`,
      },
      create: {
        getHref: (patientId?: number | string) =>
          patientId
            ? `/exams/adult/new?patient=${patientId}`
            : '/exams/adult/new',
      },
    },
    // Child Exams
    child: {
      detail: {
        getHref: (id: number | string) => `/exams/child/${id}`,
      },
      conclusion: {
        getHref: (id: number | string) =>
          `/exams/child/${id}?section=conclusion`,
      },
      partager: {
        getHref: (id: number | string) => `/exams/child/${id}/partager`,
      },
      create: {
        getHref: (patientId?: number | string) =>
          patientId
            ? `/exams/child/new?patient=${patientId}`
            : '/exams/child/new',
      },
    },
    // Exams by patient
    byPatient: {
      getHref: (patientId: number | string) => `/patients/${patientId}/exams`,
    },
  },

  // Analytics
  analytics: {
    getHref: () => '/analytics',
  },

  // IA — assistant analytique + rapports générés
  // Canaux de l'assistant (gestion des accès WhatsApp/email)
  agentChannels: {
    manage: {
      getHref: () => '/parametres/canaux-assistant',
    },
  },

  aiReports: {
    chat: {
      getHref: () => '/assistant-ia',
    },
    conversation: {
      getHref: (id: number | string) => `/assistant-ia/${id}`,
    },
    list: {
      getHref: () => '/rapports-ia',
    },
    detail: {
      getHref: (id: number | string) => `/rapports-ia/${id}`,
    },
  },

  // --- Pages non encore implémentées (à activer quand les pages seront créées) ---
  // consultations: { list, detail, create }
  // planning: { calendar, day, week }
  // reports: { list, export }
  // appointments: doublon de rdv.staff.agenda — utiliser paths.rdv à la place

  // Billing (Facturation)
  billing: {
    list: {
      /** `rdv` ouvre la facture de ce rendez-vous. */
      getHref: ({ rdv }: { rdv?: number } = {}) =>
        avecParametres('/facturation', { rdv }),
    },
  },

  // Sites
  sites: {
    list: {
      getHref: () => '/sites',
    },
    detail: {
      getHref: (id: number | string) => `/sites/${id}`,
    },
    create: {
      getHref: () => '/sites/new',
    },
    edit: {
      getHref: (id: number | string) => `/sites/${id}/edit`,
    },
  },

  // Profile
  profil: {
    getHref: () => '/profil',
  },

  // Admin
  admin: {
    users: {
      getHref: () => '/admin/utilisateurs',
    },
    /** Procédure de départ, avec le compte déjà choisi si on le donne. */
    depart: {
      getHref: (compte?: number | string) =>
        compte
          ? `/admin/utilisateurs/depart?compte=${compte}`
          : '/admin/utilisateurs/depart',
    },
  },

  // Administration (capacités serveur : tableau de bord, sécurité, permissions)
  administration: {
    dashboard: {
      getHref: () => '/administration',
    },
    security: {
      getHref: () => '/administration/securite',
    },
    /**
     * Journal des MODIFICATIONS — volontairement distinct de `security`, qui
     * journalise les CONSULTATIONS. Sources et volumétries sans rapport.
     */
    changeLog: {
      getHref: () => '/administration/journal',
    },
    /**
     * Journal des LECTURES : qui a ouvert quel dossier, examen ou conducteur.
     * Troisième journal, distinct des deux précédents.
     */
    readLog: {
      getHref: () => '/administration/journal-lectures',
    },
    permissions: {
      /** Avec un compte : l'onglet Personnes, ouvert sur lui. */
      getHref: (compte?: number | string) =>
        compte
          ? `/administration/permissions?onglet=personnes&compte=${compte}`
          : '/administration/permissions',
    },
    aiInsights: {
      getHref: () => '/administration/propositions-ia',
    },
    /**
     * Qualité des données — anomalies de saisie. Né de l'incident du
     * 23/08/2026 : un identifiant partagé a produit 114 examens pour 82
     * patients sans qu'aucun écran ne le signale pendant trois semaines.
     */
    dataQuality: {
      getHref: () => '/administration/qualite',
    },

    /**
     * Valeurs concurrentes qu'un nettoyage n'a pas pu départager. Seul un
     * médecin tranche entre +0,500 et −0,750 de sphère — hypermétropie contre
     * myopie.
     */
    arbitrations: {
      getHref: () => '/administration/arbitrages',
    },

    /**
     * Registre des règles de saisie et de leur source clinique. Né du 17/09/2026 :
     * 102 enregistrements refusés par une règle que personne ne savait rattacher
     * à une validation médicale.
     */
    inputRules: {
      getHref: () => '/administration/regles-de-saisie',
    },
  },

  // Relecture : examens à relire du médecin, signalements de qualité.
  aRelire: {
    getHref: (motif?: string) =>
      motif ? `/a-relire?motif=${encodeURIComponent(motif)}` : '/a-relire',
    /** Troisième carte de l'écran : tous les motifs. */
    examens: { getHref: () => '/a-relire#examens' },
  },
  signalements: {
    getHref: () => '/signalements',
  },

  // Events (public + staff)
  events: {
    publicList: {
      getHref: () => '/public/evenements',
    },
    publicDetail: {
      getHref: (slug: string) => `/public/evenements/${slug}`,
    },
    publicRegister: {
      getHref: (slug: string) => `/public/evenements/${slug}/inscription`,
    },
    publicRegistrationCancel: {
      getHref: (token: string) =>
        `/public/evenements/inscription/annuler/${token}`,
    },
    staff: {
      list: { getHref: () => '/gestion/evenements' },
      detail: { getHref: (id: number | string) => `/gestion/evenements/${id}` },
      create: { getHref: () => '/gestion/evenements/nouveau' },
      edit: {
        getHref: (id: number | string) => `/gestion/evenements/${id}/modifier`,
      },
      inscriptions: {
        getHref: (id: number | string) =>
          `/gestion/evenements/${id}/inscriptions`,
      },
    },
  },

  // Rendez-vous public + staff agenda
  rdv: {
    publicBooking: {
      getHref: () => '/public/rendez-vous',
    },
    publicCancel: {
      getHref: (token: string) => `/public/rendez-vous/annuler/${token}`,
    },
    publicRescheduleConfirm: {
      getHref: (token: string) =>
        `/public/rendez-vous/replanifier/confirmer/${token}`,
    },
    staff: {
      agenda: {
        getHref: ({
          jour,
          vue,
          etat,
        }: { jour?: string; vue?: 'semaine'; etat?: string } = {}) =>
          avecParametres('/gestion/rendez-vous', { vue, jour, etat }),
      },
      config: { getHref: () => '/gestion/rendez-vous/config' },
    },
  },

  // Dossier partagé (public — accès via token)
  dossier: {
    getHref: (token: string) => `/dossier/${token}`,
  },

  // Notifications : à appeler, pour moi, envois
  notifications: {
    getHref: () => '/notifications',
    reglages: {
      getHref: () => '/parametres/notifications',
    },
  },

  // Paramètres applicatifs
  parametres: {
    getHref: ({ tab }: { tab?: string } = {}) =>
      avecParametres('/parametres', { tab }),
  },

  // Configuration prestations
  configuration: {
    prestations: {
      getHref: () => '/configuration/prestations',
    },
  },

  // Unauthorized page
  unauthorized: {
    /** `droit` : code du droit qui manque, nommé par la page de refus. */
    getHref: (droit?: string) =>
      droit
        ? `/unauthorized?droit=${encodeURIComponent(droit)}`
        : '/unauthorized',
  },

  // Maintenance page
  maintenance: {
    getHref: () => '/maintenance',
  },
} as const;

// Active paths for the internal application (pages that exist in the App Router)
export const activePaths = [
  '/',
  '/ma-journee',
  '/patients',
  '/exams',
  '/conducteurs',
  '/facturation',
  '/gestion/rendez-vous',
  '/gestion/evenements',
  '/evenements',
  '/analytics',
  '/assistant-ia',
  '/rapports-ia',
  '/sites',
  '/notifications',
  '/parametres',
  '/parametres/notifications',
  '/configuration/prestations',
  '/profil',
  '/administration',
  '/administration/securite',
  '/administration/permissions',
  '/administration/propositions-ia',
  '/administration/journal-lectures',
  '/a-relire',
  '/signalements',
  '/unauthorized',
  '/maintenance',
] as const;
