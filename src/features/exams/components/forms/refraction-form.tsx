'use client';

import { ChevronRight } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { FormField } from '@/components/ui/form';
import { QuestionOuiNon } from '@/components/ui/segments/question-oui-non';
import { cn } from '@/lib/utils';

import { useBornesSaisie } from '../../api/regles-saisie';
import {
  avisAnisometropie,
  avisMyopie,
  noteDioptries,
} from '../../utils/avis-refraction';

import { AcuiteChamp, YEUX } from './acuite-champ';
import { ecrireAcuite } from './echelle-monoyer';
import { MesureChamp } from './mesure-champ';

interface RefractionFormProps {
  namePrefix?: string;
  /** Bloc de l'acuité, où s'enregistre aussi l'acuité avec la nouvelle correction. */
  prefixeAcuite?: string;
  /** Chez l'enfant, une myopie peut venir de l'accommodation : l'avis le dit. */
  enfant?: boolean;
  /** Bloque les champs, jamais le bouton qui ouvre la rétinoscopie. */
  lectureSeule?: boolean;
}

type Valeurs = Record<string, unknown>;

const DEUX_YEUX = YEUX.filter(({ cle }) => cle !== 'odg') as ReadonlyArray<{
  cle: 'od' | 'og';
  libelle: string;
}>;

const PRESCRIPTION = [
  ...(['od', 'og'] as const).flatMap((oeil) =>
    ['sphere', 'cylinder', 'axis', 'visual_acuity'].map(
      (mesure) => `${oeil}_${mesure}_avec_correction`,
    ),
  ),
  'odg_visual_acuity_avec_correction',
  'addition_od',
  'addition_og',
];
const ACUITES_PRESCRITES = YEUX.map(({ cle }) => `avac_${cle}_prescrite`);

const RETINOSCOPIE = [
  { cle: 'retino', libelle: 'Sans cycloplégie' },
  { cle: 'cyclo', libelle: 'Avec cycloplégie' },
] as const;
const MESURES_RETINOSCOPIE = RETINOSCOPIE.flatMap(({ cle }) =>
  ['focale_h', 'focale_v', 'axe'].map((mesure) => `${cle}_${mesure}`),
);

const renseigne = (valeurs: Valeurs, champs: readonly string[]): boolean =>
  champs.some((champ) => typeof valeurs[champ] === 'number');

function Groupe({ titre, children }: { titre: string; children: ReactNode }) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="space-y-4 border-t border-border pt-4"
    >
      <h3 id={id} className="text-base font-semibold text-foreground">
        {titre}
      </h3>
      {children}
    </div>
  );
}

const RANG_MESUREE =
  'grid gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-[112px_repeat(3,minmax(0,1fr))_minmax(0,1.2fr)]';
const RANG_PRESCRITE =
  'grid gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-[112px_repeat(3,minmax(0,1fr))]';

function EnTetes({ acuite }: { acuite?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        acuite ? RANG_MESUREE : RANG_PRESCRITE,
        'text-sm font-medium max-lg:hidden',
      )}
    >
      <span />
      <span>Sphère (D)</span>
      <span>Cylindre (D)</span>
      <span>Axe (°)</span>
      {acuite && <span>Acuité avec cette réfraction</span>}
    </div>
  );
}

/** Sphère, cylindre et axe d'un œil, mesurés ou prescrits. */
function Mesures({
  prefix,
  oeil,
  libelle,
  suffixe = '',
  valeurs,
  avisSphere,
  avisCylindre,
}: {
  prefix: string;
  oeil: 'od' | 'og';
  libelle: string;
  suffixe?: '' | '_avec_correction';
  valeurs: Valeurs;
  avisSphere?: string | null;
  avisCylindre?: string | null;
}) {
  const nom = (mesure: string) =>
    `${libelle}, ${mesure}${suffixe && ' prescrit'}${suffixe && mesure === 'sphère' ? 'e' : ''}`;
  const sphere = `${oeil}_sphere${suffixe}`;
  const cylindre = `${oeil}_cylinder${suffixe}`;
  return (
    <>
      <span className="text-sm font-semibold sm:col-span-3 lg:col-span-1 lg:pt-2">
        {libelle}
      </span>
      <MesureChamp
        enTete
        signe
        name={prefix + sphere}
        nom={nom('sphère')}
        libelle="Sphère (D)"
        avis={avisSphere}
        note={noteDioptries(valeurs[sphere], 'sphere')}
      />
      <MesureChamp
        enTete
        signe
        name={prefix + cylindre}
        nom={nom('cylindre')}
        libelle="Cylindre (D)"
        avis={avisCylindre}
        note={noteDioptries(valeurs[cylindre], 'cylindre')}
      />
      <MesureChamp
        enTete
        name={`${prefix}${oeil}_axis${suffixe}`}
        nom={nom('axe')}
        libelle="Axe (°)"
      />
    </>
  );
}

/**
 * Réfraction, commune à l'adulte et à l'enfant : mesurée œil par œil, puis la
 * correction prescrite si la réponse est « Oui ». L'acuité avec la nouvelle
 * correction se lit une fois et s'enregistre aux deux endroits de l'API.
 */
export function RefractionForm({
  namePrefix = '',
  prefixeAcuite = 'visualAcuity',
  enfant = false,
  lectureSeule = false,
}: RefractionFormProps) {
  const form = useFormContext();
  // Tient à jour les bornes lues par les règles de saisie.
  useBornesSaisie();
  const prefix = namePrefix ? `${namePrefix}.` : '';
  const prefixAcuite = `${prefixeAcuite}.`;
  const valeurs = (useWatch({
    control: form.control,
    ...(namePrefix && { name: namePrefix }),
  }) ?? {}) as Valeurs;
  const acuite = (useWatch({ control: form.control, name: prefixeAcuite }) ??
    {}) as Valeurs;

  // Un dossier ancien peut porter une prescription sans la réponse : on la montre.
  const prescrite =
    valeurs.correction === true ||
    renseigne(valeurs, PRESCRIPTION) ||
    renseigne(acuite, ACUITES_PRESCRITES);

  // Les valeurs arrivent après le premier affichage : le bloc s'ouvre à la
  // première mesure connue, puis seule la personne l'ouvre ou le ferme.
  const retinoRenseignee = renseigne(valeurs, MESURES_RETINOSCOPIE);
  const [retinoOuverte, setRetinoOuverte] = useState<boolean | null>(null);
  if (retinoOuverte === null && retinoRenseignee) setRetinoOuverte(true);

  const repondre = (oui: boolean | null) => {
    if (oui === true) return;
    // On ne fait que retirer le « oui » qu'une acuité lue y avait mis.
    if (acuite.correction === true) {
      form.setValue(`${prefixAcuite}correction`, oui);
    }
    PRESCRIPTION.forEach((champ) => form.setValue(prefix + champ, null));
    ACUITES_PRESCRITES.forEach((champ) =>
      form.setValue(prefixAcuite + champ, null),
    );
  };

  /** Copie dans la réfraction ce qui vient d'être lu dans l'acuité. */
  const copierAcuite = (oeil: string, valeur: number | null) => {
    const copie = `${prefix}${oeil}_visual_acuity_avec_correction`;
    form.setValue(copie, valeur);
    form.clearErrors(copie);
    // L'API vide ces acuités sans un « oui », et avec lui exige les trois :
    // il suit donc ce qui est lu, pas la prescription du verre.
    const lues = YEUX.some(
      ({ cle }) =>
        typeof (cle === oeil ? valeur : acuite[`avac_${cle}_prescrite`]) ===
        'number',
    );
    form.setValue(`${prefixAcuite}correction`, lues ? true : null);
  };

  const avisCopie = (oeil: string): string | null => {
    const copie = valeurs[`${oeil}_visual_acuity_avec_correction`];
    const lue = acuite[`avac_${oeil}_prescrite`] ?? null;
    return typeof copie === 'number' && copie !== lue
      ? `Enregistrée avec la réfraction : ${ecrireAcuite(copie)}. Choisissez la ligne lue pour n'en garder qu'une.`
      : null;
  };

  return (
    <section className="space-y-4">
      <fieldset disabled={lectureSeule} className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Réfraction
            </h2>
            <p className="text-sm text-muted-foreground">
              Œil par œil, en dioptries
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span aria-hidden="true" className="text-sm font-semibold">
              Nouvelle correction prescrite aujourd’hui&nbsp;?
            </span>
            <FormField
              control={form.control}
              name={`${prefix}correction`}
              render={({ field }) => (
                <QuestionOuiNon
                  libelle="Nouvelle correction prescrite aujourd’hui ?"
                  valeur={field.value}
                  onChange={(oui) => {
                    field.onChange(oui);
                    repondre(oui);
                  }}
                />
              )}
            />
          </div>
        </div>

        <Groupe titre="Réfraction mesurée">
          <EnTetes acuite />
          {DEUX_YEUX.map(({ cle, libelle }) => (
            <div key={cle} className={RANG_MESUREE}>
              <Mesures
                prefix={prefix}
                oeil={cle}
                libelle={libelle}
                valeurs={valeurs}
                avisSphere={avisMyopie(valeurs, acuite, cle, enfant)}
                avisCylindre={cle === 'og' ? avisAnisometropie(valeurs) : null}
              />
              <div className="sm:col-span-3 lg:col-span-1">
                <AcuiteChamp
                  name={`${prefix}${cle}_visual_acuity`}
                  oeil={libelle}
                  groupe="Acuité avec cette réfraction"
                />
              </div>
            </div>
          ))}
          <div className={RANG_MESUREE}>
            <span className="text-sm font-semibold sm:col-span-3 lg:col-span-1 lg:pt-2">
              Les deux yeux (ODG)
            </span>
            <MesureChamp
              name={`${prefix}dp`}
              nom="Distance pupillaire (mm)"
              libelle="Distance pupillaire (mm)"
              className="sm:col-span-3"
            />
            <div className="sm:col-span-3 lg:col-span-1">
              <AcuiteChamp
                name={`${prefix}odg_visual_acuity`}
                oeil="Les deux yeux (ODG)"
                groupe="Acuité avec cette réfraction"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span aria-hidden="true" className="text-sm font-medium">
              Réfraction faite sous cycloplégie
            </span>
            <FormField
              control={form.control}
              name={`${prefix}cycloplegie`}
              render={({ field }) => (
                <QuestionOuiNon
                  libelle="Réfraction faite sous cycloplégie"
                  nonRenseigne
                  valeur={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
        </Groupe>

        {prescrite && (
          <>
            <Groupe titre="Correction prescrite">
              <EnTetes />
              {DEUX_YEUX.map(({ cle, libelle }) => (
                <div key={cle} className={RANG_PRESCRITE}>
                  <Mesures
                    prefix={prefix}
                    oeil={cle}
                    libelle={libelle}
                    suffixe="_avec_correction"
                    valeurs={valeurs}
                  />
                </div>
              ))}
              <div className={RANG_PRESCRITE}>
                <span className="text-sm font-medium sm:col-span-3 lg:col-span-1 lg:pt-8">
                  Addition
                </span>
                <MesureChamp
                  name={`${prefix}addition_od`}
                  nom="Addition OD (D)"
                  libelle="OD (D)"
                />
                <MesureChamp
                  name={`${prefix}addition_og`}
                  nom="Addition OG (D)"
                  libelle="OG (D)"
                />
              </div>
            </Groupe>

            <Groupe titre="Acuité avec la nouvelle correction">
              <div className="grid items-start gap-4 md:grid-cols-3">
                {YEUX.map(({ cle, libelle }) => (
                  <AcuiteChamp
                    key={cle}
                    name={`${prefixAcuite}avac_${cle}_prescrite`}
                    nameCopie={`${prefix}${cle}_visual_acuity_avec_correction`}
                    oeil={libelle}
                    groupe="Acuité avec la nouvelle correction"
                    avis={avisCopie(cle)}
                    onPoser={(valeur) => copierAcuite(cle, valeur)}
                  />
                ))}
              </div>
            </Groupe>
          </>
        )}
      </fieldset>

      <Collapsible
        open={retinoOuverte === true}
        onOpenChange={setRetinoOuverte}
        className="space-y-3 border-t border-border pt-4"
      >
        <CollapsibleTrigger className="cible inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-surface-muted aria-expanded:border-info aria-expanded:bg-info-subtle">
          <ChevronRight
            aria-hidden="true"
            className={cn(
              'size-4 text-muted-foreground transition-transform motion-reduce:transition-none',
              retinoOuverte && 'rotate-90',
            )}
          />
          Rétinoscopie
          {retinoRenseignee && <Badge variant="succes">Renseigné</Badge>}
        </CollapsibleTrigger>
        <CollapsibleContent>
          <fieldset
            disabled={lectureSeule}
            aria-label="Rétinoscopie"
            className="min-w-0 space-y-4 rounded-lg border border-border p-4"
          >
            {RETINOSCOPIE.map(({ cle, libelle }) => (
              <div key={cle} className={RANG_PRESCRITE}>
                <span className="text-sm font-medium sm:col-span-3 lg:col-span-1 lg:pt-8">
                  {libelle}
                </span>
                <MesureChamp
                  signe
                  name={`${prefix}${cle}_focale_h`}
                  nom={`${libelle}, focale H (D)`}
                  libelle="Focale H (D)"
                />
                <MesureChamp
                  signe
                  name={`${prefix}${cle}_focale_v`}
                  nom={`${libelle}, focale V (D)`}
                  libelle="Focale V (D)"
                />
                <MesureChamp
                  name={`${prefix}${cle}_axe`}
                  nom={`${libelle}, axe H (°)`}
                  libelle="Axe H (°)"
                />
              </div>
            ))}
          </fieldset>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}
