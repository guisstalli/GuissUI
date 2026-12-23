'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { TitreFocus } from '@/components/public/titre-focus/titre-focus';

import { useCreneaux } from '../../hooks/use-creneaux';
import { useDemandeRdv } from '../../hooks/use-demande-rdv';
import { type IdentiteRdv, IdentiteRdvSchema } from '../../types/schemas';
import {
  ceQuiManque,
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

  if (demande.envoyee) {
    return (
      <div className="c page">
        <DemandeEnvoyee
          demande={demande.envoyee}
          onChangerHeure={() => {
            changer({ heure: '' });
            demande.changerHeure();
          }}
        />
      </div>
    );
  }

  return (
    <div className="c" style={{ paddingTop: 'clamp(28px, 3.4vw, 48px)' }}>
      <div className="mb-11 grid gap-3.5">
        {demande.enRemplacement ? (
          <TitreFocus className="se d">Prendre rendez-vous</TitreFocus>
        ) : (
          <h1 className="se d">Prendre rendez-vous</h1>
        )}
        <p className="le">
          Au centre, à l’UFR Santé de Thiès. Pas besoin de compte.
        </p>
        {demande.enRemplacement ? (
          <p role="status">
            <strong>
              Choisissez une autre heure. Votre première demande sera annulée
              quand la nouvelle sera envoyée.
            </strong>
          </p>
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
            if (ceQuiManque(choix, form.getValues()) || demande.enCours) return;
            void form.handleSubmit(envoyer)();
          }}
        >
          <ChoixMotif choix={choix} onChange={changer} />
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
          {choix.heure || form.formState.isDirty ? (
            <ChampsPatient form={form} />
          ) : null}
        </form>
        <RecapitulatifRdv
          choix={choix}
          manque={ceQuiManque(choix, form.watch())}
          erreur={demande.erreur}
          enCours={demande.enCours}
          idFormulaire={ID_FORMULAIRE}
        />
      </div>
    </div>
  );
}
