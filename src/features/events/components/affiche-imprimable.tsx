'use client';

import { Printer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { Affiche, type AfficheProps } from '@/components/ui/affiche/affiche';
import { Button } from '@/components/ui/button';

import { useEventQRCode } from '../api/get-qr-code';

interface AfficheImprimableProps {
  affiche: AfficheProps;
  lieu: string;
  /** Absent tant que l'événement n'est pas enregistré : pas encore de QR code. */
  eventId?: number;
}

/**
 * La feuille vit hors de l'écran, à la racine de la page : à l'impression, tout
 * le reste est masqué. `display: none` empêcherait la photo de se charger.
 */
const STYLE_FEUILLE = `
.feuille-a4 { position: fixed; left: -300mm; top: 0; width: 210mm; height: 296mm;
  box-sizing: border-box; padding: 12mm 17mm; background: #fff; color: #121212;
  display: flex; flex-direction: column; justify-content: space-between;
  print-color-adjust: exact; -webkit-print-color-adjust: exact; }
.feuille-a4 .pied { display: flex; align-items: center; gap: 8mm; font-size: 14pt; line-height: 1.35; }
.feuille-a4 .pied img { width: 42mm; height: 42mm; }
@media print {
  @page { size: A4 portrait; margin: 0; }
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
  body > *:not(.feuille-a4) { display: none !important; }
  .feuille-a4 { position: static; }
}`;

/** Attend les images en grand : sinon la feuille part avec un cadre vide. */
async function preparerImages(feuille: HTMLElement): Promise<void> {
  const images = Array.from(feuille.querySelectorAll('img'));
  await Promise.all(
    images.map((image) => {
      image.loading = 'eager';
      if (image.srcset) image.sizes = '1600px';
      // Une photo injoignable ne doit pas empêcher d'imprimer le reste.
      return image.decode().catch(() => undefined);
    }),
  );
}

export function AfficheImprimable({
  affiche,
  lieu,
  eventId,
}: AfficheImprimableProps) {
  const feuille = useRef<HTMLDivElement>(null);
  const [monte, setMonte] = useState(false);
  useEffect(() => setMonte(true), []);
  const { data: qr, isError } = useEventQRCode(eventId ?? 0, Boolean(eventId));

  const imprimer = async () => {
    if (feuille.current) await preparerImages(feuille.current);
    window.print();
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 rounded-sm bg-white p-5 text-[#121212] shadow-md">
        <Affiche {...affiche} />
        <div className="flex items-center gap-3 text-sm">
          {qr && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt="QR code d’inscription" className="size-[84px]" />
          )}
          <span className="font-semibold">
            {eventId
              ? 'Scannez pour vous inscrire'
              : 'Le QR code arrive ici après l’enregistrement.'}
          </span>
        </div>
      </div>
      {isError && (
        <p role="alert" className="text-sm text-destructive">
          Le QR code n’a pas pu être chargé.
        </p>
      )}
      <Button type="button" onClick={() => void imprimer()} disabled={!qr}>
        <Printer className="size-4" aria-hidden="true" />
        Imprimer en A4
      </Button>
      {monte &&
        createPortal(
          <div
            ref={feuille}
            data-testid="feuille-a4"
            // Classes de STYLE_FEUILLE, pas de Tailwind.
            // eslint-disable-next-line tailwindcss/no-custom-classname
            className="feuille-a4"
            aria-hidden="true"
          >
            <style>{STYLE_FEUILLE}</style>
            <Affiche {...affiche} />
            {/* eslint-disable-next-line tailwindcss/no-custom-classname */}
            <div className="pied">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {qr && <img src={qr} alt="QR code" />}
              <div>
                <strong>Scannez pour vous inscrire</strong>
                <br />
                {lieu}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
