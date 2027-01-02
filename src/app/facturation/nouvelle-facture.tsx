'use client';

import { useSiteDuJour } from '@/app/ma-journee/site-du-jour';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useRdv } from '@/features/appointments/api/get-rdv';
import { useRdvDuJour } from '@/features/appointments/api/get-rdv-du-jour';
import type { RendezVous } from '@/features/appointments/types/schemas';
import { nomPatient } from '@/features/appointments/utils/statuts';
import type { ResultatEnregistrement } from '@/features/billing/api/enregistrer-facture';
import { useFacturesDesRdv } from '@/features/billing/api/get-facture-du-rdv';
import { usePrestations } from '@/features/billing/api/get-prestations';
import { FormulaireFacture } from '@/features/billing/components/formulaire-facture';
import { useActiveSites } from '@/features/sites/api/get-active-sites';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';
import { aujourdhui } from '@/utils/dates-fr';
import { ecrireTelephone } from '@/utils/fiche-patient';

interface NouvelleFactureProps {
  /** Rendez-vous à facturer, venu de l'agenda ou d'un brouillon vide. */
  rdvId: number | null;
  onFermer: () => void;
  onTermine: (resultat: ResultatEnregistrement, message: string) => void;
}

const libelleRdv = (rdv: RendezVous) =>
  [
    nomPatient(rdv),
    `rendez-vous ${
      rdv.date === aujourdhui()
        ? 'de'
        : `du ${new Date(rdv.date).toLocaleDateString('fr-FR')} à`
    } ${rdv.heure_debut.slice(0, 5)}`,
    ecrireTelephone(rdv.patient_phone),
  ]
    .filter(Boolean)
    .join(' · ');

export function NouvelleFacture({
  rdvId,
  onFermer,
  onTermine,
}: NouvelleFactureProps) {
  const { user } = useUser();
  const voitAgenda = hasPermission(user, 'appointments:view');

  const prestations = usePrestations({ actives: true });
  const sites = useActiveSites();
  const [siteGarde] = useSiteDuJour();
  const journee = useRdvDuJour({ enabled: voitAgenda });
  const demande = useRdv(voitAgenda ? rdvId : null);

  const candidats = [
    ...(demande.data ? [demande.data] : []),
    ...(journee.data ?? []).filter(
      ({ id, statut }) => statut === 'present' && id !== rdvId,
    ),
  ];
  const factures = useFacturesDesRdv(candidats.map(({ id }) => id));
  const rdvs = candidats.flatMap((rdv, i) => {
    const facture = factures[i].data;
    // Sans réponse, le proposer ferait peut-être une seconde facture.
    return facture === undefined || (facture && facture.statut !== 'brouillon')
      ? []
      : [{ id: rdv.id, libelle: libelleRdv(rdv), brouillon: facture }];
  });
  const dejaFacture =
    demande.data && factures[0].data && factures[0].data.statut !== 'brouillon'
      ? factures[0].data
      : undefined;
  const illisibles = factures.filter(({ isError }) => isError).length;

  const enCharge =
    prestations.isPending ||
    sites.isPending ||
    (voitAgenda &&
      (journee.isPending ||
        (rdvId !== null && demande.isPending) ||
        factures.some(({ isPending }) => isPending)));

  const siteDuJour =
    sites.data?.find(({ id }) => id === siteGarde) ??
    // Un seul site : rien à choisir.
    (sites.data?.length === 1 ? sites.data[0] : undefined);

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-screen-sm"
        // Un clic à côté ne doit pas effacer la saisie.
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Nouvelle facture</DialogTitle>
          <DialogDescription className="sr-only">
            Choisir le patient et les prestations, puis encaisser ou garder en
            brouillon.
          </DialogDescription>
        </DialogHeader>

        {enCharge ? (
          <div role="status" className="space-y-3">
            <span className="sr-only">Chargement</span>
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-10" />
            ))}
          </div>
        ) : prestations.isError || sites.isError ? (
          <Bandeau ton="anormal">
            Les prestations ou les sites n&apos;ont pas pu être chargés. Fermez
            et réessayez.
          </Bandeau>
        ) : (
          <>
            {dejaFacture && (
              <Bandeau ton="info">
                {nomPatient(demande.data as RendezVous)} a déjà une facture pour
                ce rendez-vous : {dejaFacture.numero}.
              </Bandeau>
            )}
            {(journee.isError || demande.isError || illisibles > 0) && (
              <Bandeau>
                Des rendez-vous n&apos;ont pas pu être chargés : la liste est
                incomplète.
              </Bandeau>
            )}
            <FormulaireFacture
              prestations={prestations.data}
              rdvs={voitAgenda ? rdvs : undefined}
              rdvInitial={
                rdvs.some(({ id }) => id === rdvId)
                  ? (rdvId as number)
                  : undefined
              }
              sites={sites.data.flatMap(({ id, libelle }) =>
                id === undefined ? [] : [{ id, libelle }],
              )}
              siteId={siteDuJour?.id}
              onTermine={onTermine}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
