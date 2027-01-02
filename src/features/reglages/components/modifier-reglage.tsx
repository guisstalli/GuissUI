'use client';

import { useId, useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Textarea } from '@/components/ui/form/textarea';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';
import { Segments } from '@/components/ui/segments/segments';

import {
  modifierReglages,
  useEnregistrerReglages,
} from '../api/update-reglages';
import type { Reglage } from '../types';
import { A_COCHER, motDe } from '../utils/familles';
import { bornesDe, brouillonDe, lireBrouillon, nomDe } from '../utils/valeurs';

import { Motif } from './motif';

interface ModifierReglageProps {
  reglage: Reglage;
  registre: readonly Reglage[];
  onFermer: () => void;
}

/** Nouvelle valeur d'un réglage, et sa raison, que l'API garde. */
export function ModifierReglage({
  reglage,
  registre,
  onFermer,
}: ModifierReglageProps) {
  const id = useId();
  const { cle, type, choix, aide } = reglage;
  const [brouillon, setBrouillon] = useState(() => brouillonDe(reglage));
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState('');
  const [manque, setManque] = useState(false);
  const { addNotification } = useNotifications();

  const enregistrement = useEnregistrerReglages({
    enregistrer: (valeur: unknown) =>
      modifierReglages([{ cle, valeur }], motif.trim()),
    onSuccess: () => {
      addNotification({
        type: 'success',
        title: `Enregistré : ${nomDe(reglage)}`,
        message: "L'ancienne valeur reste dans l'historique.",
      });
      onFermer();
    },
  });

  const changer = (suivant: string) => {
    setErreur('');
    setBrouillon(suivant);
  };
  const enregistrer = () => {
    const lu = lireBrouillon(reglage, brouillon, registre);
    setErreur('erreur' in lu ? lu.erreur : '');
    setManque(!motif.trim());
    if ('erreur' in lu || !motif.trim()) return;
    enregistrement.mutate(lu.valeur);
  };

  const attributs = {
    id: `${id}-valeur`,
    value: brouillon,
    'aria-invalid': Boolean(erreur),
    'aria-describedby': `${id}-erreur`,
    onChange: (e: { target: { value: string } }) => changer(e.target.value),
  };
  const bornes = bornesDe(reglage);

  return (
    <div className="mt-2 space-y-3 rounded-lg bg-surface-subtle p-3">
      {aide && <p className="text-[13px] text-muted-foreground">{aide}</p>}
      {type === 'booleen' || (choix.length > 0 && !(cle in A_COCHER)) ? (
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Nouvelle valeur</p>
          <Segments
            libelle="Nouvelle valeur"
            usage="reponse"
            className="flex-wrap"
            options={
              type === 'booleen'
                ? [
                    { valeur: 'oui', libelle: 'Oui' },
                    { valeur: 'non', libelle: 'Non' },
                  ]
                : choix.map((code) => ({ valeur: code, libelle: motDe(code) }))
            }
            valeur={brouillon}
            onChange={changer}
          />
        </div>
      ) : cle in A_COCHER ? (
        <fieldset aria-describedby={`${id}-erreur`}>
          <legend className="mb-1.5 text-sm font-medium">
            {A_COCHER[cle]}
          </legend>
          <div className="grid gap-x-4 sm:grid-cols-2">
            {choix.map((code) => {
              const coches = brouillon.split(',').filter(Boolean);
              const coche = coches.includes(code);
              return (
                <label
                  key={code}
                  className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm"
                >
                  <Checkbox
                    checked={coche}
                    onCheckedChange={() =>
                      changer(
                        // L'ordre reste celui de l'API.
                        choix
                          .filter((c) =>
                            c === code ? !coche : coches.includes(c),
                          )
                          .join(','),
                      )
                    }
                  />
                  {motDe(code)}
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <div className="space-y-1.5">
          <label htmlFor={attributs.id} className="text-sm font-medium">
            Nouvelle valeur{bornes && ` (${bornes})`}
          </label>
          {brouillon.length > 80 || cle.includes('_message') ? (
            <Textarea {...attributs} rows={4} />
          ) : (
            <Input
              {...attributs}
              autoComplete="off"
              inputMode={type === 'texte' ? undefined : 'decimal'}
            />
          )}
        </div>
      )}
      <p
        id={`${id}-erreur`}
        role={erreur ? 'alert' : undefined}
        className="text-[13px] text-danger empty:hidden"
      >
        {erreur}
      </p>

      <Motif
        valeur={motif}
        manque={manque}
        onChange={(suivant) => {
          setMotif(suivant);
          setManque(false);
        }}
      />
      {enregistrement.isError && (
        <Bandeau ton="anormal">
          {enregistrement.error.message || "Le réglage n'a pas été enregistré."}
        </Bandeau>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          onClick={onFermer}
          disabled={enregistrement.isPending}
        >
          Annuler
        </Button>
        <Button
          onClick={enregistrer}
          isLoading={enregistrement.isPending}
          disabled={enregistrement.isPending}
        >
          Enregistrer
        </Button>
      </div>
    </div>
  );
}
