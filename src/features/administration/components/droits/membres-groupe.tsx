'use client';

import { Users } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { getRoleLabel } from '@/lib/authorization';
import { nomDuCompte } from '@/lib/comptes';

import type { Compte, PermissionGroup } from '../../types/schemas';
import type { Changement } from '../../utils/brouillon-droits';

import { PastilleCompte } from './colonne';
import { EtatChangement } from './etat-changement';

interface MembresGroupeProps {
  groupe: PermissionGroup;
  changements: Changement[];
  comptes: Compte[];
  /** Comptes que la personne connectée peut faire entrer. */
  candidats: Compte[];
  modifiable: boolean;
  onBasculer: (changement: Changement) => void;
}

export function MembresGroupe({
  groupe,
  changements,
  comptes,
  candidats,
  modifiable,
  onBasculer,
}: MembresGroupeProps) {
  const changementDe = (id: number) =>
    changements.find((c) => 'membre' in c && c.membre === id);
  const membres = comptes.filter(
    ({ id }) => groupe.user_ids.includes(id) || changementDe(id),
  );
  const aAjouter = candidats.filter(({ id }) => !groupe.user_ids.includes(id));

  return (
    <div className="flex flex-col gap-3 p-4">
      {membres.length === 0 ? (
        <EtatVide icone={Users}>Aucun membre dans ce groupe.</EtatVide>
      ) : (
        <ul className="divide-y divide-border">
          {membres.map((compte) => {
            const nom = nomDuCompte(compte);
            const changement = changementDe(compte.id);
            const dedans = groupe.user_ids.includes(compte.id);
            return (
              <li
                key={compte.id}
                className="flex flex-wrap items-center gap-2.5 py-2 text-sm"
              >
                <PastilleCompte compte={compte} />
                <span className="min-w-0 flex-1 break-words">
                  {nom}{' '}
                  <span className="text-muted-foreground">
                    {getRoleLabel(compte.role)}
                  </span>
                </span>
                {!compte.is_active && <Badge variant="neutre">Désactivé</Badge>}
                {changement && <EtatChangement ajout={changement.ajout} />}
                {modifiable && (
                  <Button
                    variant="outline"
                    aria-label={
                      dedans
                        ? `Retirer ${nom} du groupe`
                        : `Garder ${nom} dans le groupe`
                    }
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
      {modifiable && aAjouter.length > 0 && (
        <div className="max-w-sm">
          <ChampSaisie
            libelle="Ajouter un membre"
            valeur=""
            onChange={(id) =>
              id &&
              onBasculer({ groupe: groupe.id, membre: Number(id), ajout: true })
            }
            options={aAjouter.map((compte) => ({
              valeur: String(compte.id),
              libelle: `${nomDuCompte(compte)} · ${getRoleLabel(compte.role)}`,
            }))}
          />
        </div>
      )}
    </div>
  );
}
