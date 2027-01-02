'use client';

import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form/input';
import { Label } from '@/components/ui/form/label';
import { Segments } from '@/components/ui/segments/segments';

import { useMotifsBiomicroscopie } from '../../api/regles-saisie';
import {
  estBiomicroscopieParOeil,
  MOTIF_DOSSIER_PAPIER,
  type MesuresNonFaites,
  nomMesure,
} from '../../utils/mesures-non-faites';

import { LigneChamp } from './ligne-champ';

interface MotifsMesuresProps {
  /** Mesures exigées par le profil et absentes de l'examen. */
  mesures: string[];
  motifs: MesuresNonFaites;
  onMotif: (mesure: string, motif: string) => void;
}

/**
 * Motif de chaque mesure exigée non faite, demandé quand l'API refuse de
 * terminer. La biomicroscopie n'accepte que les motifs de la liste (PRE-1) ;
 * « dossier papier » garde son libellé exact, compté à part par l'API.
 */
export function MotifsMesures({
  mesures,
  motifs,
  onMotif,
}: MotifsMesuresProps) {
  const id = useId();
  const motifsBiomicroscopie = useMotifsBiomicroscopie();

  return (
    <div className="border-t border-border">
      <LigneChamp libelle="À compléter">
        <p role="status" className="text-sm font-medium text-warning">
          {mesures.map(nomMesure).join(', ')} : mesure exigée non faite. Donnez
          le motif pour terminer.
        </p>
        {mesures.map((mesure) => {
          const libelle = `Motif · ${nomMesure(mesure)}`;
          const motif = motifs[mesure] ?? '';
          if (estBiomicroscopieParOeil(mesure)) {
            return (
              <div key={mesure} className="space-y-1.5">
                <p className="text-sm font-medium">{libelle}</p>
                <Segments
                  usage="reponse"
                  libelle={libelle}
                  options={motifsBiomicroscopie.map((m) => ({
                    valeur: m.libelle,
                    libelle: m.libelle,
                  }))}
                  valeur={motif || null}
                  onChange={(valeur) => onMotif(mesure, valeur)}
                />
              </div>
            );
          }
          const papier = motif === MOTIF_DOSSIER_PAPIER;
          return (
            <div key={mesure} className="space-y-1.5">
              <Label htmlFor={`${id}-${mesure}`}>{libelle}</Label>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  id={`${id}-${mesure}`}
                  required
                  className="min-w-0 flex-1 basis-64"
                  placeholder="Ex. : appareil en panne, patient refuse"
                  value={motif}
                  onChange={(e) => onMotif(mesure, e.target.value)}
                />
                <Button
                  type="button"
                  variant={papier ? 'secondary' : 'ghost'}
                  size="sm"
                  aria-pressed={papier}
                  onClick={() =>
                    onMotif(mesure, papier ? '' : MOTIF_DOSSIER_PAPIER)
                  }
                >
                  {MOTIF_DOSSIER_PAPIER}
                </Button>
              </div>
            </div>
          );
        })}
      </LigneChamp>
    </div>
  );
}
