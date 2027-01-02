import { Plus, X } from 'lucide-react';
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Input } from '@/components/ui/input';
import { ecrireMontant } from '@/utils/montant';

import type { Prestation } from '../types/schemas';
import {
  LIGNE_LIBRE,
  lignePrestation,
  type LigneSaisie,
} from '../utils/saisie-facture';

interface PrestationsAFacturerProps {
  prestations: readonly Prestation[];
  lignes: readonly LigneSaisie[];
  erreur?: string;
  onChange: (lignes: LigneSaisie[]) => void;
}

/** Prestations du catalogue à cocher, avec leur quantité ; une ligne libre à part. */
export function PrestationsAFacturer({
  prestations,
  lignes,
  erreur,
  onChange,
}: PrestationsAFacturerProps) {
  const id = useId();
  const modifier = (cible: LigneSaisie, changement: Partial<LigneSaisie>) =>
    onChange(
      lignes.map((ligne) =>
        ligne === cible ? { ...ligne, ...changement } : ligne,
      ),
    );
  const retirer = (cible: LigneSaisie) =>
    onChange(lignes.filter((ligne) => ligne !== cible));

  const libres = lignes.filter(({ prestation_id }) => prestation_id === null);

  return (
    <section
      role="group"
      aria-labelledby={`${id}-titre`}
      aria-describedby={`${id}-erreur`}
    >
      <h3 id={`${id}-titre`} className="mb-1.5 text-sm font-semibold">
        Prestations
      </h3>
      <div className="divide-y divide-border rounded-lg border border-border">
        {prestations.map((prestation) => {
          const ligne = lignes.find(
            ({ prestation_id }) => prestation_id === prestation.id,
          );
          return (
            <div
              key={prestation.id}
              className="flex min-h-11 items-center gap-3 px-3 py-1.5"
            >
              <label className="flex min-h-8 min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={Boolean(ligne)}
                  onCheckedChange={() =>
                    ligne
                      ? retirer(ligne)
                      : onChange([...lignes, lignePrestation(prestation)])
                  }
                />
                <span className="min-w-0 flex-1">{prestation.libelle}</span>
                <span className="whitespace-nowrap tabular-nums text-muted-foreground">
                  {/* Un brouillon garde le prix du jour où il a été écrit. */}
                  {ecrireMontant(
                    ligne ? ligne.prix.replace(',', '.') : prestation.prix,
                  )}
                </span>
              </label>
              {ligne && (
                <Input
                  aria-label={`Quantité, ${prestation.libelle}`}
                  inputMode="numeric"
                  className="w-14 text-center tabular-nums"
                  value={ligne.quantite}
                  onChange={(e) =>
                    modifier(ligne, { quantite: e.target.value })
                  }
                />
              )}
            </div>
          );
        })}
        {prestations.length === 0 && (
          <p className="px-3 py-2.5 text-sm text-muted-foreground">
            Aucune prestation n&apos;est proposée. Ajoutez une ligne libre.
          </p>
        )}
        {libres.map((ligne, rang) => (
          <div
            key={rang}
            className="grid grid-cols-[1fr_3.5rem_2rem] items-center gap-2 px-3 py-2 sm:grid-cols-[1fr_8rem_3.5rem_2rem]"
          >
            <Input
              aria-label="Libellé de la ligne libre"
              placeholder="Libellé de la ligne libre"
              maxLength={200}
              className="col-span-3 sm:col-span-1"
              value={ligne.libelle}
              onChange={(e) => modifier(ligne, { libelle: e.target.value })}
            />
            <Input
              aria-label="Prix unitaire (F CFA)"
              placeholder="Prix (F CFA)"
              inputMode="decimal"
              className="tabular-nums"
              value={ligne.prix}
              onChange={(e) => modifier(ligne, { prix: e.target.value })}
            />
            <Input
              aria-label="Quantité de la ligne libre"
              inputMode="numeric"
              className="text-center tabular-nums"
              value={ligne.quantite}
              onChange={(e) => modifier(ligne, { quantite: e.target.value })}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Retirer la ligne libre"
              onClick={() => retirer(ligne)}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        ))}
        {libres.length === 0 && (
          <div className="px-1.5 py-1">
            <Button
              variant="ghost"
              icon={<Plus aria-hidden="true" />}
              onClick={() => onChange([...lignes, { ...LIGNE_LIBRE }])}
            >
              Ligne libre
            </Button>
          </div>
        )}
      </div>
      <p
        id={`${id}-erreur`}
        role={erreur ? 'alert' : undefined}
        className="mt-1.5 text-xs text-danger empty:hidden"
      >
        {erreur}
      </p>
    </section>
  );
}
