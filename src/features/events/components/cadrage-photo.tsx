'use client';

import { type PointerEvent, useRef } from 'react';

import type { PhotoAffiche } from '../types/formulaire';

export type Cadrage = { x: number; y: number };

interface CadragePhotoProps {
  photo: PhotoAffiche;
  cadrage: Cadrage;
  onChange: (cadrage: Cadrage) => void;
}

/** Largeur / hauteur de la photo dans l'affiche. */
const FORMAT_CADRE = 3 / 2;
const borner = (valeur: number) =>
  Math.round(Math.min(100, Math.max(0, valeur)));

/** Choisir la partie visible de la photo : en la glissant, ou aux curseurs. */
export function CadragePhoto({ photo, cadrage, onChange }: CadragePhotoProps) {
  const depart = useRef<{ px: number; py: number; cadrage: Cadrage } | null>(
    null,
  );
  const formatPhoto = photo.largeur / photo.hauteur;

  const glisser = (e: PointerEvent<HTMLDivElement>) => {
    if (!depart.current) return;
    const { width, height } = e.currentTarget.getBoundingClientRect();
    // Ce qui dépasse du cadre : le chemin que la photo peut parcourir.
    const enTropX = Math.max(0, height * formatPhoto - width);
    const enTropY = Math.max(0, width / formatPhoto - height);
    const { px, py, cadrage: initial } = depart.current;
    onChange({
      x: enTropX
        ? borner(initial.x - ((e.clientX - px) / enTropX) * 100)
        : initial.x,
      y: enTropY
        ? borner(initial.y - ((e.clientY - py) / enTropY) * 100)
        : initial.y,
    });
  };

  const curseurs = [
    { axe: 'x', libelle: 'De gauche à droite', utile: formatPhoto > 1.51 },
    { axe: 'y', libelle: 'De haut en bas', utile: formatPhoto < 1.49 },
  ] as const;

  return (
    <div className="grid gap-3">
      <div
        data-testid="cadre-photo"
        className="cursor-grab touch-none select-none overflow-hidden rounded-lg border border-border active:cursor-grabbing"
        style={{ aspectRatio: FORMAT_CADRE }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          depart.current = { px: e.clientX, py: e.clientY, cadrage };
        }}
        onPointerMove={glisser}
        onPointerUp={() => (depart.current = null)}
        onPointerCancel={() => (depart.current = null)}
      >
        {/* Fichier local ou image déjà réduite par l'API. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.apercu}
          alt={photo.alt}
          draggable={false}
          className="size-full object-cover"
          style={{ objectPosition: `${cadrage.x}% ${cadrage.y}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Glissez la photo pour choisir ce qui reste visible, ou utilisez le
        curseur.
      </p>
      {curseurs
        .filter(({ utile }) => utile)
        .map(({ axe, libelle }) => (
          <label key={axe} className="grid gap-1 text-sm font-medium">
            {libelle}
            <input
              type="range"
              min={0}
              max={100}
              value={cadrage[axe]}
              onChange={(e) =>
                onChange({ ...cadrage, [axe]: Number(e.target.value) })
              }
              className="h-6 w-full accent-primary"
            />
          </label>
        ))}
    </div>
  );
}
