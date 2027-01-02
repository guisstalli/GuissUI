'use client';

import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { paths } from '@/config/paths';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

import { useComptes } from '../../api/get-comptes';
import { useSecurite } from '../../api/get-security-audit';
import { useRechercheJournal } from '../../hooks/use-recherche-journal';
import type { Compte, SecurityAuditEvent } from '../../types/schemas';
import {
  detailsDeSecurite,
  emailDeLAuteur,
  phraseDeSecurite,
  regrouperEchecs,
  SUJETS_SECURITE,
} from '../../utils/phrases-securite';

import { CarteJournal } from './carte-journal';
import { auteurDe, Detail, LigneJournal, momentExact } from './ligne-journal';

const SANS_COMPTE: Compte[] = [];

function LigneSecurite({
  evenements,
  comptes,
}: {
  /** Un événement, ou plusieurs échecs identiques à la suite. */
  evenements: SecurityAuditEvent[];
  comptes: Compte[];
}) {
  const [evenement] = evenements;
  const { event, user_id, user_email, created_at } = evenement;
  const touche = auteurDe(
    comptes.find(({ id }) => id === user_id),
    user_email,
    event === 'LOGIN_FAILED' ? 'Inconnu' : 'Le système',
  );
  const emailAuteur = emailDeLAuteur(evenement);
  const parUnAutre = emailAuteur !== undefined && emailAuteur !== user_email;
  const auteur = parUnAutre
    ? auteurDe(
        comptes.find(({ email }) => email === emailAuteur),
        emailAuteur,
        '',
      )
    : touche;
  const cible = user_id === null ? 'un compte supprimé' : touche.nom;

  return (
    <LigneJournal
      date={created_at}
      auteur={auteur}
      details={evenements.map((un) => (
        <dl key={un.id} className="[&+dl]:mt-2 [&+dl]:border-t [&+dl]:pt-2">
          <Detail libelle="Date">{momentExact(un.created_at)}</Detail>
          <Detail libelle="Adresse IP">{un.ip_address || 'Aucune'}</Detail>
          {detailsDeSecurite(un.metadata).map(({ libelle, valeur }) => (
            <Detail key={libelle} libelle={libelle}>
              {valeur}
            </Detail>
          ))}
        </dl>
      ))}
    >
      {phraseDeSecurite(evenement, parUnAutre ? cible : undefined)}
      {evenements.length > 1 && `, ${evenements.length} fois`}
    </LigneJournal>
  );
}

export function JournalSecurite() {
  const { user } = useUser();
  const litLesLectures = useHasCapability(CAPABILITY.LOGS_READS_VIEW);
  const comptes =
    useComptes({ actif: hasPermission(user, 'users:view') }).data?.results ??
    SANS_COMPTE;
  const recherche = useRechercheJournal<string>(comptes, SUJETS_SECURITE);
  const { compte, sujet, date_from, date_to } = recherche.filtres;
  const requete = useSecurite({
    user_id: compte,
    event: sujet,
    date_from,
    date_to,
  });
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = requete;

  // Un événement arrivé entre deux tranches décale la suivante : même ligne
  // deux fois.
  const evenements = [
    ...new Map(
      requete.data?.pages
        .flatMap((tranche) => tranche.evenements)
        .map((evenement) => [evenement.id, evenement]),
    ).values(),
  ];
  const groupes = recherche.texteLibre ? [] : regrouperEchecs(evenements);

  return (
    <CarteJournal
      titre="Journal de sécurité"
      sousTitre="Connexions, refus et comptes"
      lien={
        litLesLectures && (
          <Link
            href={paths.administration.readLog.getHref()}
            className="cible inline-flex items-center text-sm text-primary underline underline-offset-2"
          >
            Dossiers lus : journal des lectures
          </Link>
        )
      }
      indice="Nom, action ou date"
      recherche={recherche}
      requete={requete}
      vide={
        requete.isSuccess &&
        groupes.length === 0 &&
        (recherche.texteLibre !== '' || !hasNextPage)
      }
      jamais="Aucun événement enregistré."
      pied={
        hasNextPage &&
        !recherche.texteLibre && (
          <div className="flex justify-center border-t border-border p-3">
            <Button
              variant="outline"
              disabled={isFetchingNextPage}
              onClick={() => fetchNextPage()}
            >
              Voir la suite
            </Button>
          </div>
        )
      }
    >
      {groupes.map((groupe) => (
        <LigneSecurite
          key={groupe[0].id}
          evenements={groupe}
          comptes={comptes}
        />
      ))}
    </CarteJournal>
  );
}
