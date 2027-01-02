import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useId } from 'react';

import type { EtatRequete } from '@/app/tableau-de-bord/chiffre-charge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Requete = EtatRequete & { refetch: () => unknown };

interface CarteProps {
  titre: string;
  sousTitre: string;
  /** À droite du titre : « Actifs 7 sur 8 ». Absent tant qu'il manque. */
  effectif?: { libelle: string; valeur: ReactNode };
  /** Ce que lit la carte : une panne s'y dit, et se relance là. */
  requetes: ReadonlyArray<Requete>;
  pied?: { texte: string; lien: string; href: string };
  children: ReactNode;
  className?: string;
}

/** Carte de la vue d'ensemble : un titre, des lignes, un lien. */
export function Carte({
  titre,
  sousTitre,
  effectif,
  requetes,
  pied,
  children,
  className,
}: CarteProps) {
  const id = useId();
  const echecs = requetes.filter(({ isError }) => isError);
  return (
    <section
      aria-labelledby={id}
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-sm',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="text-sm font-semibold">
            {titre}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{sousTitre}</p>
        </div>
        {effectif && (
          <p className="shrink-0 text-right text-xs text-muted-foreground">
            {effectif.libelle}{' '}
            <strong className="block text-lg font-bold tabular-nums leading-6 text-foreground">
              {effectif.valeur}
            </strong>
          </p>
        )}
      </div>
      {children}
      {echecs.length > 0 && (
        <p role="alert" className="flex items-center gap-2 text-xs text-danger">
          Chiffre indisponible. Ce n&apos;est pas un zéro.
          <Button
            variant="outline"
            size="sm"
            onClick={() => echecs.forEach(({ refetch }) => refetch())}
          >
            Réessayer
          </Button>
        </p>
      )}
      {pied && (
        <Link
          href={pied.href}
          className="cible mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground"
        >
          {pied.texte}
          <strong className="inline-flex shrink-0 items-center gap-0.5 text-primary">
            {pied.lien}
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </strong>
        </Link>
      )}
    </section>
  );
}

interface LigneProps {
  libelle: string;
  sous?: string;
  requete: EtatRequete;
  valeur: ReactNode;
  /** Couleur ; le libellé dit déjà de quoi il s'agit. */
  ton?: 'neutre' | 'alerte' | 'danger' | 'succes';
  href?: string;
}

/** Une ligne « libellé, valeur ». Un chiffre qui manque n'est pas un zéro. */
export function Ligne({
  libelle,
  sous,
  requete,
  valeur,
  ton = 'neutre',
  href,
}: LigneProps) {
  const contenu = (
    <>
      <span className="min-w-0">
        {libelle}
        {sous && (
          <span className="block text-xs text-muted-foreground">{sous}</span>
        )}
      </span>{' '}
      {requete.isPending ? (
        <span className="text-muted-foreground">
          <span aria-hidden="true">…</span>
          <span className="sr-only">chargement</span>
        </span>
      ) : requete.isError ? (
        <span className="text-muted-foreground">Indisponible</span>
      ) : (
        <Badge variant={ton} className="tabular-nums">
          {valeur}
        </Badge>
      )}
    </>
  );
  const classe =
    'flex items-center justify-between gap-3 border-t border-border py-2 text-[13px] first:border-t-0';
  return href ? (
    <Link href={href} className={cn('cible hover:underline', classe)}>
      {contenu}
    </Link>
  ) : (
    <div className={classe}>{contenu}</div>
  );
}

/** Petites barres sans échelle : les valeurs sont écrites à côté. */
export function Barres({
  valeurs,
  className,
}: {
  valeurs: number[];
  className?: string;
}) {
  const max = Math.max(1, ...valeurs);
  return (
    <span aria-hidden="true" className={cn('flex items-end gap-1', className)}>
      {valeurs.map((valeur, rang) => (
        <span
          key={rang}
          className="min-h-0.5 flex-1 rounded-sm bg-primary"
          style={{ height: `${(valeur / max) * 100}%` }}
        />
      ))}
    </span>
  );
}
