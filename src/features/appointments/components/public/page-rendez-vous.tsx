'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { TitreFocus } from '@/components/public/titre-focus/titre-focus';
import { heureCourte } from '@/components/ui/affiche/affiche';
import { dateLongue } from '@/utils/dates-fr';

import { useCreneaux } from '../../hooks/use-creneaux';
import { useDemandeRdv } from '../../hooks/use-demande-rdv';
import { type IdentiteRdv, IdentiteRdvSchema } from '../../types/schemas';
import {
  ceQuiManque,
  ceQuiManqueAuCreneau,
  CHOIX_VIDE,
  type ChoixRdv,
  motifAffiche,
  motifEnvoye,
} from '../../utils/demande-rdv';

import { ChampsPatient } from './champs-patient';
import { ChoixHeure } from './choix-heure';
import { ChoixJour } from './choix-jour';
import { ChoixMotif } from './choix-motif';
import { DemandeEnvoyee } from './demande-envoyee';
import { RecapitulatifRdv } from './recapitulatif-rdv';

const ID_FORMULAIRE = 'demande-rendez-vous';

/** Prendre rendez-vous, sur une seule page : pourquoi, quand, qui. */
export function PageRendezVous() {
  const [saisi, setSaisi] = useState<ChoixRdv>(CHOIX_VIDE);
  const form = useForm<IdentiteRdv>({
    resolver: zodResolver(IdentiteRdvSchema),
    mode: 'onTouched',
    defaultValues: {
      prenom: '',
      nom: '',
      telephone: '',
      email: '',
      rappel: false,
    },
  });
  const creneaux = useCreneaux(saisi.date);
  const demande = useDemandeRdv();
  const [recommence, setRecommence] = useState(false);
  const { envoyee, enChangement } = demande;

  // Une heure prise entre-temps par quelqu'un d'autre n'est plus un choix.
  const { heuresLibres } = creneaux;
  const heurePerdue =
    saisi.heure !== '' && heuresLibres?.includes(saisi.heure) === false;
  const choix = heurePerdue ? { ...saisi, heure: '' } : saisi;

  const changer = (partie: Partial<ChoixRdv>) =>
    setSaisi((avant) => ({ ...avant, ...partie }));

  const envoyer = (identite: IdentiteRdv) =>
    demande.envoyer(
      {
        date: choix.date,
        heure_debut: choix.heure,
        patient_prenom: identite.prenom,
        patient_nom: identite.nom,
        patient_phone: identite.telephone,
        patient_email: identite.email,
        motif: motifEnvoye(choix),
        want_reminder: identite.rappel,
      },
      motifAffiche(choix),
    );

  if (envoyee && !enChangement) {
    const { date } = envoyee.confirmation;
    return (
      <div className="c page">
        <DemandeEnvoyee
          demande={envoyee}
          onChangerHeure={() => {
            changer({ date, heure: '' });
            creneaux.allerA(date);
            demande.ouvrirChangement();
          }}
          onAutreDemande={() => {
            setSaisi(CHOIX_VIDE);
            form.reset();
            setRecommence(true);
            demande.autreDemande();
          }}
        />
      </div>
    );
  }

  const manque = enChangement
    ? ceQuiManqueAuCreneau(choix)
    : ceQuiManque(choix, form.watch());
  const soumettre = () => {
    if (manque || demande.enCours) return;
    if (enChangement) demande.changer(choix.date, choix.heure);
    else void form.handleSubmit(envoyer)();
  };

  return (
    <div className="c" style={{ paddingTop: 'clamp(28px, 3.4vw, 48px)' }}>
      <div className="mb-11 grid gap-3.5">
        {enChangement || recommence ? (
          <TitreFocus key={String(enChangement)} className="se d">
            {enChangement ? 'Changer l’heure' : 'Prendre rendez-vous'}
          </TitreFocus>
        ) : (
          <h1 className="se d">Prendre rendez-vous</h1>
        )}
        <p className="le">
          Au centre, à l’UFR Santé de Thiès. Pas besoin de compte.
        </p>
        {enChangement && envoyee ? (
          <div className="grid justify-items-start gap-4">
            <p role="status">
              <strong>
                Vous gardez le {dateLongue(envoyee.confirmation.date)} à{' '}
                {heureCourte(envoyee.confirmation.heure_debut)} tant que vous
                n’avez pas pris une autre heure.
              </strong>
            </p>
            <button
              type="button"
              className="bt s"
              disabled={demande.enCours}
              onClick={demande.garderHeure}
            >
              Garder ma première heure
            </button>
          </div>
        ) : null}
      </div>
      <div className="colonnes">
        <form
          id={ID_FORMULAIRE}
          noValidate
          aria-label="Demande de rendez-vous"
          className="grid min-w-0 gap-[52px]"
          style={{ flex: '1 1 560px' }}
          onSubmit={(evenement) => {
            evenement.preventDefault();
            soumettre();
          }}
        >
          {enChangement ? null : (
            <ChoixMotif choix={choix} onChange={changer} />
          )}
          <ChoixJour
            creneaux={creneaux}
            date={choix.date}
            proposerPremiere={!choix.heure}
            onJour={(date) => changer({ date, heure: '' })}
            onPremiere={(date, heure) => {
              changer({ date, heure });
              creneaux.allerA(date);
            }}
          />
          {choix.date ? (
            <ChoixHeure
              heures={heuresLibres}
              heure={choix.heure}
              enErreur={creneaux.heures.isError}
              onHeure={(heure) => changer({ heure })}
              onReessayer={() => void creneaux.heures.refetch()}
            />
          ) : null}
          {!enChangement && (choix.heure || form.formState.isDirty) ? (
            <ChampsPatient form={form} />
          ) : null}
        </form>
        <RecapitulatifRdv
          choix={choix}
          motif={
            enChangement ? (envoyee?.saisie?.motif ?? '') : motifAffiche(choix)
          }
          action={
            enChangement ? 'Prendre cette heure' : 'Demander ce rendez-vous'
          }
          manque={manque}
          erreur={demande.erreur}
          enCours={demande.enCours}
          idFormulaire={ID_FORMULAIRE}
        />
      </div>
    </div>
  );
}
