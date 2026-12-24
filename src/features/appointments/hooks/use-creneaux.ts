import { useEffect, useRef, useState } from 'react';

import { aujourdhui, lundiDeLaSemaine, plusJours } from '@/utils/dates-fr';

import { useDisponibilites } from '../api/get-disponibilites';
import { useSemaineDisponibilites } from '../api/get-semaine-disponibilites';
import { formatSlot } from '../utils/format';

/** La semaine montrée, ses jours, et les heures libres du jour choisi. */
export function useCreneaux(date: string) {
  const [debut, setDebut] = useState(() => lundiDeLaSemaine(aujourdhui()));
  const dejaPlace = useRef(false);
  const semaine = useSemaineDisponibilites(debut);
  const heures = useDisponibilites(date || null);

  // Une semaine sans aucune heure libre n'aide personne : à l'ouverture, on
  // montre celle de la première heure libre. Ensuite, le visiteur décide.
  const { data } = semaine;
  useEffect(() => {
    if (!data || dejaPlace.current) return;
    dejaPlace.current = true;
    const libre = data.jours.some((jour) => jour.heures_libres > 0);
    if (!libre && data.premiere_libre)
      setDebut(lundiDeLaSemaine(data.premiere_libre.date));
  }, [data]);

  const allerA = (jour: string) => {
    dejaPlace.current = true;
    setDebut(lundiDeLaSemaine(jour));
  };

  return {
    debut,
    semaine,
    heures,
    /** Heures libres du jour, « HH:MM » ; `undefined` tant qu'on ne sait pas. */
    heuresLibres: heures.data?.slots.map(formatSlot),
    estPremiereSemaine: debut <= lundiDeLaSemaine(aujourdhui()),
    allerA,
    precedente: () => allerA(plusJours(debut, -7)),
    suivante: () => allerA(plusJours(debut, 7)),
  };
}
