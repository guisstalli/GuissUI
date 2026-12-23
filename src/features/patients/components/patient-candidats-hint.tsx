'use client';

import { Users } from 'lucide-react';
import Link from 'next/link';
import { isValidPhoneNumber } from 'react-phone-number-input';

import { DELAIS } from '@/config/delais';
import { useDebounce } from '@/hooks/use-debounce';

import { type RechercheCandidats, useCandidats } from '../api/find-candidats';

export interface IdentiteSaisie {
  name?: string;
  last_name?: string;
  /** AAAA-MM-JJ. */
  date_de_naissance?: string;
  phone_number?: string | null;
}

/** Première année acceptée par l'API ; évite de chercher pendant la frappe (« 0019 »). */
const ANNEE_MIN = 1900;

function rechercheDepuis(identite: IdentiteSaisie): RechercheCandidats | null {
  const name = identite.name?.trim();
  const last_name = identite.last_name?.trim();
  const annee_naissance = Number(identite.date_de_naissance?.slice(0, 4));
  if (!name || !last_name) return null;
  if (
    !(annee_naissance >= ANNEE_MIN) ||
    annee_naissance > new Date().getFullYear()
  ) {
    return null;
  }
  const telephone = identite.phone_number;
  return {
    name,
    last_name,
    annee_naissance,
    ...(telephone && isValidPhoneNumber(telephone)
      ? { phone_number: telephone }
      : {}),
  };
}

/**
 * « Ce patient existe peut-être déjà » : avertit et propose d'ouvrir la fiche.
 *
 * Ne bloque jamais : beaucoup de personnes portent presque le même nom, et
 * seul l'agent peut trancher. La fiche s'ouvre dans un nouvel onglet pour ne
 * pas perdre la saisie.
 */
export function PatientCandidatsHint(identite: IdentiteSaisie) {
  const { name, last_name, date_de_naissance, phone_number } = identite;
  // Une chaîne, comparée par valeur : un objet neuf à chaque rendu relancerait
  // l'attente sans fin.
  const saisie = useDebounce(
    JSON.stringify(
      rechercheDepuis({ name, last_name, date_de_naissance, phone_number }),
    ),
    DELAIS.RECHERCHE_DOUBLON_MS,
  );
  const { data } = useCandidats(JSON.parse(saisie));

  // Le téléphone seul est déjà annoncé sous son champ (`PhoneLookupHint`).
  const candidats = (data ?? []).filter(
    ({ raisons }) => raisons.join() !== 'téléphone',
  );
  if (candidats.length === 0) return null;

  return (
    <div
      role="status"
      className="space-y-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs text-amber-800"
    >
      <p className="flex items-center gap-1.5 font-medium">
        <Users className="size-3.5 shrink-0" aria-hidden="true" />
        Ce patient existe peut-être déjà
      </p>
      <ul className="space-y-1">
        {candidats.map((candidat) => (
          <li key={candidat.id}>
            <strong>
              {candidat.name} {candidat.last_name}
            </strong>
            , né(e) en {candidat.annee_naissance}
            {candidat.site ? `, ${candidat.site}` : ''} — {candidat.examens}{' '}
            examen{candidat.examens > 1 ? 's' : ''} (
            {candidat.force === 'forte'
              ? 'forte ressemblance'
              : 'nom semblable'}
            ).{' '}
            <Link
              href={`/patients/${candidat.id}`}
              target="_blank"
              rel="noopener"
              className="font-medium underline underline-offset-2"
            >
              Ouvrir la fiche
              <span className="sr-only">
                {' '}
                de {candidat.name} {candidat.last_name} (nouvel onglet)
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p>Si ce n’est pas la même personne, continuez la création.</p>
    </div>
  );
}
