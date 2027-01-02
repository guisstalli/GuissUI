import { Badge } from '@/components/ui/badge';
import { LigneLien, ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { paths } from '@/config/paths';

import type { RendezVous } from '../types/schemas';
import { formatSlot } from '../utils/format';
import { LIBELLES_STATUT } from '../utils/journee';

const VARIANTES = {
  en_attente: 'alerte',
  confirme: 'info',
  present: 'succes',
  absent: 'neutre',
  annule: 'neutre',
} as const;

interface LignesRdvProps {
  rendezVous: readonly RendezVous[];
  libelle: string;
}

/** Rendez-vous en lignes : heure, patient, motif, état. Ouvre l'agenda. */
export function LignesRdv({ rendezVous, libelle }: LignesRdvProps) {
  return (
    <ListeLignes aria-label={libelle}>
      {rendezVous.map((rdv) => (
        <li key={rdv.id}>
          <LigneLien
            href={paths.rdv.staff.agenda.getHref()}
            className="grid-cols-[56px_minmax(0,1fr)_auto]"
          >
            <span className="font-semibold tabular-nums">
              {formatSlot(rdv.heure_debut)}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">
                {rdv.patient_nom} {rdv.patient_prenom}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {rdv.motif}
              </span>
            </span>
            <Badge variant={VARIANTES[rdv.statut]}>
              {LIBELLES_STATUT[rdv.statut]}
            </Badge>
          </LigneLien>
        </li>
      ))}
    </ListeLignes>
  );
}
