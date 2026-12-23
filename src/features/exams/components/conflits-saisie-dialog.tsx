'use client';

import { useState } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/form/radio-group';

import type { ChoixConflit, ConflitChamp } from '../hooks/use-saisie-examen';
import {
  LIBELLES_BLOCS,
  libelleChamp,
  libelleValeur,
} from '../utils/blocs-examen';

interface ConflitsSaisieDialogProps {
  conflits: ConflitChamp[];
  onResoudre: (choix: Record<string, ChoixConflit>) => void;
}

/**
 * Champs modifiés ici ET par un autre utilisateur : on montre les deux valeurs
 * et on laisse choisir, partie par partie. Rien n'est perdu ni choisi d'office.
 */
export function ConflitsSaisieDialog({
  conflits,
  onResoudre,
}: ConflitsSaisieDialogProps) {
  const [choix, setChoix] = useState<Record<string, ChoixConflit>>({});
  const blocs = Array.from(new Set(conflits.map(({ bloc }) => bloc)));
  const complet = blocs.every((bloc) => choix[bloc]);

  return (
    <AlertDialog open={conflits.length > 0}>
      <AlertDialogContent className="max-h-[85vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>
            Cet examen a été modifié par quelqu&apos;un d&apos;autre
          </AlertDialogTitle>
          <AlertDialogDescription>
            Ces champs ont changé sur le serveur pendant votre saisie. Votre
            saisie n&apos;est pas encore enregistrée : choisissez ce qu&apos;il
            faut garder, puis enregistrez.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          {blocs.map((bloc) => (
            <fieldset
              key={bloc}
              className="space-y-3 rounded-md border border-border p-3"
            >
              <legend className="px-1 text-sm font-medium">
                {LIBELLES_BLOCS[bloc] ?? bloc}
              </legend>
              <ul className="space-y-2 text-sm">
                {conflits
                  .filter((conflit) => conflit.bloc === bloc)
                  .map(({ champ, mien, serveur }) => (
                    <li key={champ}>
                      <span className="font-medium">{libelleChamp(champ)}</span>
                      <span className="block text-muted-foreground">
                        Votre saisie : {libelleValeur(mien)}
                      </span>
                      <span className="block text-muted-foreground">
                        Version enregistrée : {libelleValeur(serveur)}
                      </span>
                    </li>
                  ))}
              </ul>
              <RadioGroup
                aria-label={`Valeurs à garder — ${LIBELLES_BLOCS[bloc] ?? bloc}`}
                value={choix[bloc] ?? ''}
                onValueChange={(valeur) =>
                  setChoix((prev) => ({
                    ...prev,
                    [bloc]: valeur as ChoixConflit,
                  }))
                }
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="mien" id={`${bloc}-mien`} />
                  <label htmlFor={`${bloc}-mien`} className="text-sm">
                    Garder ma saisie
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="serveur" id={`${bloc}-serveur`} />
                  <label htmlFor={`${bloc}-serveur`} className="text-sm">
                    Prendre la version enregistrée
                  </label>
                </div>
              </RadioGroup>
            </fieldset>
          ))}
        </div>

        <AlertDialogFooter>
          <AlertDialogAction
            disabled={!complet}
            onClick={() => {
              onResoudre(choix);
              setChoix({});
            }}
          >
            Appliquer ces choix
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
