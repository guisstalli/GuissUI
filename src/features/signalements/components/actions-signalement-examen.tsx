'use client';

import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Flag } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';

import { useSignalementsExamen } from '../api/get-signalements';
import type { TypeExamen } from '../types/schemas';

import { DialogueSignaler } from './dialogue-signaler';

type ActionsSignalementExamenProps = {
  typeExamen: TypeExamen;
  /** Identifiant de l'examen ; 0 ou absent tant qu'il n'est pas enregistré. */
  examenId: number;
};

/**
 * Entrée « Signaler à… » de la fiche d'examen, et badge « Signalé le … ».
 *
 * Le badge ne se montre que pour un signalement OUVERT que je vois (reçu ou
 * émis par moi). Le bouton suit la capacité `quality.signal` : le serveur
 * reste seul juge de « vos examens seulement » pour l'agent de saisie.
 */
export function ActionsSignalementExamen({
  typeExamen,
  examenId,
}: ActionsSignalementExamenProps) {
  const [ouvert, setOuvert] = useState(false);
  const { data: capacites } = useMyCapabilities();
  const peutSignaler = hasCapability(capacites, CAPABILITY.QUALITY_SIGNAL);
  const enregistre = Number.isInteger(examenId) && examenId > 0;

  const { data: signalements } = useSignalementsExamen(typeExamen, examenId, {
    enabled: enregistre,
  });

  if (!enregistre) return null;

  const dernier = signalements?.[0];

  return (
    <>
      {dernier && (
        <Badge variant="outline" className="gap-1.5">
          <Flag className="size-3" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Signalé le </span>
          {format(new Date(dernier.created), 'dd/MM/yyyy', { locale: fr })}
        </Badge>
      )}
      {peutSignaler && (
        <>
          <Button variant="outline" size="sm" onClick={() => setOuvert(true)}>
            <Flag className="size-3.5 sm:mr-1.5" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Signaler à…</span>
          </Button>
          <DialogueSignaler
            open={ouvert}
            onOpenChange={setOuvert}
            examen={{ typeExamen, examenId }}
          />
        </>
      )}
    </>
  );
}
