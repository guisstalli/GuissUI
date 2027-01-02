import type { AuditedModel } from '../types/schemas';

/** Ce que porte chaque type d'objet du journal, avec son article. */
const OBJETS: Record<string, string> = {
  'depistage.site': 'un site',
  'depistage.patient': 'un patient',
  'depistage.antecedent': "les antécédents d'un patient",
  'depistage.examensadult': 'un examen adulte',
  'depistage.examenchild': 'un examen enfant',
  'depistage.technicalexamen': "les mesures d'un examen",
  'depistage.clinicalexamen': "la partie médicale d'un examen",
  'depistage.visualacuity': "l'acuité d'un examen",
  'depistage.refraction': "la réfraction d'un examen",
  'depistage.oculartension': "la tension d'un examen",
  'depistage.pachymetry': "la pachymétrie d'un examen",
  'depistage.visionbinoculaire': "la vision binoculaire d'un examen",
  'depistage.plaintes': "les plaintes d'un examen",
  'depistage.biomicroscopysegmentanterieur': "le segment antérieur d'un examen",
  'depistage.biomicroscopysegmentposterieur':
    "le segment postérieur d'un examen",
  'depistage.eyeside': "un œil d'un examen",
  'depistage.perimetry': "le champ visuel d'un examen",
  'depistage.conclusion': "la conclusion d'un examen",
  'depistage.examensupplementaire': 'un examen complémentaire',
  'depistage.ordonnance': 'une ordonnance',
  'depistage.medicament': 'un médicament',
  'depistage.ligneprescription': "une ligne d'ordonnance",
  'depistage.arbitragevaleur': 'un arbitrage de valeur',
  'driver.driver': 'un conducteur',
  'driver.driverexperience': "l'expérience d'un conducteur",
  'driver.driversignature': "la signature d'un conducteur",
  'users.baseuser': 'un compte',
  'users.profile': "le profil d'un compte",
  'users.capability': 'un droit',
  'users.permissiongroup': 'un groupe de droits',
  'billing.facture': 'une facture',
  'billing.lignefacture': 'une ligne de facture',
  'billing.paiement': 'un paiement',
  'billing.prestation': 'une prestation',
  'billing.billingpreferences': 'les réglages de facturation',
  'events.screeningevent': 'un événement',
  'appointments.rendezvous': 'un rendez-vous',
  'appointments.rendezvousreschedule': 'un report de rendez-vous',
  'appointments.rendezvousconfig': 'les réglages des rendez-vous',
  'appointments.reminderconfig': 'les réglages des rappels',
  'appointments.jourferme': 'un jour fermé',
  'ai_reports.reportrequest': 'une demande de rapport IA',
  'ai_reports.generatedreport': 'un rapport IA',
  'ai_reports.conversation': "une conversation avec l'assistant",
};

/** Le libellé du serveur sert pour un type que l'écran ne connaît pas. */
export const objetEnClair = (
  app_label: string,
  model: string,
  libelle: string,
): string => OBJETS[`${app_label}.${model}`] ?? `« ${libelle} »`;

/** Codes de l'API, et le verbe de la phrase. */
export const ACTIONS = [
  { code: 0, cle: 'create', verbe: 'a créé' },
  { code: 1, cle: 'update', verbe: 'a modifié' },
  { code: 2, cle: 'delete', verbe: 'a supprimé' },
  { code: 3, cle: 'access', verbe: 'a consulté' },
] as const;

export const verbeDe = (action: string): string =>
  ACTIONS.find(({ cle }) => cle === action.toLowerCase())?.verbe ??
  `a fait « ${action} » sur`;

export type FiltreModification =
  | { action: number }
  | { app_label: string; model: string };

/** Ce qu'on peut chercher : une action, ou un type d'objet présent au journal. */
export const sujetsDesModifications = (
  modeles: AuditedModel[],
): { libelle: string; filtre: FiltreModification }[] => [
  ...ACTIONS.map(({ code, verbe }) => ({
    libelle: verbe,
    filtre: { action: code },
  })),
  ...modeles.map(({ app_label, model, label }) => ({
    libelle: objetEnClair(app_label, model, label),
    filtre: { app_label, model },
  })),
];
