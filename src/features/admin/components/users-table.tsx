'use client';

import { Search } from 'lucide-react';
import { useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { classeChamp, Input } from '@/components/ui/input';
import { ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { PiedPages } from '@/components/ui/pied-pages/pied-pages';
import { Spinner } from '@/components/ui/spinner';
import { useUser } from '@/lib/auth';
import { getRoleLabel, hasPermission, ROLES } from '@/lib/authorization';
import { nomDuCompte, pourRecherche } from '@/lib/comptes';
import { cn } from '@/lib/utils';

import { useUsers } from '../api/get-users';

import { GererCompte } from './compte/gerer-compte';
import { CreateUserDialog } from './create-user-dialog';
import { LigneCompte } from './ligne-compte';

const LIGNES_PAR_PAGE = 20;

type Etat = '' | 'actif' | 'inactif';
const SANS_FILTRE = { texte: '', role: '', etat: '' as Etat };

const ROLES_DU_FILTRE = [
  ROLES.TECHNICIEN,
  ROLES.DATA_ENTRY,
  ROLES.DOCTEUR,
  ROLES.STAFF,
  ROLES.ADMIN,
  ROLES.SUPERUSER,
];

/** Comptes de l'équipe. Qui ne les gère pas (l'accueil) les lit seulement. */
export function UsersTable() {
  const { user } = useUser();
  const gere = hasPermission(user, 'admin:users');
  const { data, isPending, isError, refetch } = useUsers();

  const [filtres, setFiltres] = useState(SANS_FILTRE);
  const [page, setPage] = useState(1);
  const [compteOuvert, setCompteOuvert] = useState<number | null>(null);

  const filtrer = (suivant: Partial<typeof SANS_FILTRE>) => {
    setFiltres((f) => ({ ...f, ...suivant }));
    setPage(1);
  };

  const comptes = data?.results ?? [];
  const actifs = comptes.filter(({ is_active }) => is_active).length;
  const tuiles: { etat: Etat; libelle: string; n: number }[] = [
    { etat: '', libelle: 'Tous les comptes', n: comptes.length },
    { etat: 'actif', libelle: 'Actifs', n: actifs },
    { etat: 'inactif', libelle: 'Désactivés', n: comptes.length - actifs },
  ];

  const cherche = pourRecherche(filtres.texte);
  const trouves = comptes.filter(
    (compte) =>
      (!filtres.role || compte.role === filtres.role) &&
      (!filtres.etat || (filtres.etat === 'actif') === compte.is_active) &&
      (pourRecherche(nomDuCompte(compte)).includes(cherche) ||
        pourRecherche(compte.email).includes(cherche)),
  );
  const pages = Math.max(1, Math.ceil(trouves.length / LIGNES_PAR_PAGE));
  // Un compte désactivé peut vider la dernière page d'une liste filtrée.
  const pageVue = Math.min(page, pages);
  const superActifs = comptes.filter(
    ({ role, is_active }) => role === ROLES.SUPERUSER && is_active,
  ).length;
  const ouvert = comptes.find(({ id }) => id === compteOuvert);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {tuiles.map(({ etat, libelle, n }) => (
          <Chiffre
            key={libelle}
            valeur={data ? n : undefined}
            libelle={libelle}
            sousTexte={
              filtres.etat === etat ? 'Filtre appliqué' : 'Cliquer pour filtrer'
            }
            actif={filtres.etat === etat}
            onClick={() => filtrer({ etat })}
          />
        ))}
      </div>

      <section
        aria-labelledby="comptes"
        className="rounded-xl border border-border bg-card shadow-sm"
      >
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h2 id="comptes" className="min-w-0 flex-1 text-base font-semibold">
            Comptes
          </h2>
          <div className="relative w-full sm:w-72">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Chercher un utilisateur"
              placeholder="Nom ou adresse e-mail"
              className="pl-8"
              value={filtres.texte}
              onChange={(e) => filtrer({ texte: e.target.value })}
            />
          </div>
          <select
            aria-label="Filtrer par rôle"
            className={cn(classeChamp, 'w-full sm:w-44')}
            value={filtres.role}
            onChange={(e) => filtrer({ role: e.target.value })}
          >
            <option value="">Tous les rôles</option>
            {ROLES_DU_FILTRE.map((role) => (
              <option key={role} value={role}>
                {getRoleLabel(role)}
              </option>
            ))}
          </select>
          {gere && user && (
            <CreateUserDialog role={user.role} comptes={comptes} />
          )}
        </div>

        <div className="px-4 py-1 sm:px-5">
          {isPending ? (
            <div
              role="status"
              aria-label="Chargement des comptes"
              className="flex h-48 items-center justify-center"
            >
              <Spinner size="md" />
            </div>
          ) : isError ? (
            <Bandeau
              ton="anormal"
              className="my-4"
              action={
                <Button variant="outline" size="sm" onClick={() => refetch()}>
                  Réessayer
                </Button>
              }
            >
              La liste des comptes n&apos;a pas pu être chargée.
            </Bandeau>
          ) : trouves.length === 0 ? (
            <EtatVide
              icone={Search}
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setFiltres(SANS_FILTRE);
                    setPage(1);
                  }}
                >
                  Tout afficher
                </Button>
              }
            >
              Aucun utilisateur ne correspond.
            </EtatVide>
          ) : (
            <ListeLignes aria-label="Comptes" className="border-t-0">
              {trouves
                .slice(
                  (pageVue - 1) * LIGNES_PAR_PAGE,
                  pageVue * LIGNES_PAR_PAGE,
                )
                .map((compte) => (
                  <li key={compte.id}>
                    <LigneCompte
                      compte={compte}
                      moi={{ id: String(user?.id), role: user?.role ?? '' }}
                      gere={gere}
                      dernierSuper={superActifs === 1}
                      onGerer={() => setCompteOuvert(compte.id)}
                    />
                  </li>
                ))}
            </ListeLignes>
          )}
        </div>
        {data && data.count > comptes.length && (
          <p className="border-t border-border px-5 py-2 text-xs text-warning">
            {comptes.length} comptes chargés sur {data.count} : la recherche ne
            porte que sur eux.
          </p>
        )}
        <PiedPages
          page={pageVue}
          pages={pages}
          onPrecedent={() => setPage(pageVue - 1)}
          onSuivant={() => setPage(pageVue + 1)}
        />
      </section>

      {ouvert && (
        <GererCompte
          key={ouvert.id}
          user={ouvert}
          onClose={() => setCompteOuvert(null)}
        />
      )}
    </div>
  );
}
