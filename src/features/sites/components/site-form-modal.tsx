'use client';

import { useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';
import { Skeleton } from '@/components/ui/skeleton';

import { useCreateSite } from '../api/create-site';
import { useSite } from '../api/get-site';
import { useSites } from '../api/get-sites';
import { useUpdateSite } from '../api/update-site';
import type { Site } from '../types';
import { erreursSite } from '../utils/erreurs-site';

interface SiteFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Site à modifier ; sans lui, c'est un ajout. */
  siteId?: number;
}

/** Montée à l'ouverture : une saisie abandonnée ne revient pas. */
export const SiteFormModal = ({
  open,
  onOpenChange,
  siteId,
}: SiteFormModalProps) => {
  const fermer = () => onOpenChange(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>
            {siteId === undefined ? 'Ajouter un site' : 'Modifier le site'}
          </DialogTitle>
        </DialogHeader>
        {siteId === undefined ? (
          <Formulaire onFermer={fermer} />
        ) : (
          <Modification siteId={siteId} onFermer={fermer} />
        )}
      </DialogContent>
    </Dialog>
  );
};

/** La fiche se lit d'abord : la liste n'a pas l'adresse, et l'enregistrer vide l'effacerait. */
function Modification({
  siteId,
  onFermer,
}: {
  siteId: number;
  onFermer: () => void;
}) {
  const { data: site, isPending } = useSite(siteId);
  if (isPending) {
    return (
      <div role="status" className="space-y-3">
        <span className="sr-only">Chargement du site</span>
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    );
  }
  if (!site) {
    return (
      <Bandeau ton="anormal">
        Le site n&apos;a pas pu être chargé. Fermez et réessayez.
      </Bandeau>
    );
  }
  return <Formulaire site={site} onFermer={onFermer} />;
}

function Formulaire({ site, onFermer }: { site?: Site; onFermer: () => void }) {
  const [nom, setNom] = useState(site?.libelle ?? '');
  const [code, setCode] = useState(site?.code ?? '');
  const [adresse, setAdresse] = useState(site?.adresse ?? '');
  const [essai, setEssai] = useState(false);
  const { addNotification } = useNotifications();
  const { data: tous } = useSites({ params: { limit: 200 } });

  const fini = (title: string) => ({
    onSuccess: () => {
      addNotification({ type: 'success', title });
      onFermer();
    },
  });
  const ajouter = useCreateSite({ mutationConfig: fini('Site ajouté') });
  const modifier = useUpdateSite({ mutationConfig: fini('Site modifié') });
  const enCours = ajouter.isPending || modifier.isPending;

  const erreurs = erreursSite(
    { nom, code },
    (tous?.results ?? []).filter(({ id }) => id !== site?.id),
  );

  const valider = () => {
    setEssai(true);
    if (erreurs.nom || erreurs.code) return;
    const data = {
      libelle: nom.trim(),
      code: code.trim().toUpperCase(),
      adresse: adresse.trim(),
    };
    if (site?.id) modifier.mutate({ siteId: site.id, data });
    else ajouter.mutate({ data });
  };

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
        <ChampSaisie
          libelle="Nom"
          valeur={nom}
          onChange={setNom}
          maxLength={255}
          erreur={essai ? erreurs.nom : undefined}
          obligatoire
        />
        <ChampSaisie
          libelle="Code"
          valeur={code}
          onChange={setCode}
          erreur={essai ? erreurs.code : undefined}
          rendre={(attributs) => (
            <Input
              {...attributs}
              aria-required="true"
              maxLength={50}
              placeholder="Ex. THS"
              autoCapitalize="characters"
              className="uppercase placeholder:normal-case"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          )}
          obligatoire
        />
        <div className="sm:col-span-2">
          <ChampSaisie
            libelle="Adresse (facultatif)"
            valeur={adresse}
            onChange={setAdresse}
          />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onFermer} disabled={enCours}>
          Annuler
        </Button>
        <Button onClick={valider} isLoading={enCours} disabled={enCours}>
          {site ? 'Enregistrer' : 'Ajouter'}
        </Button>
      </DialogFooter>
    </>
  );
}
