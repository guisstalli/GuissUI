'use client';

import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer/drawer';
import { Spinner } from '@/components/ui/spinner/spinner';

import { useCompte } from '../../api/get-compte';
import type { UserListItem } from '../../types/schemas';

import { AccesApplications } from './acces-applications';
import { IdentiteForm } from './identite-form';
import { SecuriteCompte } from './securite-compte';
import { SitesDuCompte } from './sites-du-compte';

interface GererCompteProps {
  user: UserListItem;
  onClose: () => void;
}

export function GererCompte({ user, onClose }: GererCompteProps) {
  const { data: fiche, isError, refetch } = useCompte(user.id);
  const nom = [user.user_profile?.first_name, user.user_profile?.last_name]
    .filter(Boolean)
    .join(' ');

  return (
    // `Drawer` et non `Sheet` : même bibliothèque que les confirmations qu'il ouvre. Avec `Sheet`, les deux se disputent le focus sans fin.
    <Drawer open onOpenChange={(ouvert) => !ouvert && onClose()}>
      <DrawerContent className="flex w-full flex-col overflow-y-auto p-0 text-sm sm:max-w-lg">
        <DrawerHeader className="border-b p-4 pr-12 text-left">
          <DrawerTitle>{nom || user.email}</DrawerTitle>
          <DrawerDescription>{user.email}</DrawerDescription>
        </DrawerHeader>

        <div className="flex flex-col gap-8 p-4 pb-8">
          {isError ? (
            <div role="alert" className="space-y-3">
              <p>La fiche de ce compte n&apos;a pas pu être chargée.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Réessayer
              </Button>
            </div>
          ) : !fiche ? (
            <div className="flex h-40 items-center justify-center">
              <Spinner size="md" />
            </div>
          ) : (
            <>
              {!fiche.peut_modifier && (
                <p className="rounded-md bg-muted p-3 text-muted-foreground">
                  Vous pouvez consulter ce compte, pas modifier sa fiche.
                </p>
              )}
              {/* La clé repart des valeurs du serveur après un enregistrement. */}
              <IdentiteForm
                key={JSON.stringify(user)}
                user={user}
                fiche={fiche}
              />
              {fiche.peut_modifier && <SitesDuCompte userId={user.id} />}
              <AccesApplications userId={user.id} fiche={fiche} />
              {fiche.peut_modifier && (
                <SecuriteCompte userId={user.id} fiche={fiche} />
              )}
            </>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
