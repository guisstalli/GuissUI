'use client';

import Link from 'next/link';
import { type ReactNode, useState } from 'react';

import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { paths } from '@/config/paths';
import { getRoleLabel, ROLES } from '@/lib/authorization';
import { nomDuCompte } from '@/lib/comptes';

import type { Compte, PermissionGroup } from '../../types/schemas';
import { appliquer, type Changement } from '../../utils/brouillon-droits';
import type { FamilleDroits } from '../../utils/familles-droits';

import { PastilleCompte } from './colonne';
import { EtatChangement } from './etat-changement';

interface DetailPersonneProps {
  compte: Compte;
  groupes: PermissionGroup[];
  brouillon: Changement[];
  familles: FamilleDroits[];
  /** Raison pour laquelle on lit seulement ; vide si on peut agir. */
  lecture: string;
  groupeModifiable: (groupe: PermissionGroup) => boolean;
  onBasculer: (changement: Changement) => void;
  /** Fenêtre « Changer le rôle », fournie par la page. */
  changerRole: (compte: Compte, fermer: () => void) => ReactNode;
  pied: ReactNode;
}

/** Les groupes d'une personne, et ce que ces groupes lui donnent. */
export function DetailPersonne({
  compte,
  groupes,
  brouillon,
  familles,
  lecture,
  groupeModifiable,
  onBasculer,
  changerRole,
  pied,
}: DetailPersonneProps) {
  const [roleOuvert, setRoleOuvert] = useState(false);
  const nom = nomDuCompte(compte);
  const editable = lecture === '';
  const changementDans = (groupe: PermissionGroup) =>
    brouillon.find(
      (c) => c.groupe === groupe.id && 'membre' in c && c.membre === compte.id,
    );
  const futurs = groupes.map((groupe) => appliquer(groupe, brouillon));
  const siens = futurs.filter(({ user_ids }) => user_ids.includes(compte.id));
  const montres = futurs.filter(
    (groupe) => siens.includes(groupe) || changementDans(groupe),
  );
  const aRejoindre = futurs.filter(
    (groupe) => !siens.includes(groupe) && groupeModifiable(groupe),
  );
  const droits = familles
    .map(({ nom: famille, droits: tous }) => ({
      famille,
      droits: tous.flatMap(({ code, libelle }) => {
        const origines = siens
          .filter(({ capabilities }) => capabilities.includes(code))
          .map(({ name }) => name);
        return origines.length > 0 ? [{ code, libelle, origines }] : [];
      }),
    }))
    .filter((famille) => famille.droits.length > 0);

  return (
    <section
      aria-label={nom}
      className="self-start rounded-xl border border-border bg-card"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
        <PastilleCompte compte={compte} />
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="break-words text-base font-semibold">{nom}</h2>
          <p className="text-[13px] text-muted-foreground">
            {getRoleLabel(compte.role)}
          </p>
        </div>
        {editable && (
          <>
            <Link
              href={paths.admin.depart.getHref(compte.id)}
              className="cible inline-flex items-center text-sm text-text-secondary underline underline-offset-2"
            >
              Procédure de départ
            </Link>
            <Button variant="outline" onClick={() => setRoleOuvert(true)}>
              Changer le rôle
            </Button>
          </>
        )}
      </div>
      {!editable && (
        <p className="border-b border-border px-4 py-2 text-[13px] text-muted-foreground">
          {lecture}
        </p>
      )}
      <div className="grid gap-6 p-4 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <LibelleSection>Groupes</LibelleSection>
          {montres.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {compte.role === ROLES.SUPERUSER
                ? "Aucun : tous les droits d'office."
                : 'Aucun groupe : les droits du rôle seulement.'}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {montres.map((groupe) => {
                const changement = changementDans(groupe);
                const dedans = siens.includes(groupe);
                return (
                  <li
                    key={groupe.id}
                    className="flex flex-wrap items-center gap-2 py-2 text-sm"
                  >
                    <span className="min-w-0 flex-1 break-words">
                      {groupe.name}
                    </span>
                    {changement && <EtatChangement ajout={changement.ajout} />}
                    {editable && groupeModifiable(groupe) && (
                      <Button
                        variant="link"
                        className="px-0"
                        aria-label={`${dedans ? 'Retirer' : 'Garder'} ${groupe.name}`}
                        onClick={() =>
                          onBasculer({
                            groupe: groupe.id,
                            membre: compte.id,
                            ajout: !dedans,
                          })
                        }
                      >
                        {dedans ? 'Retirer' : 'Garder'}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {editable && aRejoindre.length > 0 && (
            <ChampSaisie
              libelle="Ajouter à un groupe"
              valeur=""
              onChange={(id) =>
                id &&
                onBasculer({
                  groupe: Number(id),
                  membre: compte.id,
                  ajout: true,
                })
              }
              options={aRejoindre.map(({ id, name }) => ({
                valeur: String(id),
                libelle: name,
              }))}
            />
          )}
        </div>
        {compte.role !== ROLES.SUPERUSER && (
          <div className="flex flex-col gap-3">
            <LibelleSection>Droits donnés par ses groupes</LibelleSection>
            {droits.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun.</p>
            ) : (
              droits.map(({ famille, droits: liste }) => (
                <div key={famille} className="text-sm">
                  <h3 className="font-semibold">{famille}</h3>
                  <ul>
                    {liste.map(({ code, libelle, origines }) => (
                      <li key={code} className="py-0.5">
                        {libelle}{' '}
                        <span className="text-muted-foreground">
                          · par{' '}
                          {origines.length > 1 ? 'les groupes' : 'le groupe'}{' '}
                          {origines.join(', ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
            <p className="text-[13px] text-muted-foreground">
              Les droits du rôle {getRoleLabel(compte.role)} s&apos;y ajoutent ;
              ils ne sont pas listés ici.
            </p>
          </div>
        )}
      </div>
      {editable && pied}
      {roleOuvert && changerRole(compte, () => setRoleOuvert(false))}
    </section>
  );
}
