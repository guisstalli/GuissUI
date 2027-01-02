'use client';

import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { classeChamp, Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';

import { modifierProfil, profilDe } from '../api/update-profil-modele';
import { useEnregistrerReglages } from '../api/update-reglages';
import type { ProfilModele, Reglages, Usage } from '../types';

import { Motif } from './motif';

const NOMS: Record<Usage, string> = {
  chat: "L'assistant",
  rapport: 'Les rapports',
  planifie: 'Les tâches planifiées',
};
const FOURNISSEURS = [
  ['', "Celui de l'environnement"],
  ['anthropic', 'Anthropic'],
  ['gemini', 'Gemini'],
] as const;
const EFFORTS = [
  ['', 'Par défaut du modèle'],
  ['low', 'Économe'],
  ['medium', 'Moyen'],
  ['high', 'Élevé'],
] as const;

const resumer = ({ fournisseur, modele }: ProfilModele) => {
  if (!fournisseur && !modele) return "Réglé par l'environnement du serveur";
  const nom = FOURNISSEURS.find(([cle]) => cle === fournisseur)?.[1];
  return [nom ?? fournisseur, modele].filter(Boolean).join(' · ');
};

/** Fournisseur, modèle et effort d'un usage de l'assistant. */
export function CarteProfilModele({
  usage,
  reglages,
  modifiable,
}: {
  usage: Usage;
  reglages: Reglages;
  modifiable: boolean;
}) {
  const id = useId();
  const { addNotification } = useNotifications();
  const actuel = profilDe(reglages, usage);
  const [brouillon, setBrouillon] = useState<ProfilModele | null>(null);
  const [motif, setMotif] = useState('');
  const [manque, setManque] = useState(false);
  const valeurs = brouillon ?? actuel;
  const parEnvironnement = valeurs.fournisseur === '';

  const fermer = () => {
    setBrouillon(null);
    setMotif('');
    setManque(false);
  };
  const enregistrement = useEnregistrerReglages({
    enregistrer: modifierProfil,
    onSuccess: () => {
      addNotification({ type: 'success', title: 'Enregistré' });
      fermer();
    },
  });

  const changer = (partie: Partial<ProfilModele>) => {
    const suivant = { ...valeurs, ...partie };
    setBrouillon(
      suivant.fournisseur
        ? suivant
        : { fournisseur: '', modele: '', niveau: '' },
    );
  };

  return (
    <section
      aria-labelledby={`${id}-nom`}
      className="rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="border-b border-border px-5 py-4">
        <h3 id={`${id}-nom`} className="text-base font-semibold">
          {NOMS[usage]}
        </h3>
        <p className="break-words text-[13px] text-muted-foreground">
          {resumer(actuel)}
        </p>
      </div>
      <fieldset
        disabled={!modifiable || enregistrement.isPending}
        className="flex flex-col gap-3.5 px-5 py-4"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-f`} className="text-sm font-medium">
            Fournisseur
          </label>
          <select
            id={`${id}-f`}
            className={classeChamp}
            value={valeurs.fournisseur}
            onChange={({ target }) =>
              // Un modèle n'existe que chez son fournisseur.
              changer({ fournisseur: target.value, modele: '', niveau: '' })
            }
          >
            {FOURNISSEURS.map(([cle, libelle]) => (
              <option key={cle} value={cle}>
                {libelle}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-m`} className="text-sm font-medium">
            Modèle
          </label>
          <Input
            id={`${id}-m`}
            maxLength={100}
            placeholder="Celui du fournisseur, par défaut"
            disabled={parEnvironnement}
            value={valeurs.modele}
            onChange={({ target }) => changer({ modele: target.value })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-e`} className="text-sm font-medium">
            Effort de réflexion
          </label>
          <select
            id={`${id}-e`}
            className={classeChamp}
            disabled={parEnvironnement}
            value={valeurs.niveau}
            onChange={({ target }) => changer({ niveau: target.value })}
          >
            {EFFORTS.map(([cle, libelle]) => (
              <option key={cle} value={cle}>
                {libelle}
              </option>
            ))}
          </select>
        </div>
        {brouillon && (
          <Motif
            valeur={motif}
            manque={manque}
            onChange={(texte) => {
              setMotif(texte);
              setManque(false);
            }}
          />
        )}
        {enregistrement.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {enregistrement.error.message ||
              "Le changement n'a pas pu être enregistré."}
          </p>
        )}
      </fieldset>
      {brouillon && (
        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <Button
            variant="outline"
            disabled={enregistrement.isPending}
            onClick={() => {
              enregistrement.reset();
              fermer();
            }}
          >
            Annuler
          </Button>
          <Button
            disabled={enregistrement.isPending}
            onClick={() => {
              if (!motif.trim()) {
                setManque(true);
                return;
              }
              enregistrement.mutate({
                usage,
                voulu: { ...brouillon, modele: brouillon.modele.trim() },
                reglages,
                motif: motif.trim(),
              });
            }}
          >
            Enregistrer
          </Button>
        </div>
      )}
    </section>
  );
}
