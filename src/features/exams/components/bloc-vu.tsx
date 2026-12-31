import { type ReactNode, useEffect } from 'react';

interface BlocVuProps {
  /** Constante du module : une liste recréée à chaque rendu relancerait l'effet. */
  blocs: readonly string[];
  onVu: (bloc: string) => void;
  children: ReactNode;
}

/** Signale que ces blocs de l'examen ont été affichés à l'utilisateur. */
export function BlocVu({ blocs, onVu, children }: BlocVuProps) {
  useEffect(() => {
    blocs.forEach(onVu);
  }, [blocs, onVu]);

  return <>{children}</>;
}
