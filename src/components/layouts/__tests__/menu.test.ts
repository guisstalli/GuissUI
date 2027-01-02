import { describe, expect, test } from 'vitest';

import type { MyCapabilities } from '@/lib/capabilities';

import { menuDe } from '../menu';

/** Capacités que l'API donne d'office à chaque rôle (apps/users/capabilities.py). */
const LECTURE = ['patients.read', 'exams.read'];
const D_OFFICE: Record<string, string[]> = {
  DOCTEUR: [
    ...LECTURE,
    'ai.chat.access',
    'ai.reports.view',
    'billing.view',
    'quality.arbitrate',
    'patients.write',
    'patients.delete',
    'events.manage',
    'config.view',
    'notifications.appels',
  ],
  STAFF: [
    ...LECTURE,
    'ai.chat.access',
    'ai.reports.view',
    'billing.view',
    'patients.write',
    'patients.delete',
    'events.manage',
    'config.view',
    'notifications.appels',
  ],
  TECHNICIEN: [...LECTURE, 'patients.write', 'exams.technical.write'],
  DATA_ENTRY: [...LECTURE, 'patients.write', 'patients.delete', 'config.view'],
  ADMIN: [
    'ai.chat.access',
    'ai.reports.view',
    'analytics.admin',
    'billing.view',
    'security.audit.view',
    'logs.reads.view',
    'users.manage',
    'permissions.manage',
    'events.manage',
    'config.view',
    'config.manage',
  ],
  SUPERUSER: [],
};

const compte = (role: string) => ({
  id: '1',
  email: 'test@guiss.sn',
  name: 'Test',
  role,
});
const droits = (role: string, plus: string[] = []): MyCapabilities => ({
  capabilities: [...D_OFFICE[role], ...plus],
  is_superuser: role === 'SUPERUSER',
});
const enTexte = (role: string, capacites?: MyCapabilities) =>
  menuDe(compte(role), capacites).map(({ nom, entrees }) => [
    nom,
    entrees.map(({ titre }) => titre),
  ]);
const titres = (role: string, capacites?: MyCapabilities) =>
  menuDe(compte(role), capacites).flatMap(({ entrees }) =>
    entrees.map(({ titre }) => titre),
  );

describe('menuDe — chaque rôle, avec ses droits par défaut', () => {
  test('médecin', () => {
    expect(enTexte('DOCTEUR', droits('DOCTEUR'))).toEqual([
      [
        null,
        [
          'Tableau de bord',
          'Patients',
          'Examens',
          'Conducteurs',
          'Examens des conducteurs',
          'Corbeille des patients',
          'Corbeille des conducteurs',
        ],
      ],
      [
        'Activité',
        [
          'Événements',
          'Rendez-vous',
          "Réglages de l'agenda",
          'Facturation',
          'Notifications',
        ],
      ],
      [
        'Analyse',
        [
          'Analytiques',
          'Analytiques conducteurs',
          'Qualité des données',
          'Signalements',
          'Assistant IA',
          'Rapports IA',
        ],
      ],
      ['Réglages', ['Sites', 'Prestations', 'Règles de saisie', 'Paramètres']],
    ]);
  });

  test('accueil : ni rapports IA, ni comptes tant que la page les refuse', () => {
    expect(enTexte('STAFF', droits('STAFF'))).toEqual([
      [
        null,
        [
          'Tableau de bord',
          'Patients',
          'Examens',
          'Conducteurs',
          'Examens des conducteurs',
          'Corbeille des patients',
          'Corbeille des conducteurs',
        ],
      ],
      [
        'Activité',
        [
          'Événements',
          'Rendez-vous',
          "Réglages de l'agenda",
          'Facturation',
          'Notifications',
        ],
      ],
      ['Analyse', ['Signalements', 'Assistant IA']],
      ['Réglages', ['Sites', 'Prestations', 'Paramètres']],
    ]);
  });

  test('technicien : les rendez-vous en lecture, sans leurs réglages ni corbeille', () => {
    expect(enTexte('TECHNICIEN', droits('TECHNICIEN'))).toEqual([
      [
        null,
        [
          'Ma journée',
          'Patients',
          'Examens',
          'Conducteurs',
          'Examens des conducteurs',
          'Rendez-vous',
          'Signalements',
          'Notifications',
        ],
      ],
    ]);
  });

  test('agent de saisie : ni rendez-vous, ni facturation, ni réglages (P27)', () => {
    expect(enTexte('DATA_ENTRY', droits('DATA_ENTRY'))).toEqual([
      [
        null,
        [
          'Ma journée',
          'Patients',
          'Examens',
          'Conducteurs',
          'Examens des conducteurs',
          'Corbeille des patients',
          'Corbeille des conducteurs',
          'Qualité des données',
          'Signalements',
          'Notifications',
        ],
      ],
    ]);
  });

  test('administrateur : son espace, sans dossier ni facturation', () => {
    expect(enTexte('ADMIN', droits('ADMIN'))).toEqual([
      [null, ["Vue d'ensemble"]],
      ['Comptes et droits', ['Utilisateurs', 'Droits']],
      [
        'Suivi',
        [
          'Journal de sécurité',
          'Journal des lectures',
          'Journal des modifications',
          'Qualité des données',
          'Signalements',
        ],
      ],
      ['Activité', ['Rendez-vous', "Réglages de l'agenda", 'Notifications']],
      ['Assistant IA', ['Canaux IA', "Propositions de l'assistant"]],
      ['Réglages', ['Sites', 'Règles de saisie', 'Paramètres']],
    ]);
  });

  test('super-utilisateur : tout, rangé en cinq groupes', () => {
    const menu = enTexte('SUPERUSER', droits('SUPERUSER'));
    expect(menu.map(([nom]) => nom)).toEqual([
      null,
      'Activité',
      'Analyse',
      'Comptes, droits et journaux',
      'Réglages',
    ]);
    expect(menu[0][1]?.slice(0, 5)).toEqual([
      "Vue d'ensemble",
      'Tableau de bord',
      'À relire',
      'Patients',
      'Examens',
    ]);
    expect(menu[3][1]).toEqual([
      'Utilisateurs',
      'Droits',
      'Journal de sécurité',
      'Journal des lectures',
      'Journal des modifications',
    ]);
  });
});

describe('menuDe — la visibilité suit les droits du serveur', () => {
  test('une capacité retirée retire son entrée', () => {
    const { capabilities } = droits('DOCTEUR');
    const sans = {
      capabilities: capabilities.filter((c) => c !== 'ai.chat.access'),
      is_superuser: false,
    };
    expect(titres('DOCTEUR', sans)).not.toContain('Assistant IA');
  });

  test('une capacité accordée par un groupe ajoute la sienne, dans son groupe', () => {
    expect(
      enTexte('TECHNICIEN', droits('TECHNICIEN', ['ai.chat.access'])),
    ).toContainEqual(['Analyse', ['Assistant IA']]);
    expect(titres('STAFF', droits('STAFF', ['users.manage']))).toContain(
      'Utilisateurs',
    );
  });

  test('« Valeurs à arbitrer » : sur le tableau de bord du médecin et du super-utilisateur, au menu de qui reçoit le droit', () => {
    expect(titres('DOCTEUR', droits('DOCTEUR'))).not.toContain(
      'Valeurs à arbitrer',
    );
    expect(titres('SUPERUSER', droits('SUPERUSER'))).not.toContain(
      'Valeurs à arbitrer',
    );
    expect(
      titres('TECHNICIEN', droits('TECHNICIEN', ['quality.arbitrate'])),
    ).toContain('Valeurs à arbitrer');
  });

  test("un droit accordé n'ouvre pas une page fermée au rôle", () => {
    const saisie = titres(
      'DATA_ENTRY',
      droits('DATA_ENTRY', ['billing.view', 'ai.chat.access']),
    );
    expect(saisie).not.toContain('Facturation');
    expect(saisie).not.toContain('Assistant IA');
    expect(titres('ADMIN', droits('ADMIN', ['patients.read']))).not.toContain(
      'Patients',
    );
  });

  test('droits illisibles : le menu du rôle reste, sans entrée en plus', () => {
    expect(titres('ADMIN', undefined)).toEqual(
      titres('ADMIN', droits('ADMIN')),
    );
  });

  test('ni compte, ni rôle connu : aucun menu', () => {
    expect(menuDe(undefined, undefined)).toEqual([]);
    expect(menuDe(compte('AUTRE'), undefined)).toEqual([]);
  });
});
