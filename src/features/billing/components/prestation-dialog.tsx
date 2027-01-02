'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { Textarea } from '@/components/ui/form/textarea';
import { useNotifications } from '@/components/ui/notifications';
import { montantASaisir } from '@/utils/montant';

import { useCreatePrestation } from '../api/create-prestation';
import { useUpdatePrestation } from '../api/update-prestation';
import type { Prestation } from '../types/schemas';

interface PrestationDialogProps {
  /** Absente : ajout. */
  prestation?: Prestation;
  /** Catalogue entier : l'API accepte deux fois le même nom, pas l'écran. */
  catalogue: readonly Prestation[];
  onFermer: () => void;
}

const comparable = (nom: string) => nom.trim().toLocaleLowerCase('fr');

export function PrestationDialog({
  prestation,
  catalogue,
  onFermer,
}: PrestationDialogProps) {
  const [nom, setNom] = useState(prestation?.libelle ?? '');
  const [prix, setPrix] = useState(
    prestation ? montantASaisir(prestation.prix) : '',
  );
  const [description, setDescription] = useState(prestation?.description ?? '');
  const [essai, setEssai] = useState(false);
  const { addNotification } = useNotifications();

  const fini = (title: string) => () => {
    addNotification({ type: 'success', title });
    onFermer();
  };
  const ajouter = useCreatePrestation({
    onSuccess: fini('Prestation ajoutée'),
  });
  const modifier = useUpdatePrestation({
    onSuccess: fini('Prestation modifiée'),
  });
  const enCours = ajouter.isPending || modifier.isPending;

  const prixLu = prix.replace(/\s/g, '');
  const erreurNom = !nom.trim()
    ? 'Écrivez le nom de la prestation.'
    : catalogue.some(
          ({ id, libelle }) =>
            id !== prestation?.id && comparable(libelle) === comparable(nom),
        )
      ? 'Cette prestation existe déjà.'
      : undefined;
  const erreurPrix = /^\d+$/.test(prixLu)
    ? undefined
    : 'Écrivez le prix en chiffres, sans virgule.';

  const valider = () => {
    setEssai(true);
    if (erreurNom || erreurPrix) return;
    const fiche = {
      libelle: nom.trim(),
      prix: prixLu,
      description: description.trim(),
    };
    if (prestation) modifier.mutate({ id: prestation.id, ...fiche });
    else ajouter.mutate(fiche);
  };

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>
            {prestation ? 'Modifier la prestation' : 'Ajouter une prestation'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <ChampSaisie
            libelle="Nom"
            valeur={nom}
            onChange={setNom}
            maxLength={200}
            erreur={essai ? erreurNom : undefined}
            obligatoire
          />
          <ChampSaisie
            libelle="Prix (F CFA)"
            valeur={prix}
            onChange={setPrix}
            erreur={essai ? erreurPrix : undefined}
            obligatoire
          />
          <ChampSaisie
            libelle="Description (facultatif)"
            valeur={description}
            onChange={setDescription}
            rendre={(attributs) => (
              <Textarea
                {...attributs}
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            )}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onFermer} disabled={enCours}>
            Annuler
          </Button>
          <Button onClick={valider} isLoading={enCours} disabled={enCours}>
            {prestation ? 'Enregistrer' : 'Ajouter'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
