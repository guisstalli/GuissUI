'use client';

import { ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can/can';
import { Segments } from '@/components/ui/segments/segments';
import { paths } from '@/config/paths';
import { AutresJoursAConfirmer } from '@/features/appointments/components/autres-jours-a-confirmer';
import { JourneeRdv } from '@/features/appointments/components/journee-rdv';
import { SemaineRdv } from '@/features/appointments/components/semaine-rdv';
import {
  estEtatJournee,
  type EtatJournee,
} from '@/features/appointments/utils/journee';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';
import { CAPABILITY } from '@/lib/capabilities';
import {
  aujourdhui,
  dateLongue,
  enMajuscule,
  lundiDeLaSemaine,
  plusJours,
} from '@/utils/dates-fr';

import { FactureDuRdv } from './facture-du-rdv';

const estJour = (valeur: string | null): valeur is string =>
  valeur !== null &&
  /^\d{4}-\d{2}-\d{2}$/.test(valeur) &&
  !Number.isNaN(Date.parse(valeur));

const adresse = paths.rdv.staff.agenda.getHref;

export default function RendezVousPage() {
  return (
    <PageGardee
      titre="Rendez-vous"
      permission="appointments:view"
      droit="appointments.read"
    >
      <RendezVous />
    </PageGardee>
  );
}

function RendezVous() {
  const router = useRouter();
  const parametres = useSearchParams();
  const { user } = useUser();
  // Garde de rôle du serveur (`appointments.gestion`) : sans capacité propre.
  const agit = hasPermission(user, 'appointments:edit');

  const ceJour = aujourdhui();
  const demande = parametres.get('jour');
  const jour = estJour(demande) ? demande : ceJour;
  const semaine = parametres.get('vue') === 'semaine';
  const etatDemande = parametres.get('etat');
  const etat: EtatJournee = estEtatJournee(etatDemande) ? etatDemande : 'tous';

  const aller = (href: string) => router.replace(href, { scroll: false });
  /** Le jour n'est écrit dans l'adresse que s'il n'est pas aujourd'hui. */
  const jourDansAdresse = (j: string) => (j === ceJour ? undefined : j);
  const allerAu = (j: string) =>
    aller(
      adresse({
        vue: semaine ? 'semaine' : undefined,
        jour: jourDansAdresse(j),
        etat: semaine || etat === 'tous' ? undefined : etat,
      }),
    );

  const navigation = (
    <Navigation
      precedent={semaine ? 'Semaine précédente' : 'Jour précédent'}
      suivant={semaine ? 'Semaine suivante' : 'Jour suivant'}
      onPrecedent={() => allerAu(plusJours(jour, semaine ? -7 : -1))}
      onSuivant={() => allerAu(plusJours(jour, semaine ? 7 : 1))}
      onCetteSemaine={
        semaine && lundiDeLaSemaine(jour) !== lundiDeLaSemaine(ceJour)
          ? () => allerAu(ceJour)
          : undefined
      }
    />
  );

  return (
    <Shell title="Rendez-vous">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="mr-auto text-sm text-muted-foreground">
            {enMajuscule(dateLongue(ceJour, { annee: true }))}
          </p>
          <Segments
            libelle="Vues"
            valeur={semaine ? 'semaine' : jour === ceJour ? 'jour' : null}
            onChange={(vue) =>
              aller(
                vue === 'semaine'
                  ? adresse({ vue, jour: jourDansAdresse(jour) })
                  : adresse(),
              )
            }
            options={[
              { valeur: 'jour', libelle: "Aujourd'hui" },
              { valeur: 'semaine', libelle: 'Semaine' },
            ]}
          />
          <Can capability={CAPABILITY.CONFIG_VIEW} permission="settings:view">
            <Button variant="ghost" asChild>
              <Link href={paths.rdv.staff.config.getHref()}>
                <Settings aria-hidden="true" />
                Réglages de l&apos;agenda
              </Link>
            </Button>
          </Can>
        </div>

        {semaine ? (
          <SemaineRdv
            lundi={lundiDeLaSemaine(jour)}
            lienDuJour={(j) => adresse({ jour: jourDansAdresse(j) })}
            navigation={navigation}
          />
        ) : (
          <>
            <JourneeRdv
              jour={jour}
              etat={etat}
              onEtat={(suivant) =>
                aller(
                  adresse({
                    jour: jourDansAdresse(jour),
                    etat: suivant === 'tous' ? undefined : suivant,
                  }),
                )
              }
              agit={agit}
              navigation={navigation}
              rendreFacture={(rdv) => <FactureDuRdv rdv={rdv} />}
            />
            {agit && (
              <AutresJoursAConfirmer
                jour={jour}
                lienDuJour={(j) =>
                  adresse({ jour: jourDansAdresse(j), etat: 'attente' })
                }
              />
            )}
          </>
        )}
      </div>
    </Shell>
  );
}

/** Autres jours et autres semaines : la liste n'est pas bornée à aujourd'hui. */
function Navigation({
  precedent,
  suivant,
  onPrecedent,
  onSuivant,
  onCetteSemaine,
}: {
  precedent: string;
  suivant: string;
  onPrecedent: () => void;
  onSuivant: () => void;
  onCetteSemaine?: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {onCetteSemaine && (
        <Button variant="outline" onClick={onCetteSemaine}>
          Cette semaine
        </Button>
      )}
      <Button
        variant="outline"
        size="icon"
        aria-label={precedent}
        onClick={onPrecedent}
      >
        <ChevronLeft aria-hidden="true" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label={suivant}
        onClick={onSuivant}
      >
        <ChevronRight aria-hidden="true" />
      </Button>
    </div>
  );
}
