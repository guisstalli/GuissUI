'use client';

import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { Label } from '@/components/ui/form/label';
import { Input } from '@/components/ui/input';

import { useUploadEventImage } from '../api/upload-event-image';
import type { ImageEvenement } from '../types/schemas';
import { TYPES_IMAGE, verifierImage } from '../utils/image-evenement';

interface InsererImageDialogProps {
  onFermer: () => void;
  onInserer: (image: ImageEvenement) => void;
}

export function InsererImageDialog({
  onFermer,
  onInserer,
}: InsererImageDialogProps) {
  const [fichier, setFichier] = useState<File | null>(null);
  const [alt, setAlt] = useState('');
  const [credit, setCredit] = useState('');
  const [erreur, setErreur] = useState('');
  const { mutate: envoyer, isPending } = useUploadEventImage();
  const complet = fichier && alt.trim() && credit.trim();

  const choisir = async (choisi: File | undefined) => {
    setFichier(null);
    setErreur('');
    if (!choisi) return;
    try {
      await verifierImage(choisi, 'texte');
      setFichier(choisi);
    } catch (e) {
      setErreur((e as Error).message);
    }
  };

  const valider = (e: FormEvent) => {
    e.preventDefault();
    if (!complet) return;
    envoyer(
      { fichier, alt: alt.trim(), credit: credit.trim(), usage: 'texte' },
      {
        onSuccess: (image) => {
          onInserer(image);
          onFermer();
        },
      },
    );
  };

  return (
    <Dialog open onOpenChange={onFermer}>
      <DialogContent className="sm:max-w-[460px]">
        <form onSubmit={valider} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Ajouter une image</DialogTitle>
            <DialogDescription>
              JPEG, PNG ou WebP, 5 Mo maximum. L’auteur s’affiche sous l’image,
              vous pouvez ensuite changer ce texte.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="image-fichier">Fichier</Label>
            <Input
              id="image-fichier"
              type="file"
              accept={TYPES_IMAGE.join(',')}
              onChange={(e) => void choisir(e.target.files?.[0])}
              className="h-10"
            />
            {erreur && (
              <p role="alert" className="text-sm text-destructive">
                {erreur}
              </p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="image-alt">Ce que montre l’image</Label>
            <Input
              id="image-alt"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="image-credit">Auteur et licence</Label>
            <Input
              id="image-credit"
              value={credit}
              onChange={(e) => setCredit(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onFermer}>
              Fermer
            </Button>
            <Button type="submit" disabled={!complet || isPending}>
              {isPending ? 'Envoi de l’image…' : 'Insérer l’image'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
