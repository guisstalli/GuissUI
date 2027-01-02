'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { useNotifications } from '@/components/ui/notifications';
import { Segments } from '@/components/ui/segments/segments';
import { Skeleton } from '@/components/ui/skeleton';

import { useReglages, valeurDe } from '../api/get-reglages';
import {
  modifierReglages,
  useEnregistrerReglages,
} from '../api/update-reglages';

import { Motif } from './motif';

const ARRET = { valeur: 'arret', libelle: 'Arrêt' };
const OBSERVATION = [
  ARRET,
  { valeur: 'observation', libelle: 'Observation' },
  { valeur: 'active', libelle: 'Active' },
];

/** `clinique` : agit sur les mesures ; réservé à qui peut arbitrer. */
const AUTOMATISATIONS = [
  {
    cle: 'alerte_dossiers_mode',
    nom: 'Alerte du soir sur les règles de dossier',
    aide: "Observation : calculé et consigné, personne n'est prévenu",
    quand: 'Chaque soir',
    modes: OBSERVATION,
  },
  {
    cle: 'rappel_examens_incomplets_mode',
    nom: 'Rappel des examens inachevés',
    aide: "À l'auteur de l'examen, sans nom de patient",
    quand: 'Chaque soir, 19 h 30',
    modes: OBSERVATION,
  },
  {
    cle: 'detecteurs_nuit_mode',
    nom: 'Détecteurs de nuit',
    aide: 'Notifier suppose le banc de contrôle au vert',
    quand: 'Chaque nuit',
    modes: OBSERVATION,
    clinique: true,
  },
  {
    cle: 'nettoyage_automatique_mode',
    nom: 'Nettoyage automatique des doublons',
    aide: "Simulation : calcule ce qu'il ferait, n'écrit rien",
    quand: 'Chaque nuit',
    modes: [
      ARRET,
      { valeur: 'simulation', libelle: 'Simulation' },
      { valeur: 'actif', libelle: 'Actif' },
    ],
    clinique: true,
  },
  {
    cle: 'sites_doublons_mode',
    nom: 'Sites écrits deux fois',
    aide: 'Prévient seulement si leur nombre augmente',
    quand: 'Chaque soir',
    modes: OBSERVATION,
  },
  {
    cle: 'rapport_qualite_mode',
    nom: 'Rapport qualité de la période',
    aide: 'Brouillon, jamais envoyé',
    quand: '',
    modes: [ARRET, { valeur: 'actif', libelle: 'Actif' }],
  },
];

interface ReglagesAutomatisationsProps {
  /** Peut changer aussi les deux modes qui touchent aux mesures. */
  cliniqueModifiable: boolean;
}

/** Palier de chaque automatisation de la qualité. Un changement à la fois. */
export function ReglagesAutomatisations({
  cliniqueModifiable,
}: ReglagesAutomatisationsProps) {
  const { addNotification } = useNotifications();
  const reglages = useReglages();
  const [brouillon, setBrouillon] = useState<{
    cle: string;
    valeur: string;
  } | null>(null);
  const [motif, setMotif] = useState('');
  const [manque, setManque] = useState(false);

  const fermer = () => {
    setBrouillon(null);
    setMotif('');
    setManque(false);
  };
  const enregistrement = useEnregistrerReglages({
    enregistrer: ({
      cle,
      valeur,
      pourquoi,
    }: {
      cle: string;
      valeur: string;
      pourquoi: string;
    }) => modifierReglages([{ cle, valeur }], pourquoi),
    onSuccess: () => {
      addNotification({ type: 'success', title: 'Enregistré' });
      fermer();
    },
  });

  if (reglages.isPending) return <Skeleton className="h-72 rounded-xl" />;
  if (!reglages.data) {
    return (
      <Bandeau
        ton="anormal"
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void reglages.refetch()}
          >
            Réessayer
          </Button>
        }
      >
        Les automatisations n&apos;ont pas pu être chargées.
      </Bandeau>
    );
  }

  const jours = valeurDe(reglages.data, 'rapport_qualite_periodicite_jours');
  // Un mode que le serveur ne rend pas ne s'affiche pas.
  const lignes = AUTOMATISATIONS.flatMap((automatisation) => {
    const mode = valeurDe(reglages.data, automatisation.cle);
    return typeof mode === 'string' ? [{ ...automatisation, mode }] : [];
  });
  const actives = lignes.filter(
    ({ mode }) => mode === 'active' || mode === 'actif',
  ).length;

  return (
    <section
      aria-labelledby="automatisations"
      className="rounded-xl border border-border bg-card p-5 shadow-sm"
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h2 id="automatisations" className="text-sm font-semibold">
            Automatisations
          </h2>
          <p className="text-xs text-muted-foreground">
            Chacune monte d&apos;un palier quand elle a fait ses preuves :
            arrêt, observation ou simulation, puis active
          </p>
        </div>
        <p className="shrink-0 text-right text-xs text-muted-foreground">
          Actives{' '}
          <strong className="block text-lg font-bold tabular-nums leading-6 text-foreground">
            {actives} sur {lignes.length}
          </strong>
        </p>
      </div>
      <ul className="divide-y divide-border">
        {lignes.map(({ cle, nom, aide, quand, modes, clinique, mode }) => {
          const ouvert = brouillon?.cle === cle;
          const libelleMode =
            modes.find(({ valeur }) => valeur === mode)?.libelle ?? mode;
          return (
            <li key={cle} className="space-y-3 py-3">
              <div className="grid items-center gap-2 md:grid-cols-[minmax(0,1fr)_10rem_auto]">
                <div>
                  <h3 className="text-[13px] font-semibold">{nom}</h3>
                  <p className="text-xs text-muted-foreground">{aide}</p>
                </div>
                <p className="text-xs text-muted-foreground">
                  {quand ||
                    (typeof jours === 'number' &&
                      (jours > 1 ? `Tous les ${jours} jours` : 'Chaque jour'))}
                </p>
                {!clinique || cliniqueModifiable ? (
                  <Segments
                    libelle={`Mode : ${nom}`}
                    usage="reponse"
                    options={modes}
                    valeur={ouvert ? brouillon.valeur : mode}
                    disabled={enregistrement.isPending}
                    onChange={(valeur) => {
                      enregistrement.reset();
                      if (valeur === mode) fermer();
                      else setBrouillon({ cle, valeur });
                    }}
                  />
                ) : (
                  <Badge variant="neutre">
                    Mode : {libelleMode.toLowerCase()}
                  </Badge>
                )}
              </div>
              {ouvert && (
                <div className="max-w-md space-y-3">
                  <Motif
                    valeur={motif}
                    manque={manque}
                    onChange={(texte) => {
                      setMotif(texte);
                      setManque(false);
                    }}
                  />
                  {enregistrement.isError && (
                    <p role="alert" className="text-[13px] text-danger">
                      {enregistrement.error.message ||
                        "Le changement n'a pas pu être enregistré."}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={enregistrement.isPending}
                      onClick={() => {
                        enregistrement.reset();
                        fermer();
                      }}
                    >
                      Annuler
                    </Button>
                    <Button
                      size="sm"
                      disabled={enregistrement.isPending}
                      onClick={() => {
                        if (!motif.trim()) setManque(true);
                        else
                          enregistrement.mutate({
                            ...brouillon,
                            pourquoi: motif.trim(),
                          });
                      }}
                    >
                      Enregistrer
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
