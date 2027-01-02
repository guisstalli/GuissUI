import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { aujourdhui } from '@/utils/dates-fr';
import { ecrireMontant } from '@/utils/montant';

import { useFactureStats } from '../api/get-facture-stats';

export type FiltreFactures = 'toutes' | 'emise' | 'payee';

interface CartesFacturesProps {
  filtre: FiltreFactures;
  onFiltre: (filtre: FiltreFactures) => void;
}

const pluriel = (nombre: number, mot: string) =>
  `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;

/** Trois totaux ; chacun filtre la liste. */
export function CartesFactures({ filtre, onFiltre }: CartesFacturesProps) {
  const jour = aujourdhui();
  const { data: tout } = useFactureStats();
  const { data: duJour } = useFactureStats({
    params: { date_start: jour, date_end: jour },
  });

  const cartes: {
    filtre: FiltreFactures;
    libelle: string;
    nombre?: number;
    sousTexte?: string;
  }[] = [
    {
      filtre: 'toutes',
      libelle: 'Toutes les factures',
      nombre: tout?.total,
      sousTexte:
        tout &&
        [
          `${ecrireMontant(tout.montant_total_emis)} facturés`,
          tout.annulee > 0 && `dont ${pluriel(tout.annulee, 'annulée')}`,
        ]
          .filter(Boolean)
          .join(' · '),
    },
    {
      filtre: 'emise',
      libelle: 'À payer',
      nombre: tout?.emise,
      sousTexte:
        tout &&
        [
          `reste dû : ${ecrireMontant(tout.solde_du)}`,
          duJour &&
            duJour.emise > 0 &&
            // La date connue est celle de la création, pas de l'émission.
            `dont ${pluriel(duJour.emise, 'créée')} aujourd’hui`,
        ]
          .filter(Boolean)
          .join(' · '),
    },
    {
      filtre: 'payee',
      libelle: 'Payées',
      nombre: tout?.payee,
      sousTexte: tout && `${ecrireMontant(tout.montant_total_paye)} encaissés`,
    },
  ];

  return (
    <div
      role="group"
      aria-label="Filtrer les factures"
      className="grid gap-3 sm:grid-cols-3"
    >
      {cartes.map((carte) => (
        <Chiffre
          key={carte.filtre}
          valeur={carte.nombre}
          libelle={carte.libelle}
          sousTexte={carte.sousTexte}
          actif={filtre === carte.filtre}
          onClick={() => onFiltre(carte.filtre)}
          className="px-4 py-3"
        />
      ))}
    </div>
  );
}
