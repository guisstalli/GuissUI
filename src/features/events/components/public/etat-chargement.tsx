import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

import { paths } from '@/config/paths';

interface EtatChargementProps {
  /** Erreur de lecture, ou rien tant que la journée se charge. */
  erreur?: unknown;
  onReessayer: () => void;
}

const estIntrouvable = (erreur: unknown) =>
  (erreur as { status?: number } | null)?.status === 404;

/** Ce que montre une page de journée quand la journée n'est pas (encore) là. */
export function EtatChargement({ erreur, onReessayer }: EtatChargementProps) {
  if (!erreur) {
    return (
      <div
        className="colonnes pt-5"
        role="status"
        aria-label="Chargement de la journée"
      >
        <div
          className="attente aspect-[4/5]"
          style={{ flex: '0 1 440px', minWidth: 'min(100%, 300px)' }}
        />
        <div className="attente h-72" style={{ flex: '1 1 480px' }} />
      </div>
    );
  }
  const introuvable = estIntrouvable(erreur);
  return (
    <div className="pile pt-5" role="alert">
      <h1 className="se titre-page">
        {introuvable ? 'Journée introuvable' : 'La journée ne s’affiche pas'}
      </h1>
      <p className="mu">
        {introuvable
          ? 'Elle n’existe pas, ou elle n’est plus publiée.'
          : 'Vérifiez votre connexion, puis réessayez.'}
      </p>
      {introuvable ? (
        <Link className="bt" href={paths.events.publicList.getHref()}>
          Voir les journées
        </Link>
      ) : (
        <button type="button" className="bt" onClick={onReessayer}>
          Réessayer
        </button>
      )}
    </div>
  );
}

export function LienRetour({ href, texte }: { href: string; texte: string }) {
  return (
    <Link className="ln hors-impression" href={href}>
      <ChevronLeft size={18} aria-hidden="true" />
      {texte}
    </Link>
  );
}
