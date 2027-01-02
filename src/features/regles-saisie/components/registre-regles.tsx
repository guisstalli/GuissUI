'use client';

import { ChevronRight } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';

import type { RegleSaisie, StatutRegle } from '../api/get-regles';

const ETATS = {
  validee: { libelle: 'Validée', variant: 'succes' },
  a_valider: { libelle: 'À valider', variant: 'alerte' },
  produit: { libelle: "Décision de l'outil", variant: 'neutre' },
} as const;

const TUILES: { statut?: StatutRegle; libelle: string }[] = [
  { libelle: 'Toutes les règles' },
  { statut: 'validee', libelle: 'Validées' },
  { statut: 'a_valider', libelle: 'À valider' },
  { statut: 'produit', libelle: "Décisions de l'outil" },
];

const enFrancais = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split('-').reverse().join('/') : date;

const quiADecide = ({ source, date_validation }: RegleSaisie) =>
  source
    ? [source, enFrancais(date_validation)].filter(Boolean).join(', ')
    : 'Sans validation clinique';

/** Registre en lecture seule : ce que chaque règle impose, et qui l'a décidé. */
export function RegistreRegles({ regles }: { regles: RegleSaisie[] }) {
  const [statut, setStatut] = useState<StatutRegle>();
  const compter = (voulu?: StatutRegle) =>
    regles.filter((regle) => !voulu || regle.statut === voulu).length;
  const lignes = regles.filter((regle) => !statut || regle.statut === statut);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {TUILES.map((tuile) => (
          <Chiffre
            key={tuile.libelle}
            libelle={tuile.libelle}
            valeur={compter(tuile.statut)}
            ton={tuile.statut === 'a_valider' ? 'surveiller' : 'neutre'}
            actif={statut === tuile.statut}
            onClick={() => setStatut(tuile.statut)}
          />
        ))}
      </div>
      <section
        aria-labelledby="regles"
        className="rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        <h2 id="regles" className="text-sm font-semibold">
          {TUILES.find((tuile) => tuile.statut === statut)?.libelle}
        </h2>
        <p className="mb-2 text-xs text-muted-foreground">
          {compter('a_valider')} règle{compter('a_valider') > 1 ? 's' : ''} sur{' '}
          {regles.length} s&apos;applique{compter('a_valider') > 1 ? 'nt' : ''}{' '}
          sans validation clinique. Cliquez sur une règle pour la lire.
        </p>
        {lignes.length === 0 ? (
          <EtatVide
            action={
              statut && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStatut(undefined)}
                >
                  Tout afficher
                </Button>
              )
            }
          >
            Aucune règle dans cet état.
          </EtatVide>
        ) : (
          <ul className="divide-y divide-border">
            {lignes.map((regle) => (
              <li key={regle.code}>
                <details className="group text-sm">
                  <summary className="grid cursor-pointer list-none grid-cols-[1rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 rounded py-3 hover:bg-surface-muted md:grid-cols-[1rem_9rem_minmax(0,1fr)_9rem_12rem] [&::-webkit-details-marker]:hidden">
                    <ChevronRight
                      aria-hidden="true"
                      className="mt-0.5 size-4 text-muted-foreground transition-transform group-open:rotate-90"
                    />
                    <span className="text-text-secondary">{regle.domaine}</span>
                    <span className="order-last col-span-2 col-start-2 line-clamp-1 font-medium group-open:line-clamp-none md:order-none md:col-span-1 md:col-start-auto">
                      {regle.regle}
                    </span>
                    <span>
                      <Badge variant={ETATS[regle.statut].variant}>
                        {ETATS[regle.statut].libelle}
                      </Badge>
                    </span>
                    <span className="order-last col-span-2 col-start-2 text-[13px] text-text-secondary md:col-span-1 md:col-start-auto">
                      {regle.statut === 'produit' && !regle.source
                        ? "L'équipe de l'outil"
                        : quiADecide(regle)}
                    </span>
                  </summary>
                  <p className="pb-3 pl-7 text-[13px] text-muted-foreground">
                    {regle.incident
                      ? `À l'origine : ${regle.incident}`
                      : "L'origine de cette règle n'est pas notée."}
                  </p>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
