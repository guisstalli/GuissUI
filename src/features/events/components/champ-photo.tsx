'use client';

import { ImagePlus, Trash2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/form/label';
import { Input } from '@/components/ui/input';

import type { PhotoAffiche } from '../types/formulaire';
import { TYPES_IMAGE, verifierImage } from '../utils/image-evenement';

import { CadragePhoto, type Cadrage } from './cadrage-photo';

interface ChampPhotoProps {
  photo: PhotoAffiche | null;
  cadrage: Cadrage;
  erreurs: { alt?: string; credit?: string };
  onPhoto: (photo: PhotoAffiche | null) => void;
  onCadrage: (cadrage: Cadrage) => void;
}

const CENTRE: Cadrage = { x: 50, y: 50 };

const TEXTES = [
  {
    champ: 'alt',
    libelle: 'Ce que montre la photo',
    exemple: 'Une file de patients devant le centre de santé',
  },
  {
    champ: 'credit',
    libelle: 'Auteur et licence',
    exemple: 'Awa Ndiaye, avec son accord',
  },
] as const;

/** Photo de l'affiche : import, textes obligatoires pour publier, cadrage. */
export function ChampPhoto({
  photo,
  cadrage,
  erreurs,
  onPhoto,
  onCadrage,
}: ChampPhotoProps) {
  const id = useId();
  const champFichier = useRef<HTMLInputElement>(null);
  const [erreur, setErreur] = useState('');

  const remplacer = (nouvelle: PhotoAffiche | null) => {
    if (photo?.fichier) URL.revokeObjectURL(photo.apercu);
    onPhoto(nouvelle);
    onCadrage(CENTRE);
  };

  const importer = async (fichier: File | undefined) => {
    if (!fichier) return;
    setErreur('');
    try {
      const dimensions = await verifierImage(fichier, 'affiche');
      // Une autre photo n'a ni le même sujet ni le même auteur.
      remplacer({
        ...dimensions,
        image: null,
        fichier,
        apercu: URL.createObjectURL(fichier),
        alt: '',
        credit: '',
      });
    } catch (e) {
      setErreur((e as Error).message);
    }
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => champFichier.current?.click()}
        >
          <ImagePlus className="size-4" aria-hidden="true" />
          {photo ? 'Changer la photo' : 'Importer une photo'}
        </Button>
        {photo && (
          <Button type="button" variant="ghost" onClick={() => remplacer(null)}>
            <Trash2 className="size-4" aria-hidden="true" />
            Retirer
          </Button>
        )}
        <input
          ref={champFichier}
          type="file"
          accept={TYPES_IMAGE.join(',')}
          aria-label="Fichier de la photo"
          tabIndex={-1}
          className="sr-only"
          onChange={(e) => {
            void importer(e.target.files?.[0]);
            // Permet de reprendre le même fichier après un refus.
            e.target.value = '';
          }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        JPEG, PNG ou WebP, 5 Mo maximum. La date et le titre s’écrivent seuls
        sur l’affiche. Sans photo, l’affiche garde un motif neutre.
      </p>
      {erreur && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {erreur}
        </p>
      )}
      {photo && (
        <div className="grid gap-5 md:grid-cols-2">
          <CadragePhoto photo={photo} cadrage={cadrage} onChange={onCadrage} />
          <div className="grid content-start gap-4">
            {TEXTES.map(({ champ, libelle, exemple }) => (
              <div key={champ} className="grid gap-2">
                <Label htmlFor={`${id}-${champ}`}>{libelle}</Label>
                <Input
                  id={`${id}-${champ}`}
                  value={photo[champ]}
                  placeholder={exemple}
                  onChange={(e) =>
                    onPhoto({ ...photo, [champ]: e.target.value })
                  }
                  aria-invalid={Boolean(erreurs[champ])}
                  aria-describedby={
                    erreurs[champ] ? `${id}-${champ}-erreur` : undefined
                  }
                />
                {erreurs[champ] && (
                  <p
                    id={`${id}-${champ}-erreur`}
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {erreurs[champ]}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
