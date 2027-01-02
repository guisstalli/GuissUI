import { Button } from '@/components/ui/button';

interface PiedPagesProps {
  /** Page affichée, à partir de 1. */
  page: number;
  pages: number;
  onPrecedent: () => void;
  onSuivant: () => void;
  /** Une page se charge : on ne saute pas par-dessus. */
  enCours?: boolean;
}

/** Pied d'un tableau paginé. Rien s'il n'y a qu'une page. */
export function PiedPages({
  page,
  pages,
  onPrecedent,
  onSuivant,
  enCours = false,
}: PiedPagesProps) {
  if (pages <= 1) return null;
  return (
    <nav
      aria-label="Pages"
      className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-surface-subtle px-4 py-2.5 text-[13px] text-muted-foreground"
    >
      <span className="mr-1 tabular-nums" aria-live="polite">
        Page {page} sur {pages}
      </span>
      <Button
        variant="outline"
        onClick={onPrecedent}
        disabled={page <= 1 || enCours}
      >
        Précédent
      </Button>
      <Button
        variant="outline"
        onClick={onSuivant}
        disabled={page >= pages || enCours}
      >
        Suivant
      </Button>
    </nav>
  );
}
