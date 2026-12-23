'use client';

import { useEffect } from 'react';

import { purgerBrouillonsPerimes } from '@/lib/brouillons-examen';

const INTERVALLE_MS = 60_000;

/**
 * Après une session expirée, l'onglet peut rester des heures sur cette page :
 * un brouillon d'examen y disparaît quand même à son échéance.
 */
export function PurgeBrouillons() {
  useEffect(() => {
    purgerBrouillonsPerimes();
    const minuterie = setInterval(purgerBrouillonsPerimes, INTERVALLE_MS);
    return () => clearInterval(minuterie);
  }, []);
  return null;
}
