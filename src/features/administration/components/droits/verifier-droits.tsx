'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { useNotifications } from '@/components/ui/notifications';
import { ROLES } from '@/lib/authorization';
import { nomDuCompte } from '@/lib/comptes';

import { useEnregistrerDroits } from '../../api/enregistrer-droits';
import type {
  CapabilityRegistryItem,
  Compte,
  PermissionGroup,
} from '../../types/schemas';
import {
  type Changement,
  personnesConcernees,
} from '../../utils/brouillon-droits';
import { nomDuDroit } from '../../utils/familles-droits';

interface VerifierDroitsProps {
  brouillon: Changement[];
  groupes: PermissionGroup[];
  comptes: Compte[];
  registre: CapabilityRegistryItem[];
  /** Changements passés au serveur, à sortir du brouillon. */
  onEnregistre: (faits: Changement[]) => void;
  /** Le serveur a refusé ; le reste du brouillon est gardé. */
  onRefus: (message: string) => void;
  onClose: () => void;
}

export function VerifierDroits({
  brouillon,
  groupes,
  comptes,
  registre,
  onEnregistre,
  onRefus,
  onClose,
}: VerifierDroitsProps) {
  const { addNotification } = useNotifications();
  const { mutateAsync, isPending } = useEnregistrerDroits();
  const [echec, setEchec] = useState('');

  const nomDuGroupe = (id: number) =>
    groupes.find((groupe) => groupe.id === id)?.name ?? 'Groupe supprimé';
  const personne = (id: number) => {
    const compte = comptes.find((c) => c.id === id);
    return compte ? nomDuCompte(compte) : 'Un compte';
  };
  const lister = (codes: string[]) =>
    codes.map((code) => nomDuDroit(code, registre)).join(', ');

  // Un super-utilisateur tient tous les droits d'office : rien ne change pour lui.
  const concernees = personnesConcernees(groupes, brouillon).filter(
    ({ compte }) =>
      comptes.find(({ id }) => id === compte)?.role !== ROLES.SUPERUSER,
  );

  const enregistrer = async () => {
    setEchec('');
    let faits = 0;
    try {
      await mutateAsync({
        brouillon,
        onEnregistre: (passes) => {
          faits += passes.length;
          onEnregistre(passes);
        },
      });
      addNotification({ type: 'success', title: 'Changements enregistrés' });
      onClose();
    } catch (erreur) {
      const debut =
        faits > 0
          ? `${faits} changement${faits > 1 ? 's sont enregistrés' : ' est enregistré'}, pas le reste. `
          : "Rien n'est enregistré. ";
      const message = erreur instanceof Error ? erreur.message : '';
      const { status } = erreur as { status?: number };
      if (status === 400 || status === 403) {
        onRefus(debut + message);
      } else {
        setEchec(debut + message);
      }
    }
  };

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && !isPending && onClose()}>
      <DialogContent className="max-h-dvh max-w-[560px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Vérifier avant d&apos;enregistrer</DialogTitle>
          <DialogDescription>
            Les changements s&apos;appliquent dès l&apos;enregistrement.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <LibelleSection id="changements">Changements</LibelleSection>
          <ul aria-labelledby="changements" className="flex flex-col gap-1.5">
            {brouillon.map((changement) => {
              const { groupe, ajout } = changement;
              const quoi =
                'droit' in changement
                  ? nomDuDroit(changement.droit, registre)
                  : personne(changement.membre);
              return (
                <li
                  key={`${groupe}-${quoi}`}
                  className="flex items-start gap-2 text-sm"
                >
                  <Badge variant={ajout ? 'succes' : 'danger'}>
                    {ajout ? 'Ajout' : 'Retrait'}
                  </Badge>
                  <span className="min-w-0 break-words">
                    {quoi} · groupe {nomDuGroupe(groupe)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <LibelleSection id="concernees">Personnes concernées</LibelleSection>
          {concernees.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucun membre ne gagne ni ne perd de droit par ses groupes.
            </p>
          ) : (
            <>
              <ul
                aria-labelledby="concernees"
                className="flex flex-col gap-1 text-sm"
              >
                {concernees.map(({ compte, gagnes, perdus }) => (
                  <li key={compte}>
                    <strong>{personne(compte)}</strong>{' '}
                    {gagnes.length > 0 && (
                      <span className="text-success">
                        reçoit : {lister(gagnes)}
                      </span>
                    )}
                    {gagnes.length > 0 && perdus.length > 0 && ' · '}
                    {perdus.length > 0 && (
                      <span className="text-danger">
                        ne reçoit plus : {lister(perdus)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="text-[13px] text-muted-foreground">
                Calculé sur les groupes seulement : un droit du rôle reste
                acquis.
              </p>
            </>
          )}
        </div>
        {echec && <Bandeau ton="anormal">{echec}</Bandeau>}
        <DialogFooter>
          <Button variant="outline" disabled={isPending} onClick={onClose}>
            Revenir
          </Button>
          <Button
            disabled={isPending || brouillon.length === 0}
            onClick={enregistrer}
          >
            Enregistrer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
