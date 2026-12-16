/**
 * Bornes de la sphère de rétinoscopie (standard et cycloplégique), en dioptries.
 *
 * Décision PRE-3 (16/12, à confirmer par la Pre) : −20 / +15 D. La sphère
 * PRESCRITE (réfraction subjective) reste bornée à ±30 D : ce n'est pas la même
 * mesure et elle n'est pas concernée.
 *
 * Côté serveur, ces bornes vivent dans le registre de réglages
 * (`apps/reglages/catalogue.py`), modifiables sans déploiement. Le registre n'est
 * lisible que par l'administration (`access.administration`) : un technicien ou
 * un médecin ne peut pas l'interroger. Tant que l'API n'expose pas ces deux
 * valeurs à tout utilisateur de la saisie, l'écran en garde une copie ICI, en
 * un seul endroit ; le serveur reste l'autorité et refuse tout dépassement.
 */
export const RETINOSCOPIE_SPHERE_MIN = -20;
export const RETINOSCOPIE_SPHERE_MAX = 15;

export const MESSAGE_BORNES_RETINOSCOPIE = `La sphère de rétinoscopie doit être comprise entre ${RETINOSCOPIE_SPHERE_MIN} et +${RETINOSCOPIE_SPHERE_MAX} D`;
