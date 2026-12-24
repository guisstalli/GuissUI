import { MessageCircle, Printer } from 'lucide-react';

import { Affiche } from '@/components/ui/affiche/affiche';
import { TexteRiche } from '@/components/ui/texte-riche/texte-riche';
import { clientEnv } from '@/config/env';
import { paths } from '@/config/paths';

import type { EventPublic } from '../../types/schemas';
import { afficheDe, lieuComplet, quand } from '../../utils/journee';

import { InscriptionJournee } from './inscription-journee';

function lienWhatsApp(journee: EventPublic): string {
  const adresse = `${clientEnv.APP_URL}${paths.events.publicDetail.getHref(journee.slug)}`;
  const texte = `${journee.titre}\n${quand(journee)}\n${lieuComplet(journee)}\n${adresse}`;
  return `https://wa.me/?text=${encodeURIComponent(texte)}`;
}

export function FicheJournee({ journee }: { journee: EventPublic }) {
  return (
    <div className="colonnes pt-5" style={{ columnGap: 80 }}>
      <div
        className="a-imprimer grid gap-6"
        style={{ flex: '0 1 440px', minWidth: 'min(100%, 300px)' }}
      >
        <Affiche {...afficheDe(journee)} />
        {journee.affiche?.credit ? (
          <p className="cap">{journee.affiche.credit}</p>
        ) : null}
        <div className="hors-impression flex flex-wrap gap-x-6 gap-y-1">
          <a
            className="ln"
            href={lienWhatsApp(journee)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={18} aria-hidden="true" />
            Partager sur WhatsApp
          </a>
          <button type="button" className="ln" onClick={() => window.print()}>
            <Printer size={18} aria-hidden="true" />
            Imprimer l’affiche
          </button>
        </div>
      </div>
      <div
        className="hors-impression grid min-w-0 gap-10"
        style={{ flex: '1 1 480px' }}
      >
        <h1 className="se titre-page">{journee.titre}</h1>
        <InscriptionJournee journee={journee} />
        {journee.description_html ? (
          <TexteRiche html={journee.description_html} />
        ) : journee.description ? (
          <p className="texte-riche whitespace-pre-line">
            {journee.description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
