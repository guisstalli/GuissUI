'use client';

import { paths } from '@/config/paths';
import { useComptes } from '@/features/administration/api/get-comptes';
import { useReadLog } from '@/features/administration/api/get-read-log';
import { useNombreEvenements } from '@/features/administration/api/get-security-audit';
import { getRoleLabel, ROLES } from '@/lib/authorization';
import { estCompteSupprime } from '@/lib/comptes';

import { Carte, Ligne } from './carte';

const ROLES_MONTRES = [
  ROLES.DOCTEUR,
  ROLES.TECHNICIEN,
  ROLES.DATA_ENTRY,
  ROLES.STAFF,
  ROLES.ADMIN,
  ROLES.SUPERUSER,
];

/** Comptes actifs par rôle, et ce qui a bougé depuis `depuis` (ISO 8601). */
export function Comptes({ depuis }: { depuis: string }) {
  const comptes = useComptes();
  const roles = useNombreEvenements({
    event: 'ROLE_CHANGED',
    date_from: depuis,
  });
  const lectures = useReadLog({ limit: 1, date_from: depuis });

  const tous = (comptes.data?.results ?? []).filter(
    (compte) => !estCompteSupprime(compte),
  );
  const actifs = tous.filter(({ is_active }) => is_active);

  return (
    <Carte
      titre="Comptes, droits et réglages"
      sousTitre="Comptes actifs par rôle"
      effectif={
        comptes.data && {
          libelle: 'Actifs',
          valeur: `${actifs.length} sur ${tous.length}`,
        }
      }
      requetes={[comptes, roles, lectures]}
    >
      <div>
        {ROLES_MONTRES.map((role) => (
          <Ligne
            key={role}
            libelle={getRoleLabel(role)}
            requete={comptes}
            valeur={actifs.filter((compte) => compte.role === role).length}
          />
        ))}
      </div>
      <div className="border-t border-border-strong">
        <Ligne
          libelle="Changements de rôle · 7 jours"
          requete={roles}
          valeur={roles.data}
          href={paths.administration.security.getHref()}
        />
        <Ligne
          libelle="Lectures de dossiers · 7 jours"
          requete={lectures}
          valeur={lectures.data?.count}
          href={paths.administration.readLog.getHref()}
        />
      </div>
    </Carte>
  );
}
