'use client';

import { CircleAlert, CircleCheck, CircleHelp } from 'lucide-react';

import type { EtatRequete } from '@/app/tableau-de-bord/chiffre-charge';
import {
  useApiRepond,
  useBaseRepond,
} from '@/features/administration/api/get-etat-service';
import { useReglages } from '@/features/reglages/api/get-reglages';

import { Carte } from './carte';

type Ligne = {
  libelle: string;
  requete: EtatRequete;
  /** `undefined` : ni bon ni mauvais, seulement un compte. */
  bon: boolean | undefined;
  valeur: string;
};

const reponse = (repond: boolean | undefined) =>
  repond ? 'Répond' : 'Ne répond pas';

/** Ce que l'API sait dire d'elle-même, et rien d'autre. */
export function EtatService() {
  const api = useApiRepond();
  const base = useBaseRepond();
  const reglages = useReglages();
  const secrets = reglages.data?.secrets ?? [];
  const poses = secrets.filter(({ configure }) => configure).length;

  const lignes: Ligne[] = [
    {
      libelle: 'API',
      requete: api,
      bon: api.data === true,
      valeur: reponse(api.data),
    },
    {
      libelle: 'Base de données et Redis',
      requete: base,
      bon: base.data === true,
      valeur: reponse(base.data),
    },
    {
      libelle: 'Clés et mots de passe du serveur',
      requete: reglages,
      // Certains sont facultatifs : en manquer un n'est pas une panne.
      bon: poses === secrets.length ? true : undefined,
      valeur: `${poses} sur ${secrets.length} configurés`,
    },
  ];

  return (
    <Carte
      titre="État du service"
      sousTitre="Vérifié à l'ouverture de cette page"
      requetes={[api, base, reglages]}
    >
      <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
        {lignes.map(({ libelle, requete, bon, valeur }) => {
          const connu =
            !requete.isPending && !requete.isError && bon !== undefined;
          const Icone = !connu ? CircleHelp : bon ? CircleCheck : CircleAlert;
          return (
            <li key={libelle} className="flex items-center gap-2.5 text-sm">
              <Icone
                aria-hidden="true"
                className={
                  !connu
                    ? 'size-5 shrink-0 text-muted-foreground'
                    : bon
                      ? 'size-5 shrink-0 text-success'
                      : 'size-5 shrink-0 text-danger'
                }
              />
              <span>
                <span className="block text-xs text-muted-foreground">
                  {libelle}
                </span>{' '}
                <span className="font-medium">
                  {requete.isPending
                    ? 'Vérification…'
                    : requete.isError
                      ? 'Indisponible'
                      : valeur}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </Carte>
  );
}
