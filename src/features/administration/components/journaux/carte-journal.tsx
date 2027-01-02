'use client';

import { Search } from 'lucide-react';
import type { ReactNode } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { aujourdhui } from '@/utils/dates-fr';

import type { ComptesJournal } from '../../hooks/use-comptes-journal';
import type { RechercheJournal } from '../../hooks/use-recherche-journal';

const SANS_PERSONNES: Record<NonNullable<ComptesJournal['manque']>, string> = {
  interdit: 'votre compte ne lit pas la liste des comptes.',
  echec: "la liste des comptes n'a pas pu être chargée.",
  attente: 'la liste des comptes se charge encore.',
};

interface CarteJournalProps<T> {
  titre: string;
  sousTitre: string;
  lien?: ReactNode;
  indice: string;
  recherche: RechercheJournal<T>;
  personnes: ComptesJournal;
  requete: { isPending: boolean; isLoadingError: boolean; refetch: () => void };
  vide: boolean;
  /** Ce qui s'affiche quand le journal est vide, sans recherche. */
  jamais: string;
  children: ReactNode;
  pied?: ReactNode;
}

/** Cadre commun aux trois journaux : titre, recherche, dates, états. */
export function CarteJournal<T>({
  titre,
  sousTitre,
  lien,
  indice,
  recherche,
  personnes,
  requete,
  vide,
  jamais,
  children,
  pied,
}: CarteJournalProps<T>) {
  const { periode, setPeriode, propositions } = recherche;
  // Le texte est peut-être un nom : sans les comptes, rien ne permet de le dire.
  const manque = recherche.texteLibre ? personnes.manque : undefined;
  const toutAfficher = (
    <Button variant="outline" onClick={recherche.toutAfficher}>
      Tout afficher
    </Button>
  );

  return (
    <section
      aria-label={titre}
      className="rounded-xl border border-border bg-card"
    >
      <Collapsible>
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0 flex-1 basis-56">
            <h2 className="text-base font-semibold">{titre}</h2>
            <p className="text-[13px] text-muted-foreground">{sousTitre}</p>
          </div>
          {lien}
          <div className="relative w-full sm:w-64">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Chercher dans le journal"
              placeholder={indice}
              className="pl-8"
              value={recherche.texte}
              onChange={(e) => recherche.ecrire(e.target.value)}
            />
          </div>
          <CollapsibleTrigger asChild>
            <Button variant="outline">Dates</Button>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="flex flex-wrap items-end gap-3 border-b border-border px-4 py-3">
          <ChampSaisie
            libelle="Du"
            type="date"
            max={periode.au || aujourdhui()}
            valeur={periode.du}
            onChange={(du) => setPeriode((p) => ({ ...p, du }))}
          />
          <ChampSaisie
            libelle="Au"
            type="date"
            max={aujourdhui()}
            valeur={periode.au}
            onChange={(au) => setPeriode((p) => ({ ...p, au }))}
          />
        </CollapsibleContent>
      </Collapsible>

      {manque && (
        <Bandeau
          className="m-4"
          action={
            <>
              {manque === 'echec' && (
                <Button variant="outline" onClick={personnes.relire}>
                  Réessayer
                </Button>
              )}
              {toutAfficher}
            </>
          }
        >
          La recherche par personne est indisponible : {SANS_PERSONNES[manque]}
        </Bandeau>
      )}
      {propositions.length > 0 ? (
        <div
          role="group"
          aria-label="Précisez la recherche"
          className="flex flex-wrap items-center gap-2 p-4 text-sm"
        >
          Plusieurs réponses. Choisissez :
          {propositions.map((proposition) => (
            <Button
              key={proposition.cle}
              variant="outline"
              onClick={() => recherche.choisir(proposition)}
            >
              {proposition.libelle}
            </Button>
          ))}
        </div>
      ) : requete.isPending ? (
        <div
          role="status"
          aria-label="Chargement du journal"
          className="flex justify-center py-12"
        >
          <Spinner />
        </div>
      ) : requete.isLoadingError ? (
        // Un échec ne doit pas se lire « il ne s'est rien passé ».
        <Bandeau
          ton="anormal"
          className="m-4"
          action={
            <Button variant="outline" onClick={() => requete.refetch()}>
              Réessayer
            </Button>
          }
        >
          Le journal n&apos;a pas pu être chargé. Il n&apos;est pas vide pour
          autant.
        </Bandeau>
      ) : vide && manque ? null : vide ? (
        <EtatVide action={recherche.filtre ? toutAfficher : undefined}>
          {recherche.filtre ? 'Aucune ligne ne correspond.' : jamais}
        </EtatVide>
      ) : (
        <ul aria-label="Lignes du journal" className="divide-y divide-border">
          {children}
        </ul>
      )}
      {propositions.length === 0 && !vide && pied}
    </section>
  );
}
