'use client';

import type { Secours } from '../../types/regles';

type SecoursCarteProps = {
  secours: Secours;
  onChange: (modification: Partial<Secours>) => void;
};

const CHOIX: { cle: keyof Secours; libelle: string }[] = [
  {
    cle: 'essayer_email',
    libelle: 'Essayer l’e-mail quand la personne en a un',
  },
  {
    cle: 'liste_appels',
    libelle: 'Mettre la personne dans la liste « À appeler »',
  },
];

export function SecoursCarte({ secours, onChange }: SecoursCarteProps) {
  return (
    <fieldset className="rounded-xl border bg-card p-6">
      <legend className="float-left mb-2 w-full text-base font-semibold">
        Si le message n’arrive pas
      </legend>
      <div className="clear-both flex flex-col">
        {CHOIX.map(({ cle, libelle }) => (
          <label
            key={cle}
            className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
          >
            <input
              type="checkbox"
              className="size-6 shrink-0 accent-primary"
              checked={secours[cle]}
              onChange={(evenement) =>
                onChange({ [cle]: evenement.target.checked })
              }
            />
            {libelle}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
