import type {
  Rappels,
  ReglagesAgendaValides,
  SaisieReglagesAgenda,
} from '../types/reglages-agenda';
import type { RdvConfig } from '../types/schemas';

import { formatSlot } from './format';

/** Ce que l'API a enregistré, tel que le formulaire le montre. */
export function versSaisie(
  config: RdvConfig,
  rappels: Rappels,
): SaisieReglagesAgenda {
  return {
    config: {
      slot_duration: String(config.slot_duration),
      heure_debut: formatSlot(config.heure_debut),
      heure_fin: formatSlot(config.heure_fin),
      capacite_par_slot: String(config.capacite_par_slot),
      buffer_inter_slots: String(config.buffer_inter_slots),
      buffer_avance_heures: String(config.buffer_avance_heures),
      reschedule_limit: String(config.reschedule_limit),
      reschedule_token_ttl_minutes: String(config.reschedule_token_ttl_minutes),
      max_rdv_par_jour: String(config.max_rdv_par_jour),
      lundi: config.lundi,
      mardi: config.mardi,
      mercredi: config.mercredi,
      jeudi: config.jeudi,
      vendredi: config.vendredi,
      samedi: config.samedi,
      dimanche: config.dimanche,
    },
    rappels: {
      rappel_j1_actif: rappels.rappel_j1_actif,
      rappel_j1_heure: formatSlot(rappels.rappel_j1_heure),
      rappel_h2_actif: rappels.rappel_h2_actif,
      canal: rappels.canal,
    },
  };
}

/** Rappels à envoyer. Veille éteinte : l'heure déjà enregistrée reste. */
export function versRappels({
  rappel_j1_heure,
  ...rappels
}: ReglagesAgendaValides['rappels']): Partial<Rappels> {
  return rappels.rappel_j1_actif ? { ...rappels, rappel_j1_heure } : rappels;
}
