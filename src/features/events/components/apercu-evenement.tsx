'use client';

import dayjs from 'dayjs';
import 'dayjs/locale/fr';

import {
  Affiche,
  heureCourte,
  type AfficheProps,
} from '@/components/ui/affiche/affiche';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs/tabs';

import type { FormulaireEvenement } from '../types/formulaire';
import { htmlAEnregistrer } from '../utils/html-description';

import { AfficheImprimable } from './affiche-imprimable';
import { STYLE_DESCRIPTION } from './style-description';

interface ApercuEvenementProps {
  valeurs: FormulaireEvenement;
  eventId?: number;
  /** Adresse publique, connue après le premier enregistrement. */
  lien?: string;
}

const ONGLETS = [
  { valeur: 'site', libelle: 'Site' },
  { valeur: 'whatsapp', libelle: 'WhatsApp' },
  { valeur: 'imprimer', libelle: 'À imprimer' },
];

function quand({
  date_event,
  date_fin,
  heure_debut,
  heure_fin,
}: FormulaireEvenement): string {
  if (!date_event) return 'Date à choisir';
  const jour = (iso: string) => dayjs(iso).locale('fr').format('dddd D MMMM');
  const jours =
    date_fin && date_fin !== date_event
      ? `Du ${jour(date_event)} au ${jour(date_fin)}`
      : jour(date_event);
  const heures = [heure_debut, heure_fin].filter(Boolean).map(heureCourte);
  const texte = [jours, heures.join(' à ')].filter(Boolean).join(', ');
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/** Ce que verra le public, mis à jour à chaque frappe. */
export function ApercuEvenement({
  valeurs,
  eventId,
  lien,
}: ApercuEvenementProps) {
  const { photo, cadrage_x: x, cadrage_y: y } = valeurs;
  const affiche: AfficheProps = {
    titre: valeurs.titre,
    date: valeurs.date_event,
    heureDebut: valeurs.heure_debut,
    heureFin: valeurs.heure_fin,
    etiquette: valeurs.gratuit ? 'Gratuit' : undefined,
    cadrage: { x, y },
    image: photo && {
      url_1600: photo.apercu,
      url_640: photo.image?.url_640 ?? photo.apercu,
      alt: photo.alt,
    },
  };
  const lieu = [valeurs.lieu, valeurs.ville].filter(Boolean).join(', ');
  const description = htmlAEnregistrer(valeurs.description_html);

  return (
    <Tabs defaultValue="site" className="gap-4">
      <TabsList className="h-10 w-full" aria-label="Type d’aperçu">
        {ONGLETS.map(({ valeur, libelle }) => (
          <TabsTrigger key={valeur} value={valeur}>
            {libelle}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="site" className="grid gap-4">
        <Affiche {...affiche} />
        <div className="rounded-lg border border-border bg-white p-4 text-[#121212]">
          <p className="text-sm text-[#555]">{lieu || 'Lieu à préciser'}</p>
          {description && (
            <div
              className={`${STYLE_DESCRIPTION} mt-4 max-h-80 overflow-y-auto !text-base`}
              // Passé par DOMPurify et la liste blanche dans `htmlAEnregistrer`.
              dangerouslySetInnerHTML={{ __html: description }}
            />
          )}
        </div>
      </TabsContent>
      <TabsContent value="whatsapp">
        <div className="rounded-lg bg-[#e9e4dc] p-4">
          <div className="grid gap-2 rounded-lg bg-white p-2 text-[15px] leading-snug text-[#121212] shadow-sm">
            <Affiche {...affiche} />
            <div className="grid gap-1 px-1 pb-1">
              <strong>{valeurs.titre || 'Titre de la journée'}</strong>
              <span>{quand(valeurs)}</span>
              {lieu && <span>{lieu}</span>}
              <span className="break-all text-[#0369a1]">
                {lien ?? 'Le lien arrive ici après l’enregistrement.'}
              </span>
            </div>
          </div>
        </div>
      </TabsContent>
      <TabsContent value="imprimer">
        <AfficheImprimable affiche={affiche} lieu={lieu} eventId={eventId} />
      </TabsContent>
    </Tabs>
  );
}
