import type { FormulaireEvenement, PhotoAffiche } from '../types/formulaire';
import type {
  EventCreateInput,
  EventStaff,
  ImageEvenement,
} from '../types/schemas';

import {
  htmlAEnregistrer,
  nettoyerHtml,
  texteEnHtml,
} from './html-description';

const CENTRE = 50;

/** Les champs `time` attendent HH:MM ; l'API renvoie HH:MM:SS. */
const heure = (valeur: string) => valeur.slice(0, 5);

export const photoDe = (image: ImageEvenement): PhotoAffiche => ({
  image,
  fichier: null,
  apercu: image.url_1600,
  largeur: image.largeur,
  hauteur: image.hauteur,
  alt: image.alt,
  credit: image.credit,
});

/** Valeurs de départ : un formulaire vide, ou l'événement tel qu'il est. */
export function valeursDe(event?: EventStaff): FormulaireEvenement {
  return {
    titre: event?.titre ?? '',
    date_event: event?.date_event ?? '',
    date_fin: event?.date_fin ?? '',
    heure_debut: heure(event?.heure_debut ?? '08:00'),
    heure_fin: heure(event?.heure_fin ?? '16:00'),
    lieu: event?.lieu ?? '',
    ville: event?.ville ?? '',
    // Aucun public choisi d'avance : le formulaire le demande.
    type_examen: event?.type_examen as FormulaireEvenement['type_examen'],
    capacite_max: event?.capacite_max ?? null,
    pour_conducteurs: event?.pour_conducteurs ?? false,
    gratuit: event?.gratuit ?? false,
    lien_inscription_externe: event?.lien_inscription_externe ?? '',
    // Un événement créé avant que le site ne soit requis n'en a pas : le
    // formulaire le demandera, c'est l'occasion de le rattacher.
    site_id: event?.site_id ?? (undefined as unknown as number),
    description_html: event?.description_html
      ? nettoyerHtml(event.description_html)
      : texteEnHtml(event?.description ?? ''),
    photo: event?.affiche ? photoDe(event.affiche) : null,
    cadrage_x: event?.cadrage_x ?? CENTRE,
    cadrage_y: event?.cadrage_y ?? CENTRE,
  };
}

export function versEnvoi(
  { photo: _photo, ...valeurs }: FormulaireEvenement,
  afficheId: string | null,
): EventCreateInput {
  return {
    ...valeurs,
    // Une chaîne vide n'est pas une date : `null` = une seule journée.
    date_fin: valeurs.date_fin || null,
    description_html: htmlAEnregistrer(valeurs.description_html),
    affiche_id: afficheId,
  };
}

/** Les textes de la photo ont changé depuis son envoi, ou elle n'est pas envoyée. */
export const photoAEnvoyer = (photo: PhotoAffiche): boolean =>
  photo.fichier !== null ||
  photo.alt !== photo.image?.alt ||
  photo.credit !== photo.image?.credit;

const egaux = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

/** Ce qui a changé à l'écran depuis l'envoi : l'enregistrement ne doit pas l'effacer. */
export function saisiDepuis(
  envoyees: FormulaireEvenement,
  courantes: FormulaireEvenement,
): Partial<FormulaireEvenement> {
  return Object.fromEntries(
    Object.entries(courantes).filter(
      ([champ, valeur]) =>
        !egaux(valeur, envoyees[champ as keyof FormulaireEvenement]),
    ),
  );
}

/**
 * La photo à l'écran une fois l'envoi fini : l'image en ligne, avec les textes
 * corrigés entre-temps. Une autre photo choisie entre-temps reste en place.
 */
export function photoApresEnvoi(
  courante: PhotoAffiche | null,
  envoyee: PhotoAffiche | null,
  image: ImageEvenement,
): PhotoAffiche | null {
  if (!courante || courante.apercu !== envoyee?.apercu) return courante;
  const enLigne = photoDe(image);
  return {
    ...enLigne,
    alt: courante.alt === envoyee.alt ? enLigne.alt : courante.alt,
    credit:
      courante.credit === envoyee.credit ? enLigne.credit : courante.credit,
  };
}
