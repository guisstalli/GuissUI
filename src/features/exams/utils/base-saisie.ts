import type { Valeurs } from './fusion-saisie';

/** Dernières valeurs connues du serveur, par bloc. */
export type BaseSaisie = Record<string, Valeurs>;

const bases = new WeakMap<object, () => BaseSaisie>();

/** Rattache à un formulaire d'examen ce que le serveur sait déjà de lui. */
export function rattacherBase(control: object, lire: () => BaseSaisie): void {
  bases.set(control, lire);
}

export const baseDe = (control: object): BaseSaisie =>
  bases.get(control)?.() ?? {};
