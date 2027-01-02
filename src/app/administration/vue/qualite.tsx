'use client';

import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { paths } from '@/config/paths';
import { useQualite } from '@/features/qualite/api/get-qualite';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';
import { plusJours } from '@/utils/dates-fr';

import { Carte } from './carte';

const GRAVITES = {
  critique: { rang: 0, ton: 'danger', mot: 'Critique' },
  majeure: { rang: 1, ton: 'alerte', mot: 'Majeure' },
  mineure: { rang: 2, ton: 'neutre', mot: 'Mineure' },
} as const;
const LIGNES = 6;

export function Qualite({ jour }: { jour: string }) {
  const corrige = useHasCapability(CAPABILITY.PATIENTS_WRITE);
  const regles = useQualite({ dateDebut: plusJours(jour, -29), dateFin: jour });
  const touchees = (regles.data ?? [])
    .filter(({ nombre }) => nombre > 0)
    .sort(
      (a, b) =>
        GRAVITES[a.gravite].rang - GRAVITES[b.gravite].rang ||
        b.nombre - a.nombre,
    );
  const href = paths.administration.dataQuality.getHref();

  return (
    <Carte
      titre="Qualité des données"
      sousTitre={`30 derniers jours · ${
        corrige
          ? 'vous pouvez corriger'
          : 'lecture : le médecin et la saisie corrigent'
      }`}
      effectif={
        regles.data && {
          libelle: 'À corriger',
          valeur: touchees.reduce((somme, { nombre }) => somme + nombre, 0),
        }
      }
      requetes={[regles]}
      pied={{
        texte:
          touchees.length > LIGNES
            ? `${touchees.length - LIGNES} autre${touchees.length > LIGNES + 1 ? 's' : ''} signalement${touchees.length > LIGNES + 1 ? 's' : ''}`
            : 'Détail par règle et par dossier',
        lien: 'Ouvrir la qualité des données',
        href,
      }}
    >
      {regles.isPending ? (
        <p role="status" className="text-[13px] text-muted-foreground">
          Chargement des signalements…
        </p>
      ) : (
        regles.data &&
        (touchees.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">
            Aucun signalement sur cette période.
          </p>
        ) : (
          <ul className="grid gap-x-6 md:grid-cols-2">
            {touchees
              .slice(0, LIGNES)
              .map(({ code, libelle, gravite, nombre }) => (
                <li key={code} className="border-t border-border">
                  <Link
                    href={href}
                    className="cible flex items-center gap-3 py-2 text-[13px] hover:underline"
                  >
                    <span className="w-10 text-right font-semibold tabular-nums">
                      {nombre}
                    </span>{' '}
                    <span className="min-w-0 flex-1">{libelle}</span>{' '}
                    <Badge variant={GRAVITES[gravite].ton}>
                      {GRAVITES[gravite].mot}
                    </Badge>
                  </Link>
                </li>
              ))}
          </ul>
        ))
      )}
    </Carte>
  );
}
