import { describe, it, expect } from 'vitest';

import type { AuthUser } from '../auth';
import {
  ROLES,
  INTERNAL_APP_ROLES,
  hasPermission,
  getUserPermissions,
  canAccessInternalApp,
  isAdmin,
  isDataEntry,
  isSuperuser,
  getRoleLabel,
  isAdminAreaPath,
  isPathBlockedForRole,
  SAISIE_BLOCKED_PREFIXES,
} from '../authorization';

// =============================================================================
// Helpers
// =============================================================================

function makeUser(role: string): AuthUser {
  return { id: '1', email: 'test@guiss.sn', name: 'Test', role };
}

// =============================================================================
// INTERNAL_APP_ROLES
// =============================================================================

describe('INTERNAL_APP_ROLES', () => {
  it('includes DATA_ENTRY', () => {
    expect(INTERNAL_APP_ROLES).toContain(ROLES.DATA_ENTRY);
  });

  it('includes SUPERUSER', () => {
    expect(INTERNAL_APP_ROLES).toContain(ROLES.SUPERUSER);
  });

  it('does not include ADMIN (admin has a separate portal)', () => {
    expect(INTERNAL_APP_ROLES).not.toContain(ROLES.ADMIN);
  });
});

// =============================================================================
// isAdminAreaPath — frontière de sécurité
// =============================================================================
//
// ADMIN est exclu de INTERNAL_APP_ROLES ci-dessus, donc le middleware ET
// InternalAppGuard le renvoyaient vers /unauthorized sur TOUTES les routes —
// y compris le « separate portal » que le test précédent invoque. Ces cas
// verrouillent le périmètre exact du portail.

describe('isAdminAreaPath', () => {
  it.each([
    '/administration',
    '/admin',
    '/parametres',
    '/signalements',
    '/notifications',
  ])('autorise la racine %s', (chemin) => {
    expect(isAdminAreaPath(chemin)).toBe(true);
  });

  it.each([
    '/administration/journal',
    '/administration/permissions',
    '/administration/securite',
    '/administration/journal-lectures',
    '/admin/utilisateurs',
  ])('autorise la sous-page %s', (chemin) => {
    expect(isAdminAreaPath(chemin)).toBe(true);
  });

  it.each([
    '/patients',
    '/examens',
    '/conducteurs',
    '/rapports-ia',
    '/a-relire',
    '/',
  ])('refuse l ecran clinique %s', (chemin) => {
    expect(isAdminAreaPath(chemin)).toBe(false);
  });

  it('compare sur une frontiere de segment, pas un simple prefixe', () => {
    // Sans cette garde, /administration-secret passerait parce qu'il commence
    // par /administration.
    expect(isAdminAreaPath('/administration-secret')).toBe(false);
    expect(isAdminAreaPath('/adminis')).toBe(false);
    expect(isAdminAreaPath('/parametres-cliniques')).toBe(false);
  });
});

// =============================================================================
// DATA_ENTRY permissions
// =============================================================================

describe('DATA_ENTRY role permissions', () => {
  const user = makeUser(ROLES.DATA_ENTRY);

  it('has exams:view permission', () => {
    expect(hasPermission(user, 'exams:view')).toBe(true);
  });

  it('does NOT have analytics:view permission (gated module)', () => {
    expect(hasPermission(user, 'analytics:view')).toBe(false);
  });

  it('has exams:technical:edit permission', () => {
    expect(hasPermission(user, 'exams:technical:edit')).toBe(true);
  });

  it('has exams:clinical:edit permission', () => {
    expect(hasPermission(user, 'exams:clinical:edit')).toBe(true);
  });

  it('has antecedents:edit permission', () => {
    expect(hasPermission(user, 'antecedents:edit')).toBe(true);
  });

  it('does NOT have admin:users permission', () => {
    expect(hasPermission(user, 'admin:users')).toBe(false);
  });

  it('does NOT have appointments:cancel permission', () => {
    expect(hasPermission(user, 'appointments:cancel')).toBe(false);
  });

  it('does NOT have sites:create permission', () => {
    expect(hasPermission(user, 'sites:create')).toBe(false);
  });

  it('can access internal app', () => {
    expect(canAccessInternalApp(user)).toBe(true);
  });

  it('isDataEntry returns true', () => {
    expect(isDataEntry(user)).toBe(true);
  });

  it('isAdmin returns false', () => {
    expect(isAdmin(user)).toBe(false);
  });
});

// =============================================================================
// SUPERUSER permissions
// =============================================================================

describe('SUPERUSER role permissions', () => {
  const user = makeUser(ROLES.SUPERUSER);

  it('has all permissions that DATA_ENTRY has', () => {
    const dataEntryPerms = getUserPermissions(makeUser(ROLES.DATA_ENTRY));
    dataEntryPerms.forEach((perm) => {
      expect(hasPermission(user, perm)).toBe(true);
    });
  });

  it('has admin:users permission', () => {
    expect(hasPermission(user, 'admin:users')).toBe(true);
  });

  it('has appointments:cancel permission', () => {
    expect(hasPermission(user, 'appointments:cancel')).toBe(true);
  });

  it('has sites:create permission', () => {
    expect(hasPermission(user, 'sites:create')).toBe(true);
  });

  it('can access internal app', () => {
    expect(canAccessInternalApp(user)).toBe(true);
  });

  it('isSuperuser returns true', () => {
    expect(isSuperuser(user)).toBe(true);
  });
});

// =============================================================================
// Role labels
// =============================================================================

describe('getRoleLabel', () => {
  it('returns correct label for DATA_ENTRY', () => {
    expect(getRoleLabel(ROLES.DATA_ENTRY)).toBe('Saisie de données');
  });

  it('returns correct label for SUPERUSER', () => {
    expect(getRoleLabel(ROLES.SUPERUSER)).toBe('Superutilisateur');
  });
});

// =============================================================================
// Edge cases — null / undefined user
// =============================================================================

describe('authorization helpers with null user', () => {
  it('hasPermission returns false for null user', () => {
    expect(hasPermission(null, 'exams:view')).toBe(false);
  });

  it('isAdmin returns false for null user', () => {
    expect(isAdmin(null)).toBe(false);
  });

  it('isSuperuser returns false for undefined user', () => {
    expect(isSuperuser(undefined)).toBe(false);
  });

  it('canAccessInternalApp returns false for null user', () => {
    expect(canAccessInternalApp(null)).toBe(false);
  });
});

// =============================================================================
// P27 + P27 ter (décision 36, 16/12) : périmètre de l'agent de saisie
// =============================================================================

describe('agent de saisie : pages fermées', () => {
  it.each([
    '/gestion/rendez-vous',
    '/gestion/rendez-vous/config',
    '/gestion/evenements',
    '/gestion/evenements/12/inscriptions',
    '/facturation',
    '/facturation/7',
    '/configuration/prestations',
    '/assistant-ia',
    '/assistant-ia/42',
    '/rapports-ia',
    '/rapports-ia/3',
  ])('ferme %s à DATA_ENTRY', (chemin) => {
    expect(isPathBlockedForRole(ROLES.DATA_ENTRY, chemin)).toBe(true);
  });

  it.each([
    '/',
    '/patients',
    '/exams',
    '/conducteurs',
    '/administration/qualite',
    '/signalements',
    '/sites',
  ])('laisse %s ouvert à DATA_ENTRY', (chemin) => {
    expect(isPathBlockedForRole(ROLES.DATA_ENTRY, chemin)).toBe(false);
  });

  it('compare sur une frontière de segment', () => {
    expect(isPathBlockedForRole(ROLES.DATA_ENTRY, '/facturation-secrete')).toBe(
      false,
    );
  });

  it('ne ferme rien aux autres rôles', () => {
    for (const role of [ROLES.STAFF, ROLES.DOCTEUR, ROLES.SUPERUSER]) {
      for (const prefixe of SAISIE_BLOCKED_PREFIXES) {
        expect(isPathBlockedForRole(role, prefixe)).toBe(false);
      }
    }
  });

  it("n'a, côté menu, ni rendez-vous, ni facturation, ni assistant IA", () => {
    const saisie = makeUser(ROLES.DATA_ENTRY);

    for (const permission of [
      'appointments:view',
      'billing:view',
      'ai-reports:view',
      'ai-reports:generate',
      'sites:view',
    ] as const) {
      expect(hasPermission(saisie, permission)).toBe(false);
    }
  });
});

describe('ADMIN : rendez-vous en lecture (P6)', () => {
  const admin = makeUser(ROLES.ADMIN);

  it('voit les rendez-vous mais ne les gère ni ne les facture', () => {
    expect(hasPermission(admin, 'appointments:view')).toBe(true);
    expect(hasPermission(admin, 'appointments:edit')).toBe(false);
    expect(hasPermission(admin, 'appointments:cancel')).toBe(false);
    expect(hasPermission(admin, 'billing:view')).toBe(false);
  });

  it("accède à l'agenda et à ses réglages, pas aux événements ni à la facturation", () => {
    expect(isAdminAreaPath('/gestion/rendez-vous')).toBe(true);
    expect(isAdminAreaPath('/gestion/rendez-vous/config')).toBe(true);
    expect(isAdminAreaPath('/gestion/evenements')).toBe(false);
    expect(isAdminAreaPath('/facturation')).toBe(false);
  });
});
