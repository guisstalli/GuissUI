import { Chiffre } from '@/components/ui/chiffre/chiffre';

import type { RendezVous } from '../types/schemas';
import { compterJournee, type EtatJournee } from '../utils/journee';

interface TuilesJourneeProps {
  /** `undefined` : la journée n'a pas pu être chargée, ou pas encore. */
  rendezVous: readonly RendezVous[] | undefined;
  etat: EtatJournee;
  onEtat: (etat: EtatJournee) => void;
}

/** Cinq chiffres du jour ; chacun filtre la liste. */
export function TuilesJournee({
  rendezVous,
  etat,
  onEtat,
}: TuilesJourneeProps) {
  const compte = rendezVous && compterJournee(rendezVous);
  const tuiles: {
    etat: EtatJournee;
    libelle: string;
    valeur: number | undefined;
    unite?: string;
    sousTexte?: string;
  }[] = [
    {
      etat: 'tous',
      libelle: 'Rendez-vous du jour',
      valeur: compte?.total,
      sousTexte:
        compte && compte.aVenir > 0
          ? `${compte.aVenir} encore à venir`
          : undefined,
    },
    {
      etat: 'attente',
      libelle: 'À confirmer',
      valeur: compte?.attente,
      sousTexte: 'en attente de confirmation',
    },
    {
      etat: 'confirme',
      libelle: 'Confirmés',
      valeur: compte?.confirmes,
      sousTexte: 'attendus',
    },
    {
      etat: 'present',
      libelle: 'Présents',
      valeur: compte?.presents,
      unite: compte && compte.passes > 0 ? `sur ${compte.passes}` : undefined,
      sousTexte: 'rendez-vous passés',
    },
    {
      etat: 'autre',
      libelle: 'Absents ou annulés',
      valeur: compte?.autres,
      sousTexte: 'à rappeler',
    },
  ];

  return (
    <div
      role="group"
      aria-label="Filtrer les rendez-vous du jour"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"
    >
      {tuiles.map((tuile) => (
        <Chiffre
          key={tuile.etat}
          valeur={tuile.valeur}
          unite={tuile.unite}
          libelle={tuile.libelle}
          sousTexte={tuile.sousTexte}
          actif={etat === tuile.etat}
          onClick={() => onEtat(etat === tuile.etat ? 'tous' : tuile.etat)}
          className="px-4 py-3"
        />
      ))}
    </div>
  );
}
