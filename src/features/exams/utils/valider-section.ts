import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

/**
 * Valide les champs d'une section AVANT de l'enregistrer.
 *
 * POURQUOI — les écrans d'examen lisent leurs valeurs avec `getValues()` et
 * appellent l'API directement. `zodResolver` ne s'exécutant qu'à la soumission,
 * qui n'a jamais lieu ici, AUCUNE règle du formulaire ne s'appliquait : un
 * cylindre hors bornes ou un nystagmus sans œil affecté partaient au serveur,
 * qui les refusait (Sentry GUISSAPI-17, GUISSAPI-N, prod 17/09/2026).
 *
 * La validation reste LIMITÉE à la section enregistrée : un examen se remplit
 * en plusieurs fois, et une plainte incomplète ne doit pas empêcher de
 * sauvegarder la réfraction.
 */
export async function validerSection<T extends FieldValues>(
  form: UseFormReturn<T>,
  champs: Path<T>[],
  signaler: (message: string) => void,
): Promise<boolean> {
  const valide = await form.trigger(champs);
  if (valide) return true;

  // `form.formState.errors` est un proxy qui ne se remplit que pour un
  // composant ABONNÉ au rendu : vide depuis un gestionnaire de clic.
  // Depuis react-hook-form 7.93, `trigger()` ne conserve plus non plus les
  // erreurs imbriquées d'un champ NON enregistré (ces écrans lisent
  // `getValues()`). On relit donc les messages en réexécutant le résolveur du
  // formulaire sur les valeurs courantes ; l'état interne reste le repli.
  const erreurs =
    (await erreursDuResolveur(form, champs)) ??
    (form.control as unknown as { _formState?: { errors?: unknown } })
      ._formState?.errors ??
    form.formState.errors;

  signaler(premierMessage(erreurs, champs));
  return false;
}

/** Premier message d'erreur de la section, pour dire QUOI corriger. */
function premierMessage(erreurs: unknown, champs: string[]): string {
  const parDefaut = 'Certains champs ne respectent pas les règles de saisie.';
  const trouve = (noeud: unknown): string | null => {
    if (!noeud || typeof noeud !== 'object') return null;
    const message = (noeud as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message;
    for (const valeur of Object.values(noeud as Record<string, unknown>)) {
      const trouvee = trouve(valeur);
      if (trouvee) return trouvee;
    }
    return null;
  };

  for (const champ of champs) {
    const message = trouve((erreurs as Record<string, unknown>)?.[champ]);
    if (message) return message;
  }
  return parDefaut;
}

type Resolveur = (
  valeurs: unknown,
  contexte: unknown,
  options: { names: string[]; fields: unknown; criteriaMode?: string },
) => Promise<{ errors?: unknown }>;

async function erreursDuResolveur<T extends FieldValues>(
  form: UseFormReturn<T>,
  champs: string[],
): Promise<unknown> {
  const options = (
    form.control as unknown as {
      _options?: { resolver?: Resolveur; context?: unknown };
      _fields?: unknown;
    }
  )._options;
  if (!options?.resolver) return null;
  try {
    const { errors } = await options.resolver(
      form.getValues(),
      options.context,
      {
        names: champs,
        fields:
          (form.control as unknown as { _fields?: unknown })._fields ?? {},
        criteriaMode: 'firstError',
      },
    );
    return errors ?? null;
  } catch {
    return null;
  }
}
