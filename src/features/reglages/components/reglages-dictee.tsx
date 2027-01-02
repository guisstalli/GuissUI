'use client';

import { useId, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/form/checkbox';
import { useNotifications } from '@/components/ui/notifications';
import {
  DICTEE_CHAMPS,
  type DicteeChamp,
  libelleDicteeChamp,
} from '@/lib/dictee/champs';

import { valeurDe } from '../api/get-reglages';
import {
  modifierReglages,
  useEnregistrerReglages,
  type Changement,
} from '../api/update-reglages';
import type { Reglages } from '../types';

import { Motif } from './motif';

/** Champs que l'API admet mais où aucun écran ne pose encore de micro. */
const SANS_MICRO: DicteeChamp[] = [
  'biomicroscopie_posterieure.precisions',
  'biomicroscopie_anterieure.precisions',
];
const AVEC_MICRO = DICTEE_CHAMPS.filter((cle) => !SANS_MICRO.includes(cle));

/** Interrupteur de la dictée vocale et champs où le micro apparaît. */
export function ReglagesDictee({
  reglages,
  modifiable,
}: {
  reglages: Reglages;
  modifiable: boolean;
}) {
  const id = useId();
  const { addNotification } = useNotifications();
  const actif = valeurDe(reglages, 'dictee_actif') === true;
  const champs = String(valeurDe(reglages, 'dictee_champs_actifs') ?? '')
    .split(',')
    .map((cle) => cle.trim())
    .filter(Boolean);
  const cleAbsente =
    reglages.secrets.find(({ cle }) => cle === 'MISTRAL_API_KEY')?.configure ===
    false;

  const [brouillon, setBrouillon] = useState<{
    actif: boolean;
    champs: string[];
  } | null>(null);
  const [motif, setMotif] = useState('');
  const [manque, setManque] = useState(false);
  const valeurs = brouillon ?? { actif, champs };

  const fermer = () => {
    setBrouillon(null);
    setMotif('');
    setManque(false);
  };
  const enregistrement = useEnregistrerReglages({
    enregistrer: ({
      changements,
      pourquoi,
    }: {
      changements: Changement[];
      pourquoi: string;
    }) => modifierReglages(changements, pourquoi),
    onSuccess: () => {
      addNotification({ type: 'success', title: 'Enregistré' });
      fermer();
    },
  });

  const enregistrer = () => {
    if (!brouillon) return;
    if (!motif.trim()) {
      setManque(true);
      return;
    }
    const liste = brouillon.champs.join(',');
    enregistrement.mutate({
      // Les champs d'abord : allumer la dictée ne montre ainsi que les bons.
      changements: [
        ...(liste !== champs.join(',')
          ? [{ cle: 'dictee_champs_actifs', valeur: liste }]
          : []),
        ...(brouillon.actif !== actif
          ? [{ cle: 'dictee_actif', valeur: brouillon.actif }]
          : []),
      ],
      pourquoi: motif.trim(),
    });
  };

  return (
    <section
      aria-labelledby={`${id}-nom`}
      className="max-w-[1100px] rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
        <h2 id={`${id}-nom`} className="text-base font-semibold">
          Dictée vocale
        </h2>
        <Badge variant={actif ? 'succes' : 'neutre'}>
          {actif ? 'Allumée' : 'Éteinte'}
        </Badge>
      </div>
      <fieldset
        disabled={!modifiable || enregistrement.isPending}
        className="flex flex-col gap-3.5 px-5 py-4"
      >
        <Bandeau>
          À n&apos;allumer qu&apos;après l&apos;accord de la Pre : l&apos;audio
          part chez un fournisseur extérieur, qui le rend en texte. Il
          n&apos;est pas conservé.
        </Bandeau>
        {cleAbsente && (
          <Bandeau ton="anormal">
            La clé du fournisseur manque sur le serveur : allumée, la dictée ne
            marcherait pas.
          </Bandeau>
        )}
        <label
          htmlFor={`${id}-actif`}
          className="cible flex w-fit items-center gap-2 text-sm font-medium"
        >
          <Checkbox
            id={`${id}-actif`}
            checked={valeurs.actif}
            disabled={!modifiable}
            onCheckedChange={(coche) =>
              setBrouillon({ ...valeurs, actif: coche === true })
            }
          />
          Dictée allumée
        </label>
        <div role="group" aria-labelledby={`${id}-champs`}>
          <p id={`${id}-champs`} className="mb-2 text-sm font-medium">
            Champs où le micro apparaît
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {AVEC_MICRO.map((cle) => (
              <label
                key={cle}
                htmlFor={`${id}-${cle}`}
                className="cible flex items-center gap-2 text-sm"
              >
                <Checkbox
                  id={`${id}-${cle}`}
                  checked={valeurs.champs.includes(cle)}
                  disabled={!modifiable}
                  onCheckedChange={(coche) =>
                    setBrouillon({
                      ...valeurs,
                      champs:
                        coche === true
                          ? [...valeurs.champs, cle]
                          : valeurs.champs.filter((autre) => autre !== cle),
                    })
                  }
                />
                {libelleDicteeChamp(cle)}
              </label>
            ))}
          </div>
        </div>
        {brouillon && (
          <div className="max-w-md">
            <Motif
              valeur={motif}
              manque={manque}
              onChange={(texte) => {
                setMotif(texte);
                setManque(false);
              }}
            />
          </div>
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
          <Button disabled={enregistrement.isPending} onClick={enregistrer}>
            Enregistrer
          </Button>
        </div>
      )}
    </section>
  );
}
