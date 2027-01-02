'use client';

import { useState } from 'react';

import { PiedPages } from '@/components/ui/pied-pages/pied-pages';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

import { useAuditedModels, useAuditTrail } from '../../api/get-audit-trail';
import { useComptes } from '../../api/get-comptes';
import { useRechercheJournal } from '../../hooks/use-recherche-journal';
import type { AuditTrailEntry, Compte } from '../../types/schemas';
import {
  type FiltreModification,
  objetEnClair,
  sujetsDesModifications,
  verbeDe,
} from '../../utils/phrases-modifications';

import { CarteJournal } from './carte-journal';
import { auteurDe, Detail, LigneJournal, momentExact } from './ligne-journal';

const PAR_PAGE = 20;

const valeur = (v: unknown): string =>
  v === '' || v === null || v === undefined || v === 'None'
    ? 'vide'
    : String(v);

function DetailsModification({ entree }: { entree: AuditTrailEntry }) {
  const champs = Object.entries(entree.changes ?? {});
  return (
    <>
      <dl>
        <Detail libelle="Date">{momentExact(entree.timestamp)}</Detail>
        <Detail libelle="Adresse IP">{entree.ip_address || 'Aucune'}</Detail>
        <Detail libelle="Objet">{entree.object_repr}</Detail>
      </dl>
      {champs.length > 0 && (
        <>
          <h3 className="mt-3 font-semibold">Avant, après</h3>
          {/* Sans cette phrase, les points se liraient comme la vraie valeur. */}
          {entree.changes_redacted && (
            <p className="text-muted-foreground">
              Valeurs masquées : votre rôle ne lit pas les dossiers.
            </p>
          )}
          <dl>
            {champs.map(([champ, [avant, apres]]) => (
              <Detail key={champ} libelle={champ}>
                <del className="text-danger">{valeur(avant)}</del>{' '}
                <span aria-hidden="true">→</span>{' '}
                <ins className="text-success no-underline">{valeur(apres)}</ins>
              </Detail>
            ))}
          </dl>
        </>
      )}
    </>
  );
}

const SANS_COMPTE: Compte[] = [];

export function JournalModifications() {
  const { user } = useUser();
  const litLesDossiers = useHasCapability(CAPABILITY.PATIENTS_READ);
  const comptes =
    useComptes({ actif: hasPermission(user, 'users:view') }).data?.results ??
    SANS_COMPTE;
  const modeles = useAuditedModels().data ?? [];
  const recherche = useRechercheJournal<FiltreModification>(
    comptes,
    sujetsDesModifications(modeles),
  );
  const { compte, sujet, date_from, date_to } = recherche.filtres;
  const filtres = {
    actor_id: compte,
    ...sujet,
    date_from,
    date_to,
    search: recherche.texteLibre || undefined,
  };

  // Une autre recherche repart de la première page.
  const cle = JSON.stringify(filtres);
  const [position, setPosition] = useState({ cle, page: 1 });
  const page = position.cle === cle ? position.page : 1;
  const requete = useAuditTrail({
    limit: PAR_PAGE,
    offset: (page - 1) * PAR_PAGE,
    ...filtres,
  });
  const lignes = requete.data?.results ?? [];

  return (
    <CarteJournal
      titre="Journal des modifications"
      sousTitre={`Qui a créé, modifié ou supprimé une donnée${
        litLesDossiers
          ? ''
          : '. Patients et valeurs masqués : votre rôle ne lit pas les dossiers'
      }`}
      indice="Nom, action ou date"
      recherche={recherche}
      requete={requete}
      vide={requete.isSuccess && lignes.length === 0}
      jamais="Aucune modification enregistrée."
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
      {lignes.map((entree) => {
        const { actor, action, app_label, model, model_label } = entree;
        return (
          <LigneJournal
            key={entree.id}
            date={entree.timestamp}
            auteur={auteurDe(
              comptes.find(({ id }) => id === actor.id),
              actor.email,
              'Le système',
            )}
            details={<DetailsModification entree={entree} />}
          >
            {verbeDe(action)} {objetEnClair(app_label, model, model_label)}
          </LigneJournal>
        );
      })}
    </CarteJournal>
  );
}
