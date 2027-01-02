'use client';

import { ChevronDown } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

import type { PermissionGroup } from '../../types/schemas';
import type { Changement } from '../../utils/brouillon-droits';
import {
  type FamilleDroits,
  resumerFamille,
} from '../../utils/familles-droits';

import { EtatChangement } from './etat-changement';

interface PermissionsGroupeProps {
  /** Le groupe avec les changements du brouillon. */
  groupe: PermissionGroup;
  changements: Changement[];
  familles: FamilleDroits[];
  modifiable: boolean;
  onBasculer: (changement: Changement) => void;
}

/** Les droits du groupe, par famille repliable. */
export function PermissionsGroupe({
  groupe,
  changements,
  familles,
  modifiable,
  onBasculer,
}: PermissionsGroupeProps) {
  const changementDe = (code: string) =>
    changements.find((c) => 'droit' in c && c.droit === code);

  return (
    <ul className="divide-y divide-border">
      {familles.map(({ cle, nom, droits }) => {
        const tenus = droits.filter(({ code }) =>
          groupe.capabilities.includes(code),
        ).length;
        const changes = droits.filter(({ code }) => changementDe(code)).length;
        return (
          <li key={cle}>
            <Collapsible>
              <h3>
                <CollapsibleTrigger className="cible group flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-semibold">
                  <span className="flex-1">{nom}</span>
                  {changes > 0 && (
                    <Badge variant="info">
                      {changes} changé{changes > 1 ? 's' : ''}
                    </Badge>
                  )}
                  <Badge variant={tenus === 0 ? 'neutre' : 'succes'}>
                    {resumerFamille(tenus, droits.length)}
                  </Badge>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
                  />
                </CollapsibleTrigger>
              </h3>
              <CollapsibleContent className="flex flex-col pb-3">
                {droits.map(({ code, libelle }) => {
                  const changement = changementDe(code);
                  const tenu = groupe.capabilities.includes(code);
                  return (
                    <label
                      key={code}
                      className="cible flex items-center gap-2.5 px-4 py-1.5 text-sm"
                    >
                      <Checkbox
                        checked={tenu}
                        disabled={!modifiable}
                        onCheckedChange={() =>
                          onBasculer({
                            groupe: groupe.id,
                            droit: code,
                            ajout: !tenu,
                          })
                        }
                      />
                      <span className="min-w-0 flex-1 break-words">
                        {libelle}{' '}
                        <code className="break-all font-mono text-[11px] text-muted-foreground">
                          {code}
                        </code>
                      </span>
                      {changement && (
                        <EtatChangement ajout={changement.ajout} />
                      )}
                    </label>
                  );
                })}
              </CollapsibleContent>
            </Collapsible>
          </li>
        );
      })}
    </ul>
  );
}
