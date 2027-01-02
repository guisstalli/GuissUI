'use client';

import { Download, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';

import {
  type OrdonnanceListItem,
  useDownloadOrdonnance,
  useImprimerOrdonnance,
} from '../../api/ordonnances';
import { lignesOrdonnance, prescripteur } from '../../utils/ordonnance-lecture';

export function LignesOrdonnance({
  ordonnance,
}: {
  ordonnance: OrdonnanceListItem;
}) {
  const lignes = lignesOrdonnance(ordonnance);
  if (lignes.length === 0) {
    return <p className="text-sm">Contenu dans le PDF seulement.</p>;
  }
  return (
    <ul className="space-y-1">
      {lignes.map((ligne) => (
        <li key={ligne} className="text-sm">
          {ligne}
        </li>
      ))}
    </ul>
  );
}

interface OrdonnanceVueProps {
  ordonnances: OrdonnanceListItem[];
  /** `pdf` : le médecin ; `imprimer` : l'accueil ; rien pour la saisie. */
  sortie?: 'pdf' | 'imprimer';
  onFermer: () => void;
}

/** Ordonnance d'un examen terminé, lue à l'écran. */
export function OrdonnanceVue({
  ordonnances,
  sortie,
  onFermer,
}: OrdonnanceVueProps) {
  const telecharger = useDownloadOrdonnance();
  const imprimer = useImprimerOrdonnance();

  return (
    <section
      aria-label="Ordonnance"
      className="space-y-4 rounded-lg border border-border bg-surface-muted p-4"
    >
      {ordonnances.map((ordonnance) => (
        <div key={ordonnance.id} className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LibelleSection>
              {['Ordonnance', prescripteur(ordonnance)]
                .filter(Boolean)
                .join(' · ')}
            </LibelleSection>
            {sortie === 'pdf' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={telecharger.isPending}
                onClick={() =>
                  telecharger.mutate({
                    ordonnanceId: ordonnance.id,
                    typeOrdonnance: ordonnance.type_ordonnance,
                  })
                }
              >
                <Download className="size-4" aria-hidden="true" />
                Ordonnance PDF
              </Button>
            )}
            {sortie === 'imprimer' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={imprimer.isPending}
                onClick={() => imprimer.mutate(ordonnance.id)}
              >
                <Printer className="size-4" aria-hidden="true" />
                Imprimer
              </Button>
            )}
          </div>
          <LignesOrdonnance ordonnance={ordonnance} />
        </div>
      ))}
      <Button type="button" variant="ghost" size="sm" onClick={onFermer}>
        Fermer
      </Button>
    </section>
  );
}
