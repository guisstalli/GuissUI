'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { GardeNavigationDialog } from '@/components/ui/garde-navigation/garde-navigation-dialog';
import { useGardeNavigation } from '@/hooks/use-garde-navigation';

import { useRegles } from '../../api/get-regles';
import { useUpdateRegles } from '../../api/update-regles';
import type {
  ModificationRegle,
  ReglesNotifications,
  Secours,
} from '../../types/regles';
import {
  BROUILLON_VIDE,
  appliquerModification,
  construireEnvoi,
  reglesIncompletes,
  type BrouillonRegles,
} from '../../utils/brouillon-regles';
import { EtatChargement } from '../etat-chargement';
import { EtatErreur } from '../etat-erreur';

import { RegleLigne } from './regle-ligne';
import { SecoursCarte } from './secours-carte';

const NON_ENREGISTRE =
  'Des réglages de notification ne sont pas enregistrés. Ils seront perdus.';

function Formulaire({ serveur }: { serveur: ReglesNotifications }) {
  const [brouillon, setBrouillon] = useState<BrouillonRegles>(BROUILLON_VIDE);
  const {
    mutate: enregistrer,
    isPending,
    error,
    isSuccess,
  } = useUpdateRegles({ onSuccess: () => setBrouillon(BROUILLON_VIDE) });

  const envoi = construireEnvoi(serveur, brouillon);
  const incomplet = reglesIncompletes(serveur, brouillon);
  useGardeNavigation(() => envoi !== null, NON_ENREGISTRE);

  const modifierRegle = (type: string, modification: ModificationRegle) =>
    setBrouillon((actuel) => ({
      ...actuel,
      regles: {
        ...actuel.regles,
        [type]: { ...actuel.regles[type], ...modification },
      },
    }));
  const modifierSecours = (modification: Partial<Secours>) =>
    setBrouillon((actuel) => ({
      ...actuel,
      secours: { ...actuel.secours, ...modification },
    }));

  const etat = envoi
    ? 'Modifications non enregistrées'
    : isSuccess
      ? 'Réglages enregistrés'
      : '';

  return (
    <form
      className="space-y-1"
      onSubmit={(evenement) => {
        evenement.preventDefault();
        if (envoi && !incomplet) enregistrer(envoi);
      }}
    >
      <div className="sticky -top-4 z-10 -mx-4 -mt-4 flex flex-wrap items-center justify-between gap-3 bg-background p-4 sm:-top-6 sm:-mx-6 sm:-mt-6 sm:px-6">
        <div>
          <h2 className="text-xl font-semibold">Notifications</h2>
          <p className="text-[13px] text-muted-foreground">
            Qui est prévenu, comment et quand.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p
            role="status"
            className="text-[13px] text-muted-foreground empty:-mr-3"
          >
            {etat}
          </p>
          <Button
            type="submit"
            className="h-10"
            disabled={!envoi || incomplet || isPending}
          >
            {isPending ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </div>
      </div>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger bg-danger-subtle px-4 py-3 text-sm text-red-900 dark:text-red-200"
        >
          <p className="font-medium">
            Les réglages ne sont pas enregistrés. Vos changements restent à
            l’écran.
          </p>
          <p>{error.message}</p>
        </div>
      )}
      {/* Pendant l'envoi, un clic de plus serait effacé par la réponse. */}
      <fieldset
        disabled={isPending}
        aria-label="Règles de notification"
        className="min-w-0 space-y-5"
      >
        {serveur.groupes.map((groupe) => (
          <section
            key={groupe.cle}
            aria-labelledby={`groupe-${groupe.cle}`}
            className="rounded-xl border bg-card px-6 pb-2 pt-5"
          >
            <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h3
                id={`groupe-${groupe.cle}`}
                className="text-base font-semibold"
              >
                {groupe.titre}
              </h3>
              <p className="text-[13px] text-muted-foreground">
                {groupe.description}
              </p>
            </div>
            <ul>
              {groupe.regles.map((regle) => (
                <RegleLigne
                  key={regle.type}
                  origine={regle}
                  regle={appliquerModification(regle, brouillon)}
                  onChange={(modification) =>
                    modifierRegle(regle.type, modification)
                  }
                />
              ))}
            </ul>
          </section>
        ))}
        <SecoursCarte
          secours={{ ...serveur.secours, ...brouillon.secours }}
          onChange={modifierSecours}
        />
      </fieldset>
      <GardeNavigationDialog />
    </form>
  );
}

export function ReglagesNotifications() {
  const { data, isPending, isFetching, refetch } = useRegles();

  if (isPending) {
    return <EtatChargement libelle="Chargement des réglages" lignes={6} />;
  }
  if (!data) {
    return (
      <EtatErreur
        message="Les réglages n’ont pas pu être chargés."
        onReessayer={() => void refetch()}
        enCours={isFetching}
      />
    );
  }
  return <Formulaire serveur={data} />;
}
