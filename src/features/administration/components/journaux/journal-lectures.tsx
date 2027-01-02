'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { PiedPages } from '@/components/ui/pied-pages/pied-pages';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';

import { useComptes } from '../../api/get-comptes';
import {
  READ_OBJECT_LABELS,
  READ_OBJECT_TYPES,
  type ReadLogEntry,
  type ReadObjectType,
  useReadLog,
} from '../../api/get-read-log';
import { useRechercheJournal } from '../../hooks/use-recherche-journal';
import type { Compte } from '../../types/schemas';

import { CarteJournal } from './carte-journal';
import { auteurDe, LigneJournal } from './ligne-journal';

const PAR_PAGE = 20;
const SANS_COMPTE: Compte[] = [];

const QUOI: Record<ReadObjectType, string> = {
  patient: 'a ouvert la fiche',
  examen_adult: "a ouvert l'examen",
  examen_child: "a ouvert l'examen",
  driver: 'a ouvert la fiche du conducteur',
};
const SUJETS = READ_OBJECT_TYPES.map((type) => ({
  libelle: READ_OBJECT_LABELS[type],
  filtre: type,
}));
const estConnu = (type: string): type is ReadObjectType =>
  (READ_OBJECT_TYPES as readonly string[]).includes(type);

const nomDuPatient = ({ patient_prenom, patient_nom }: ReadLogEntry) =>
  [patient_prenom, patient_nom].filter(Boolean).join(' ') || 'Patient sans nom';

/** Qui a ouvert quel dossier, identité du patient comprise. */
export function JournalLectures() {
  const { user } = useUser();
  const comptes =
    useComptes({ actif: hasPermission(user, 'users:view') }).data?.results ??
    SANS_COMPTE;
  const recherche = useRechercheJournal<ReadObjectType>(comptes, SUJETS);
  const { compte, sujet, date_from, date_to } = recherche.filtres;
  const filtres = { user_id: compte, object_type: sujet, date_from, date_to };
  // L'API ne cherche pas par nom de patient : un texte qui ne désigne rien
  // qu'elle sache filtrer ne doit pas rendre le journal entier.
  const introuvable = recherche.texteLibre !== '';

  const cle = JSON.stringify(filtres);
  const [position, setPosition] = useState({ cle, page: 1 });
  const page = position.cle === cle ? position.page : 1;
  const requete = useReadLog({
    limit: PAR_PAGE,
    offset: (page - 1) * PAR_PAGE,
    ...filtres,
  });
  const lignes = introuvable ? [] : (requete.data?.results ?? []);

  return (
    <CarteJournal
      titre="Qui a lu quel dossier"
      sousTitre="En ajout seul : personne ne peut modifier ni effacer une ligne"
      indice="Personne ou date"
      recherche={recherche}
      requete={requete}
      vide={requete.isSuccess && lignes.length === 0}
      jamais="Aucune lecture enregistrée."
      pied={
        <PiedPages
          page={page}
          pages={Math.ceil((requete.data?.count ?? 0) / PAR_PAGE)}
          enCours={requete.isFetching}
          onPrecedent={() => setPosition({ cle, page: page - 1 })}
          onSuivant={() => setPosition({ cle, page: page + 1 })}
        />
      }
    >
      {lignes.map((ligne) => {
        const type = ligne.object_type;
        return (
          <LigneJournal
            key={ligne.id}
            date={ligne.created_at}
            // Le rôle est celui de la personne au moment de la lecture.
            auteur={{
              ...auteurDe(
                comptes.find(({ id }) => id === ligne.user_id),
                ligne.user_email,
                'Compte supprimé',
              ),
              role: ligne.role,
            }}
          >
            {estConnu(type) ? QUOI[type] : 'a ouvert'}{' '}
            <Badge variant="info">
              {estConnu(type) ? READ_OBJECT_LABELS[type] : type}
            </Badge>{' '}
            <span className="font-medium">{nomDuPatient(ligne)}</span>
          </LigneJournal>
        );
      })}
    </CarteJournal>
  );
}
