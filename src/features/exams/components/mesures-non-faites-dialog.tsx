'use client';

import { Loader2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/form/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/form/radio-group';

import { useMotifsBiomicroscopie } from '../api/regles-saisie';
import {
  estBiomicroscopieParOeil,
  MESURES_LABELS,
  MOTIF_DOSSIER_PAPIER,
  type MesuresNonFaites,
} from '../utils/mesures-non-faites';

interface MesuresNonFaitesDialogProps {
  /** Codes des mesures exigées par le profil et absentes de l'examen. */
  mesures: string[];
  isPending: boolean;
  onConfirm: (motifs: MesuresNonFaites) => void;
  onCancel: () => void;
}

type Choix =
  | { type: 'papier' }
  | { type: 'autre'; texte: string }
  | { type: 'liste'; libelle: string };

function motifDe(choix: Choix | undefined): string {
  if (!choix) return '';
  if (choix.type === 'liste') return choix.libelle;
  return choix.type === 'papier' ? MOTIF_DOSSIER_PAPIER : choix.texte.trim();
}

/**
 * Motif de chaque mesure exigée non réalisée, demandé à la finalisation.
 *
 * Deux voies : le motif prédéfini « non disponible sur le dossier papier »
 * (centres qui saisissent après coup, compté à part dans les agrégats par
 * campagne) ou un motif libre (refus, panne…). La finalisation reste possible :
 * on n'efface rien, on consigne pourquoi la mesure manque.
 */
export function MesuresNonFaitesDialog({
  mesures,
  isPending,
  onConfirm,
  onCancel,
}: MesuresNonFaitesDialogProps) {
  const motifsBiomicroscopie = useMotifsBiomicroscopie();
  const [choix, setChoix] = useState<Record<string, Choix>>({});
  const complet = mesures.every((m) => motifDe(choix[m]) !== '');

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onCancel()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Mesures non réalisées</DialogTitle>
          <DialogDescription>
            Le protocole exige ces mesures. Pour finaliser l&apos;examen sans
            elles, indiquez pourquoi.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {mesures.map((mesure) => {
            const libelle = MESURES_LABELS[mesure] ?? mesure;
            const courant = choix[mesure];
            if (estBiomicroscopieParOeil(mesure)) {
              return (
                <fieldset
                  key={mesure}
                  className="space-y-2 rounded-md border border-border p-3"
                >
                  <legend className="px-1 text-sm font-medium">
                    {libelle}
                  </legend>
                  <RadioGroup
                    aria-label={`Motif — ${libelle}`}
                    value={courant?.type === 'liste' ? courant.libelle : ''}
                    onValueChange={(valeur) =>
                      setChoix((prev) => ({
                        ...prev,
                        [mesure]: { type: 'liste', libelle: valeur },
                      }))
                    }
                  >
                    {motifsBiomicroscopie.map((motif) => (
                      <div key={motif.code} className="flex items-center gap-2">
                        <RadioGroupItem
                          value={motif.libelle}
                          id={`${mesure}-${motif.code}`}
                        />
                        <label
                          htmlFor={`${mesure}-${motif.code}`}
                          className="text-sm"
                        >
                          {motif.libelle}
                        </label>
                      </div>
                    ))}
                  </RadioGroup>
                </fieldset>
              );
            }
            return (
              <fieldset
                key={mesure}
                className="space-y-2 rounded-md border border-border p-3"
              >
                <legend className="px-1 text-sm font-medium">{libelle}</legend>
                <RadioGroup
                  aria-label={`Motif — ${libelle}`}
                  value={courant?.type ?? ''}
                  onValueChange={(type) =>
                    setChoix((prev) => ({
                      ...prev,
                      [mesure]:
                        type === 'papier'
                          ? { type: 'papier' }
                          : { type: 'autre', texte: '' },
                    }))
                  }
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="papier" id={`${mesure}-papier`} />
                    <label htmlFor={`${mesure}-papier`} className="text-sm">
                      {MOTIF_DOSSIER_PAPIER}
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="autre" id={`${mesure}-autre`} />
                    <label htmlFor={`${mesure}-autre`} className="text-sm">
                      Autre motif
                    </label>
                  </div>
                </RadioGroup>
                {courant?.type === 'autre' && (
                  <Input
                    aria-label={`Autre motif — ${libelle}`}
                    value={courant.texte}
                    placeholder="ex. patient refuse, matériel en panne"
                    onChange={(e) =>
                      setChoix((prev) => ({
                        ...prev,
                        [mesure]: { type: 'autre', texte: e.target.value },
                      }))
                    }
                  />
                )}
              </fieldset>
            );
          })}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onCancel}>
            Retour à l&apos;examen
          </Button>
          <Button
            disabled={!complet || isPending}
            onClick={() =>
              onConfirm(
                Object.fromEntries(mesures.map((m) => [m, motifDe(choix[m])])),
              )
            }
          >
            {isPending && <Loader2 className="mr-1.5 size-4 animate-spin" />}
            Finaliser avec ces motifs
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
