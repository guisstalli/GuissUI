import { HttpResponse, http } from 'msw';

import { env } from '@/config/env';
import type {
  Envoi,
  PersonneAAppeler,
} from '@/features/notifications/types/centre';
import type {
  Regle,
  ReglesNotifications,
} from '@/features/notifications/types/regles';

// Personnes et numéros d'exemple : aucune donnée réelle.
export const mockAAppeler: PersonneAAppeler[] = [
  {
    id: 1,
    nom: 'Awa E.',
    telephone: '+221770000001',
    quoi: 'Journée de Mbour annulée',
    quoi_dire: 'Ne pas venir samedi 6 février.',
    raison: 'pas_de_whatsapp',
    raison_libelle: 'Pas de WhatsApp',
    cree_le: '2026-12-23T08:00:00Z',
    resultat: '',
  },
  {
    id: 2,
    nom: 'Modou E.',
    telephone: '+221770000002',
    quoi: 'Rendez-vous demain, 9 h',
    quoi_dire: 'Rappeler l’heure et le lieu.',
    raison: 'refuse',
    raison_libelle: 'Message refusé',
    cree_le: '2026-12-23T08:05:00Z',
    resultat: '',
  },
  {
    id: 3,
    nom: 'Ibrahima E.',
    telephone: '',
    quoi: 'Journée de Mbour annulée',
    quoi_dire: 'Demander le contact à la personne qui l’a inscrit.',
    raison: 'pas_de_contact',
    raison_libelle: 'Pas de contact',
    cree_le: '2026-12-23T08:10:00Z',
    resultat: '',
  },
];

export const mockEnvois: Envoi[] = [
  {
    id: 11,
    type: 'rdv_rappel_veille',
    type_libelle: 'Rappel la veille',
    destinataire_masque: '+221 77 *** ** 02',
    canal: 'whatsapp',
    statut: 'refuse',
    statut_libelle: 'Refusé',
    cree_le: '2026-12-23T09:12:00Z',
  },
  {
    id: 12,
    type: 'rdv_confirme',
    type_libelle: 'Rendez-vous confirmé',
    destinataire_masque: 'f***@exemple.sn',
    canal: 'email',
    statut: 'envoye',
    statut_libelle: 'Envoyé',
    cree_le: '2026-12-23T08:40:00Z',
  },
];

const TOUT_DE_SUITE = [{ valeur: 'immediat', libelle: 'Tout de suite' }];

const regle = (valeurs: Partial<Regle> & Pick<Regle, 'type' | 'libelle'>) => ({
  destinataires_libelle: 'La personne qui a pris rendez-vous',
  active: true,
  canaux: ['whatsapp', 'email'] as Regle['canaux'],
  canaux_disponibles: ['whatsapp', 'email'] as Regle['canaux'],
  moment: 'immediat',
  moments: TOUT_DE_SUITE,
  permission: null,
  permissions_disponibles: [],
  personnes: [],
  indisponible_raison: '',
  ...valeurs,
});

const PERMISSIONS = [
  { valeur: 'appointments.manage', libelle: 'gérer les rendez-vous' },
  { valeur: 'events.manage', libelle: 'gérer les journées' },
];

export const mockRegles: ReglesNotifications = {
  groupes: [
    {
      cle: 'rendez_vous',
      titre: 'Patients avec un rendez-vous',
      description: 'Le motif de la visite n’est jamais écrit.',
      regles: [
        regle({ type: 'rdv_demande', libelle: 'Demande reçue' }),
        regle({
          type: 'rdv_rappel_veille',
          libelle: 'Rappel la veille',
          destinataires_libelle: 'Ceux qui ont accepté le rappel',
          moment: 'veille_9h',
          moments: [
            { valeur: 'veille_9h', libelle: 'La veille à 9 h' },
            { valeur: 'veille_18h', libelle: 'La veille à 18 h' },
          ],
        }),
        regle({
          type: 'rdv_rappel_2h',
          libelle: 'Rappel deux heures avant',
          destinataires_libelle: 'Ceux qui ont accepté le rappel',
          active: false,
          canaux: ['whatsapp'],
          moment: '2h_avant',
          moments: [{ valeur: '2h_avant', libelle: '2 h avant' }],
        }),
      ],
    },
    {
      cle: 'inscrits',
      titre: 'Inscrits à une journée',
      description: 'Seulement ceux qui ont donné un numéro et leur accord.',
      regles: [
        regle({
          type: 'inscription_confirmee',
          libelle: 'Inscription confirmée',
          destinataires_libelle: 'La personne inscrite',
          active: false,
          canaux: ['whatsapp'],
          canaux_disponibles: ['whatsapp'],
          indisponible_raison:
            'Le modèle de message WhatsApp n’est pas encore déclaré.',
        }),
      ],
    },
    {
      cle: 'equipe',
      titre: 'Équipe du centre',
      description: 'Choisissez des personnes ou une permission.',
      regles: [
        regle({
          type: 'equipe_rdv',
          libelle: 'Nouveau rendez-vous, ou annulé par le patient',
          destinataires_libelle: 'Permission : gérer les rendez-vous',
          canaux: ['application'],
          canaux_disponibles: ['application', 'email'],
          permission: 'appointments.manage',
          permissions_disponibles: PERMISSIONS,
        }),
        regle({
          type: 'equipe_journee_annulee',
          libelle: 'Journée annulée',
          destinataires_libelle: '1 personne choisie',
          canaux: ['application'],
          canaux_disponibles: ['application', 'email'],
          permissions_disponibles: PERMISSIONS,
          personnes: [{ id: 5, nom: 'Agent Un' }],
        }),
      ],
    },
  ],
  secours: { essayer_email: true, liste_appels: true },
};

export const mockPersonnes = [
  { id: 5, nom: 'Agent Un' },
  { id: 6, nom: 'Agent Deux' },
];

export const centreNotificationsHandlers = [
  http.get(`${env.API_URL}/notifications/a-appeler/`, () =>
    HttpResponse.json({ count: mockAAppeler.length, results: mockAAppeler }),
  ),
  http.post(
    `${env.API_URL}/notifications/a-appeler/:id/`,
    async ({ params, request }) => {
      const { resultat } = (await request.json()) as { resultat: string };
      const personne = mockAAppeler.find((p) => p.id === Number(params.id));
      return HttpResponse.json({ ...personne, resultat });
    },
  ),
  http.get(`${env.API_URL}/notifications/envois/`, ({ request }) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const statut = searchParams.get('statut');
    const results = mockEnvois.filter(
      (e) => (!type || e.type === type) && (!statut || e.statut === statut),
    );
    return HttpResponse.json({ count: results.length, results });
  }),
  http.get(`${env.API_URL}/notifications/regles/`, () =>
    HttpResponse.json(mockRegles),
  ),
  http.patch(`${env.API_URL}/notifications/regles/`, () =>
    HttpResponse.json(mockRegles),
  ),
  http.get(`${env.API_URL}/notifications/personnes/`, ({ request }) => {
    const q = new URL(request.url).searchParams.get('q')?.toLowerCase() ?? '';
    return HttpResponse.json(
      mockPersonnes.filter((p) => p.nom.toLowerCase().includes(q)),
    );
  }),
];
