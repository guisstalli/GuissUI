'use client';

import { ChevronRight, Search } from 'lucide-react';
import { useId, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { hasCapability, useMyCapabilities } from '@/lib/capabilities';
import { cn } from '@/lib/utils';

import { useReglages } from '../api/get-reglages';
import type { Reglage } from '../types';
import { aConfirmer } from '../utils/familles';
import {
  afficher,
  droitDe,
  type Famille,
  nomDe,
  ranger,
} from '../utils/valeurs';

import { ModifierReglage } from './modifier-reglage';

const compter = (nombre: number, mot: string) =>
  `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;

/** Tous les réglages du serveur, par famille. Une seule modification à la fois. */
export function RegistreReglages() {
  const { data, isPending, isFetching, refetch } = useReglages();
  const [recherche, setRecherche] = useState('');
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [edite, setEdite] = useState<string | null>(null);

  if (isPending) {
    return (
      <div role="status" className="grid gap-3 lg:grid-cols-2">
        <span className="sr-only">Chargement des réglages</span>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <Skeleton key={n} className="h-14 rounded-xl" />
        ))}
      </div>
    );
  }
  if (!data) {
    return (
      <Bandeau
        ton="anormal"
        action={
          <Button
            variant="outline"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            Réessayer
          </Button>
        }
      >
        Les réglages n&apos;ont pas pu être chargés.
      </Bandeau>
    );
  }

  const cherche = recherche.trim() !== '';
  const familles = ranger(data.metier, recherche);
  const total = familles.reduce((n, { reglages }) => n + reglages.length, 0);
  const moitie = Math.ceil(familles.length / 2);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-96">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            autoComplete="off"
            aria-label="Trouver un réglage"
            placeholder="Trouver un réglage (nom ou clé)"
            className="pl-8"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>
        <p role="status" className="text-[13px] text-muted-foreground">
          {cherche
            ? `${compter(total, 'réglage')} trouvé${total > 1 ? 's' : ''}`
            : `${compter(total, 'réglage')} en ${compter(familles.length, 'famille')}`}
        </p>
      </div>

      {familles.length === 0 ? (
        <EtatVide icone={Search}>
          Aucun réglage ne correspond à « {recherche.trim()} ».
        </EtatVide>
      ) : (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          {[familles.slice(0, moitie), familles.slice(moitie)].map(
            (colonne, i) => (
              <div key={i} className="space-y-3">
                {colonne.map((famille) => (
                  <BlocFamille
                    key={famille.nom}
                    famille={famille}
                    registre={data.metier}
                    // Une recherche montre ce qu'elle trouve.
                    ouvert={cherche || ouverte === famille.nom}
                    edite={edite}
                    onEditer={setEdite}
                    onBasculer={() => {
                      setRecherche('');
                      setEdite(null);
                      setOuverte(ouverte === famille.nom ? null : famille.nom);
                    }}
                  />
                ))}
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}

interface BlocFamilleProps {
  famille: Famille;
  registre: readonly Reglage[];
  ouvert: boolean;
  edite: string | null;
  onEditer: (cle: string | null) => void;
  onBasculer: () => void;
}

function BlocFamille({
  famille: { nom, reglages },
  registre,
  ouvert,
  edite,
  onEditer,
  onBasculer,
}: BlocFamilleProps) {
  const id = useId();
  const attente = reglages.filter(({ cle }) => aConfirmer(cle)).length;
  return (
    <section
      className={cn(
        'overflow-hidden rounded-xl border bg-card shadow-sm',
        ouvert ? 'border-border-strong' : 'border-border',
      )}
    >
      <h2>
        <button
          type="button"
          aria-expanded={ouvert}
          aria-controls={id}
          onClick={onBasculer}
          className="flex min-h-12 w-full items-center gap-2.5 px-4 py-2.5 text-left text-[15px] font-semibold"
        >
          <ChevronRight
            className={cn(
              'size-4 shrink-0 text-muted-foreground transition-transform',
              ouvert && 'rotate-90',
            )}
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1">{nom}</span>
          {attente > 0 && <Badge variant="alerte">{attente} à confirmer</Badge>}
          <Badge variant="neutre" className="tabular-nums">
            {reglages.length}
          </Badge>
        </button>
      </h2>
      {ouvert && (
        <div
          id={id}
          className="divide-y divide-border border-t border-border px-4"
        >
          {reglages.map((reglage) => (
            <Ligne
              key={reglage.cle}
              reglage={reglage}
              registre={registre}
              edite={edite === reglage.cle}
              onEditer={onEditer}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function Ligne({
  reglage,
  registre,
  edite,
  onEditer,
}: {
  reglage: Reglage;
  registre: readonly Reglage[];
  edite: boolean;
  onEditer: (cle: string | null) => void;
}) {
  const { data: capacites } = useMyCapabilities();
  const nom = nomDe(reglage);
  const droit = droitDe(reglage.cle);
  const modifiable = !droit || hasCapability(capacites, droit);

  return (
    <div className="py-2.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <div className="min-w-0 flex-1 basis-60">
          <span className="font-medium">{nom}</span>{' '}
          {aConfirmer(reglage.cle) && (
            <Badge variant="alerte">À confirmer</Badge>
          )}
          <span className="block break-all text-xs text-muted-foreground">
            {reglage.cle}
          </span>
        </div>
        {!edite && (
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="line-clamp-2 max-w-64 break-words text-right tabular-nums"
              title={afficher(reglage)}
            >
              {afficher(reglage)}
            </span>
            {modifiable ? (
              <Button
                variant="outline"
                aria-label={`Modifier : ${nom}`}
                onClick={() => onEditer(reglage.cle)}
              >
                Modifier
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">
                Lecture seule
              </span>
            )}
          </div>
        )}
      </div>
      {edite && (
        <ModifierReglage
          reglage={reglage}
          registre={registre}
          onFermer={() => onEditer(null)}
        />
      )}
    </div>
  );
}
