import { describe, expect, test } from 'vitest';

import type { PermissionGroup } from '../../types/schemas';
import { appliquer, basculer, personnesConcernees } from '../brouillon-droits';

const groupe = (
  id: number,
  capabilities: string[],
  user_ids: number[],
): PermissionGroup => ({
  id,
  name: `Groupe ${id}`,
  description: '',
  is_system: false,
  capabilities,
  user_ids,
  created_at: '2026-01-01T00:00:00Z',
});

describe('brouillon des droits', () => {
  test('un changement puis son contraire ne laissent rien', () => {
    const ajout = { groupe: 1, droit: 'exams.read', ajout: true };
    const plein = basculer([], ajout);
    expect(plein).toEqual([ajout]);
    expect(basculer(plein, { ...ajout, ajout: false })).toEqual([]);
  });

  test('le même code dans un autre groupe est un autre changement', () => {
    const un = { groupe: 1, droit: 'exams.read', ajout: true };
    const deux = { groupe: 2, droit: 'exams.read', ajout: true };
    expect(basculer([un], deux)).toEqual([un, deux]);
  });

  test('appliquer garde ce qui ne change pas', () => {
    const resultat = appliquer(groupe(1, ['a.lire', 'b.lire'], [4, 5]), [
      { groupe: 1, droit: 'a.lire', ajout: false },
      { groupe: 1, droit: 'c.lire', ajout: true },
      { groupe: 1, membre: 6, ajout: true },
      { groupe: 2, membre: 7, ajout: true },
    ]);
    expect(resultat.capabilities).toEqual(['b.lire', 'c.lire']);
    expect(resultat.user_ids).toEqual([4, 5, 6]);
  });

  test("un droit gardé par un autre groupe n'est pas annoncé perdu", () => {
    const groupes = [
      groupe(1, ['a.lire', 'b.lire'], [4]),
      groupe(2, ['a.lire'], [4, 5]),
    ];
    expect(
      personnesConcernees(groupes, [{ groupe: 1, membre: 4, ajout: false }]),
    ).toEqual([{ compte: 4, gagnes: [], perdus: ['b.lire'] }]);
  });
});
