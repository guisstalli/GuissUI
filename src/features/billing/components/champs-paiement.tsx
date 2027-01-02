import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { classeChamp, Input } from '@/components/ui/input';
import { montantASaisir } from '@/utils/montant';

import { PAIEMENT_MODE_VALUES, type PaiementMode } from '../types/schemas';
import { MODES_PAIEMENT } from '../utils/factures';
import {
  avisPaiement,
  type ErreursPaiement,
  type SaisiePaiement,
} from '../utils/saisie-paiement';

interface ChampsPaiementProps {
  libelleMontant: string;
  saisie: SaisiePaiement;
  /** Montant dû : prérempli tant que la personne n'a rien tapé. */
  du: number;
  erreurs: ErreursPaiement;
  onChange: (changement: Partial<SaisiePaiement>) => void;
}

/** Montant, mode, date et référence d'un paiement. */
export function ChampsPaiement({
  libelleMontant,
  saisie,
  du,
  erreurs,
  onChange,
}: ChampsPaiementProps) {
  const avis = avisPaiement(saisie, du);
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <ChampSaisie
          libelle={libelleMontant}
          valeur={saisie.montant ?? ''}
          onChange={(montant) => onChange({ montant })}
          erreur={erreurs.montant}
          obligatoire
          rendre={(attributs) => (
            <Input
              {...attributs}
              inputMode="decimal"
              autoComplete="off"
              aria-required="true"
              className="tabular-nums"
              value={saisie.montant ?? (du > 0 ? montantASaisir(du) : '')}
              onChange={(e) => onChange({ montant: e.target.value })}
            />
          )}
        />
        <ChampSaisie
          libelle="Mode"
          valeur={saisie.mode}
          onChange={() => undefined}
          rendre={(attributs) => (
            <select
              {...attributs}
              className={classeChamp}
              value={saisie.mode}
              onChange={(e) =>
                onChange({ mode: e.target.value as PaiementMode })
              }
            >
              {PAIEMENT_MODE_VALUES.map((mode) => (
                <option key={mode} value={mode}>
                  {MODES_PAIEMENT[mode]}
                </option>
              ))}
            </select>
          )}
        />
        <ChampSaisie
          libelle="Date"
          type="date"
          valeur={saisie.date}
          onChange={(date) => onChange({ date })}
          erreur={erreurs.date}
          obligatoire
        />
        <ChampSaisie
          libelle="Référence (facultatif)"
          indice="N° de transaction"
          maxLength={100}
          valeur={saisie.reference}
          onChange={(reference) => onChange({ reference })}
        />
      </div>
      {avis && <Bandeau>{avis}</Bandeau>}
    </div>
  );
}
