'use client';

import { X } from 'lucide-react';
import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/use-debounce';

import { usePersonnes } from '../../api/get-personnes';
import type { Personne } from '../../types/regles';

type ChoixPersonnesProps = {
  personnes: Personne[];
  onChange: (personnes: Personne[]) => void;
};

function Resultats({
  recherche,
  choisies,
  onAjouter,
}: {
  recherche: string;
  choisies: Personne[];
  onAjouter: (personne: Personne) => void;
}) {
  const { data, isPending, refetch } = usePersonnes(recherche);

  if (isPending) {
    return (
      <p role="status" className="text-[13px] text-muted-foreground">
        Recherche…
      </p>
    );
  }
  if (!data) {
    return (
      <p role="alert" className="text-[13px] text-danger">
        La liste des personnes n’a pas pu être chargée.{' '}
        <button
          type="button"
          className="font-medium underline"
          onClick={() => void refetch()}
        >
          Réessayer
        </button>
      </p>
    );
  }
  const proposees = data.filter((p) => !choisies.some((c) => c.id === p.id));
  if (proposees.length === 0) {
    return (
      <p className="text-[13px] text-muted-foreground">
        Personne d’autre à ce nom.
      </p>
    );
  }
  return (
    <ul className="max-h-48 divide-y overflow-y-auto rounded-md border">
      {proposees.map((personne) => (
        <li key={personne.id}>
          <button
            type="button"
            className="min-h-10 w-full px-3 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
            onClick={() => onAjouter(personne)}
          >
            {personne.nom}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ChoixPersonnes({ personnes, onChange }: ChoixPersonnesProps) {
  const id = useId();
  const [saisie, setSaisie] = useState('');
  const recherche = useDebounce(saisie.trim());

  return (
    <div className="space-y-3">
      {personnes.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {personnes.map((personne) => (
            <li
              key={personne.id}
              className="inline-flex items-center gap-1 rounded-full border bg-card pl-3 text-sm"
            >
              {personne.nom}
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                aria-label={`Retirer ${personne.nom}`}
                onClick={() =>
                  onChange(personnes.filter((p) => p.id !== personne.id))
                }
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="space-y-1.5">
        <label htmlFor={id} className="text-[13px] font-medium">
          Ajouter une personne
        </label>
        <Input
          id={id}
          type="search"
          className="h-10"
          placeholder="Chercher un nom"
          autoComplete="off"
          value={saisie}
          onChange={(evenement) => setSaisie(evenement.target.value)}
        />
      </div>
      <Resultats
        recherche={recherche}
        choisies={personnes}
        onAjouter={(personne) => onChange([...personnes, personne])}
      />
    </div>
  );
}
