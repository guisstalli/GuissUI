import { useId, type ReactNode } from 'react';

interface SectionCompteProps {
  titre: string;
  aide?: string;
  children: ReactNode;
}

export function SectionCompte({ titre, aide, children }: SectionCompteProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div>
        <h3 id={id} className="text-base font-semibold">
          {titre}
        </h3>
        {aide && <p className="text-muted-foreground">{aide}</p>}
      </div>
      {children}
    </section>
  );
}
