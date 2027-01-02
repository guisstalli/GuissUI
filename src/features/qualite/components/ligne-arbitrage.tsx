'use client';

import { useId } from 'react';

import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';
import { initiales } from '@/utils/fiche-patient';

import { useTrancherArbitrage } from '../api/trancher-arbitrage';
import type { Arbitrage, DecisionArbitrage } from '../types/types';

const enFrancais = (jour: string) =>
  jour.slice(0, 10).split('-').reverse().join('/');

/** Les listes (symptômes, diagnostics) sont gardées en JSON. */
function lireValeur(valeur: string): string {
  if (valeur.trim() === '') return 'vide';
  // Tous les chiffres restent : « 0.500 » s'écrit « 0,500 », jamais « 0,5 ».
  if (/^-?\d+(\.\d+)?$/.test(valeur)) {
    return valeur.replace('.', ',').replace('-', '−');
  }
  try {
    const liste: unknown = JSON.parse(valeur);
    if (Array.isArray(liste)) return liste.join(', ') || 'vide';
  } catch {
    // Texte libre, écrit tel quel.
  }
  return valeur;
}

function Valeur({
  titre,
  valeur,
  gardee,
}: {
  titre: string;
  valeur: string;
  gardee: boolean;
}) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-lg border border-border px-2.5 py-1.5',
        gardee && 'bg-success-subtle',
      )}
    >
      <dt className="text-xs text-muted-foreground">{titre}</dt>
      <dd className="break-words text-[15px] font-bold tabular-nums">
        {valeur}
      </dd>
    </div>
  );
}

/**
 * Deux valeurs concurrentes et le choix du médecin. Rien n'est recommandé : le
 * nettoyage a gardé l'examen le plus rempli, un critère de forme.
 */
export function LigneArbitrage({ arbitrage }: { arbitrage: Arbitrage }) {
  const id = useId();
  const trancher = useTrancherArbitrage();
  const { statut, jour, decide_le, decide_par_email } = arbitrage;
  const auDossier = lireValeur(arbitrage.valeur_conservee);
  const supprimee = lireValeur(arbitrage.valeur_ecartee);
  const patient = arbitrage.patient_nom
    ? initiales(arbitrage.patient_nom)
    : 'Sans nom';
  const champ = `${arbitrage.composant_libelle}, ${arbitrage.champ_libelle}`;

  const decider = (decision: DecisionArbitrage) =>
    trancher.mutate({ arbitrageId: arbitrage.id, decision });
  // Une liste de symptômes peut être longue : le bouton passe à la ligne.
  const bouton = 'h-auto min-h-8 whitespace-normal';

  return (
    <li className="grid items-center gap-3 py-3 text-sm lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.3fr)]">
      <div>
        <h3 id={id} className="font-medium">
          {champ}
        </h3>
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{patient}</span> ·{' '}
          {arbitrage.type_examen === 'enfant' ? 'enfant · ' : ''}
          {enFrancais(jour)}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-2">
        <Valeur
          titre="Examen 1 · au dossier"
          valeur={auDossier}
          gardee={statut === 'conservee'}
        />
        <Valeur
          titre="Examen 2 · supprimé"
          valeur={supprimee}
          gardee={statut === 'remplacee'}
        />
      </dl>
      {statut === 'en_attente' ? (
        <div
          role="group"
          aria-label={`Décision pour ${champ}, ${patient}`}
          className="flex flex-wrap gap-1.5 lg:justify-end"
        >
          <Button
            variant="outline"
            size="sm"
            className={bouton}
            disabled={trancher.isPending}
            onClick={() => decider('conservee')}
          >
            Garder {auDossier}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className={bouton}
            disabled={trancher.isPending}
            onClick={() => decider('remplacee')}
          >
            Garder {supprimee}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={bouton}
            disabled={trancher.isPending}
            onClick={() => decider('ignoree')}
          >
            Aucune des deux
          </Button>
        </div>
      ) : (
        <div className="space-y-1 lg:text-right">
          <Badge variant={statut === 'ignoree' ? 'alerte' : 'succes'}>
            {statut === 'ignoree'
              ? 'Aucune des deux'
              : `${statut === 'conservee' ? auDossier : supprimee} gardée`}
          </Badge>
          <p className="break-words text-xs text-muted-foreground">
            Tranché
            {decide_le && ` le ${enFrancais(decide_le)}`}
            {decide_par_email && ` par ${decide_par_email}`}
          </p>
        </div>
      )}
    </li>
  );
}
