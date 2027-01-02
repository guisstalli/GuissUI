'use client';

import { CalendarDays } from 'lucide-react';
import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Skeleton } from '@/components/ui/skeleton';
import {
  TableBody,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';
import { aujourdhui, dateLongue, enMajuscule } from '@/utils/dates-fr';

import { useRdvDuJour } from '../api/get-rdv-du-jour';
import type { RendezVous } from '../types/schemas';
import {
  compterJournee,
  estOuvert,
  ETATS_JOURNEE,
  type EtatJournee,
} from '../utils/journee';

import { LigneRdv } from './ligne-rdv';
import { TuilesJournee } from './tuiles-journee';

const TITRES: Record<Exclude<EtatJournee, 'tous'>, string> = {
  attente: 'À confirmer',
  confirme: 'Confirmés',
  present: 'Présents',
  autre: 'Absents ou annulés',
};

interface JourneeRdvProps {
  jour: string;
  etat: EtatJournee;
  onEtat: (etat: EtatJournee) => void;
  /** Confirmer, pointer, annuler. Sans ce droit : lecture seule. */
  agit: boolean;
  /** Flèches vers les autres jours. */
  navigation: ReactNode;
  /** Facture d'un rendez-vous honoré : la page compose les deux modules. */
  rendreFacture: (rdv: RendezVous) => ReactNode;
}

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

function resume(rendezVous: readonly RendezVous[]): string {
  const compte = compterJournee(rendezVous);
  return [
    `${compte.total} rendez-vous`,
    compte.passes > 0 &&
      `${pluriel(compte.presents, 'présent')} sur ${compte.passes} rendez-vous ${
        compte.passes > 1 ? 'passés' : 'passé'
      }`,
    `${compte.attente} à confirmer`,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Les rendez-vous d'un jour : chiffres qui filtrent, puis la liste. */
export function JourneeRdv({
  jour,
  etat,
  onEtat,
  agit,
  navigation,
  rendreFacture,
}: JourneeRdvProps) {
  const { data, isPending, isError, refetch } = useRdvDuJour({ jour });
  const estAujourdhui = jour === aujourdhui();
  const quand = estAujourdhui ? "aujourd'hui" : 'ce jour-là';
  const tous = data ?? [];
  const affiches = tous.filter(({ statut }) =>
    (ETATS_JOURNEE[etat] as readonly RendezVous['statut'][]).includes(statut),
  );
  const maintenant = new Date().toTimeString().slice(0, 8);
  const prochain = estAujourdhui
    ? tous.find((r) => estOuvert(r) && r.heure_debut >= maintenant)?.id
    : undefined;
  const titre =
    etat === 'tous'
      ? estAujourdhui
        ? "Aujourd'hui"
        : enMajuscule(dateLongue(jour))
      : TITRES[etat];

  return (
    <>
      <TuilesJournee rendezVous={data} etat={etat} onEtat={onEtat} />

      <section
        aria-labelledby="titre-journee"
        className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 id="titre-journee" className="text-[15px] font-semibold">
              {titre}
            </h2>
            <p
              role="status"
              className="text-xs tabular-nums text-muted-foreground"
            >
              {data && resume(data)}
            </p>
          </div>
          {!agit && <Badge variant="neutre">Consultation</Badge>}
          {navigation}
        </div>

        {isPending ? (
          <div role="status" className="space-y-2 p-4">
            <span className="sr-only">Chargement des rendez-vous</span>
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-12" />
            ))}
          </div>
        ) : isError ? (
          <Bandeau
            ton="anormal"
            className="m-4"
            action={
              <Button variant="outline" onClick={() => void refetch()}>
                Réessayer
              </Button>
            }
          >
            Les rendez-vous n&apos;ont pas pu être chargés. Ce n&apos;est pas
            une journée vide.
          </Bandeau>
        ) : affiches.length === 0 ? (
          <EtatVide
            icone={CalendarDays}
            action={
              tous.length > 0 && (
                <Button variant="outline" onClick={() => onEtat('tous')}>
                  Voir tous les rendez-vous
                </Button>
              )
            }
          >
            {tous.length > 0
              ? `Aucun rendez-vous dans cet état ${quand}.`
              : `Aucun rendez-vous ${quand}.`}
          </EtatVide>
        ) : (
          <Table>
            <caption className="sr-only">
              Rendez-vous — {enMajuscule(dateLongue(jour, { annee: true }))}
            </caption>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-3 sm:pl-4">Heure</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead className="hidden md:table-cell">
                  Téléphone
                </TableHead>
                <TableHead className="hidden md:table-cell">État</TableHead>
                {agit && (
                  <TableHead className="pr-3 text-right sm:pr-4">
                    Actions
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {affiches.map((rdv) => (
                <LigneRdv
                  key={rdv.id}
                  rdv={rdv}
                  agit={agit}
                  prochain={rdv.id === prochain}
                  facture={
                    rdv.statut === 'present' ? rendreFacture(rdv) : undefined
                  }
                />
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </>
  );
}
