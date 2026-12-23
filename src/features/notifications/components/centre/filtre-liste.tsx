import { useId } from 'react';

type FiltreListeProps = {
  libelle: string;
  tous: string;
  choix: { valeur: string; libelle: string }[];
  valeur: string;
  onChange: (valeur: string) => void;
};

export function FiltreListe({
  libelle,
  tous,
  choix,
  valeur,
  onChange,
}: FiltreListeProps) {
  const id = useId();
  return (
    <div className="flex w-full flex-col gap-1.5 sm:w-64">
      <label htmlFor={id} className="text-[13px] font-medium">
        {libelle}
      </label>
      <select
        id={id}
        value={valeur}
        onChange={(evenement) => onChange(evenement.target.value)}
        className="h-10 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="">{tous}</option>
        {choix.map((option) => (
          <option key={option.valeur} value={option.valeur}>
            {option.libelle}
          </option>
        ))}
      </select>
    </div>
  );
}
