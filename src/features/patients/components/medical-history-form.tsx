'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import dayjs from 'dayjs';
import { History, Loader2, Pencil } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import {
  type FieldPath,
  useForm,
  useFormContext,
  useWatch,
} from 'react-hook-form';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button/button';
import { ChampNombre } from '@/components/ui/champ-nombre/champ-nombre';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@/components/ui/form';
import { ICDSelector } from '@/components/ui/icd-selector/icd-selector';
import {
  PiedEcran,
  type RetourSaisie,
} from '@/components/ui/pied-ecran/pied-ecran';
import { Segments } from '@/components/ui/segments/segments';
import {
  useAntecedent,
  useUpdateAntecedent,
} from '@/features/patients/api/antecedent';
import {
  FAMILIAL_LABELS,
  TYPE_ADDICTION_LABELS,
} from '@/features/patients/types/schemas';
import { useGardeNavigation } from '@/hooks/use-garde-navigation';
import { cn } from '@/lib/utils';

import {
  medicalHistorySchema,
  type MedicalHistoryFormValues,
} from '../types/medical-history-schema';
import type { Antecedent } from '../types/types';
import { antecedentsDemandes } from '../utils/antecedents-demandes';
import {
  aDesDetails,
  ANTECEDENTS_VIERGES,
  ecrireAntecedents,
  lireAntecedents,
} from '../utils/valeurs-antecedents';

import { ResumeAntecedents } from './resume-antecedents';

type Question =
  | 'has_antecedents'
  | 'has_antecedents_medico_chirurgicaux'
  | 'has_pathologie_ophtalmologique'
  | 'uses_screen'
  | 'addiction';

/** Quitter « Oui » vide ce qui en dépend, comme l'API. */
const DETAILS: Record<Question, Partial<MedicalHistoryFormValues>> = {
  has_antecedents: {},
  has_antecedents_medico_chirurgicaux: { antecedents_medico_chirurgicaux: [] },
  has_pathologie_ophtalmologique: { pathologie_ophtalmologique: [] },
  uses_screen: { screen_time_hours_per_day: null },
  addiction: {
    type_addiction: [],
    autre_addiction_detail: null,
    tabagisme_detail: null,
  },
};

const OPTIONS = [
  { valeur: 'oui', libelle: 'Oui' },
  { valeur: 'non', libelle: 'Non' },
  { valeur: 'nr', libelle: 'Non renseigné' },
] as const;

interface BlocQuestionProps {
  question: Question;
  libelle: string;
  /** Réponses déjà données, « Non renseigné » compris. */
  repondues: ReadonlySet<Question>;
  onRepondre: (question: Question) => void;
  /** Un enregistrement a été demandé : on signale ce qui reste sans réponse. */
  signaler: boolean;
  children?: ReactNode;
}

/**
 * Une question et ses détails. Rien n'est choisi d'avance (C25) : « Non
 * renseigné » est une réponse que l'on donne, pas un état de départ.
 */
function BlocQuestion({
  question,
  libelle,
  repondues,
  onRepondre,
  signaler,
  children,
}: BlocQuestionProps) {
  const form = useFormContext<MedicalHistoryFormValues>();
  const valeur = useWatch({ control: form.control, name: question });
  const repondue = typeof valeur === 'boolean' || repondues.has(question);

  return (
    <div
      role="group"
      aria-label={libelle}
      className={cn(
        'rounded-xl border px-4 py-3',
        valeur === true ? 'border-primary' : 'border-border',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="text-sm font-medium text-foreground">{libelle}</span>
        <Segments
          libelle={libelle}
          usage="reponse"
          options={OPTIONS}
          valeur={
            valeur === true
              ? 'oui'
              : valeur === false
                ? 'non'
                : repondue
                  ? 'nr'
                  : null
          }
          onChange={(choix) => {
            onRepondre(question);
            form.setValue(question, choix === 'nr' ? null : choix === 'oui', {
              shouldDirty: true,
            });
            if (choix === 'oui') return;
            Object.entries(DETAILS[question]).forEach(([champ, vide]) =>
              form.setValue(
                champ as FieldPath<MedicalHistoryFormValues>,
                vide as never,
                { shouldDirty: true },
              ),
            );
            form.clearErrors(
              Object.keys(
                DETAILS[question],
              ) as FieldPath<MedicalHistoryFormValues>[],
            );
          }}
        />
      </div>
      {valeur === true && children && (
        <div className="mt-3 space-y-3 border-t border-border pt-3">
          {children}
        </div>
      )}
      {signaler && !repondue && (
        <p className="mt-2 text-xs font-medium text-warning">
          Sans réponse : à demander au prochain passage.
        </p>
      )}
    </div>
  );
}

function ListeCim({
  name,
  libelle,
}: {
  name: 'antecedents_medico_chirurgicaux' | 'pathologie_ophtalmologique';
  libelle: string;
}) {
  const form = useFormContext<MedicalHistoryFormValues>();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem>
          <ICDSelector
            excludeNoneAnswers
            label={libelle}
            placeholder="Rechercher une pathologie (CIM-11)…"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        </FormItem>
      )}
    />
  );
}

function Cases({
  name,
  libelle,
  choix,
  details,
}: {
  name: 'familial' | 'type_addiction';
  libelle: string;
  choix: Record<string, string>;
  /** Décocher vide la précision qui en dépend. */
  details: Record<string, FieldPath<MedicalHistoryFormValues>>;
}) {
  const form = useFormContext<MedicalHistoryFormValues>();
  const id = useId();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => {
        const coches = field.value as string[];
        return (
          <FormItem>
            <div
              role="group"
              aria-label={libelle}
              className="flex flex-wrap gap-x-4 gap-y-1"
            >
              {Object.entries(choix).map(([code, texte]) => (
                <label
                  key={code}
                  htmlFor={`${id}-${code}`}
                  className="cible inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm"
                >
                  <input
                    id={`${id}-${code}`}
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={coches.includes(code)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        field.onChange([...coches, code]);
                        return;
                      }
                      field.onChange(coches.filter((c) => c !== code));
                      const detail = details[code];
                      if (detail) {
                        form.setValue(detail, null as never);
                        form.clearErrors(detail);
                      }
                    }}
                  />
                  {texte}
                </label>
              ))}
            </div>
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}

function Precision({
  name,
  libelle,
  max,
  exemple,
}: {
  name: 'autre_familial_detail' | 'autre_addiction_detail' | 'tabagisme_detail';
  libelle: string;
  max: number;
  exemple?: string;
}) {
  const form = useFormContext<MedicalHistoryFormValues>();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="max-w-sm">
          <FormLabel>{libelle}</FormLabel>
          <FormControl>
            <Input
              {...field}
              maxLength={max}
              placeholder={exemple}
              value={field.value ?? ''}
              onChange={(e) => field.onChange(e.target.value || null)}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

interface MedicalHistoryFormProps {
  patientId: number;
  hasDriver?: boolean;
  /** Ce qui suit cette étape dans l'examen. */
  suite: {
    libelle: string;
    onContinuer: (retour?: RetourSaisie) => void;
  };
}

/**
 * Antécédents d'un patient : un résumé s'ils sont déjà notés, le formulaire
 * sinon. Première étape de l'examen, seul endroit où ils se saisissent : ils
 * appartiennent à la fiche et se corrigent même si l'examen est terminé.
 */
export function MedicalHistoryForm({
  patientId,
  hasDriver = false,
  suite,
}: MedicalHistoryFormProps) {
  const {
    data: antecedent,
    isLoading,
    isError,
    refetch,
  } = useAntecedent({ patientId, enabled: !!patientId });
  const { mutateAsync, isPending } = useUpdateAntecedent();

  const form = useForm<MedicalHistoryFormValues>({
    resolver: zodResolver(medicalHistorySchema),
    defaultValues: ANTECEDENTS_VIERGES,
  });
  const [enSaisie, setEnSaisie] = useState(false);
  const [signaler, setSignaler] = useState(false);
  const [retour, setRetour] = useState<RetourSaisie | null>(null);
  const [repondues, setRepondues] = useState<ReadonlySet<Question>>(new Set());

  const dejaNotes = antecedentsDemandes(antecedent);
  const { isDirty } = form.formState;
  // Une saisie commencée ne se referme pas si la fiche arrive d'ailleurs.
  const formulaireOuvert = enSaisie || isDirty || !dejaNotes;
  useGardeNavigation(() => isDirty, 'Des antécédents ne sont pas enregistrés.');

  // Un rechargement ne remplace jamais une saisie commencée.
  const lueRef = useRef<Antecedent | null>(null);
  useEffect(() => {
    if (antecedent && !form.formState.isDirty) {
      lueRef.current = antecedent;
      form.reset(lireAntecedents(antecedent));
    }
  }, [antecedent, form]);

  /** Garde les réponses changées ici, prend le reste de la fiche relue. */
  const reprendre = (fraiche: Antecedent | null) => {
    const depart = lireAntecedents(lueRef.current);
    const saisie = form.getValues();
    lueRef.current = fraiche;
    form.reset(lireAntecedents(fraiche));
    (Object.keys(depart) as (keyof MedicalHistoryFormValues)[])
      .filter((c) => JSON.stringify(saisie[c]) !== JSON.stringify(depart[c]))
      .forEach((c) => form.setValue(c, saisie[c], { shouldDirty: true }));
  };

  const global = form.watch('has_antecedents');
  const familial = form.watch('familial');
  const types = form.watch('type_addiction');
  // Sans réponse générale, ce qui est déjà noté reste montré : on n'envoie
  // jamais un détail que l'écran cache.
  const montrerDetails =
    global === true || (global === null && aDesDetails(form.watch()));

  const questions: Question[] = montrerDetails
    ? [
        'has_antecedents',
        'has_antecedents_medico_chirurgicaux',
        'has_pathologie_ophtalmologique',
        'uses_screen',
        ...(hasDriver ? (['addiction'] as const) : []),
      ]
    : ['has_antecedents'];

  const enregistrer = form.handleSubmit(
    async (data) => {
      setSignaler(true);
      try {
        // L'API n'a pas de version pour cette fiche : on la relit avant d'écrire.
        const relue = await refetch();
        if (relue.isError) throw relue.error;
        const fraiche = relue.data ?? null;
        if (fraiche?.modified !== lueRef.current?.modified) {
          setEnSaisie(true);
          reprendre(fraiche);
          setRetour({
            ton: 'erreur',
            texte:
              "Enregistrés ailleurs entre-temps : rien n'est parti. Vérifiez, puis enregistrez de nouveau.",
          });
          return;
        }
        lueRef.current = await mutateAsync({
          patientId,
          data: ecrireAntecedents(patientId, data),
        });
      } catch {
        setRetour({ ton: 'erreur', texte: "Rien n'a été enregistré." });
        return;
      }
      const sansReponse = questions.filter(
        (q) => typeof data[q] !== 'boolean' && !repondues.has(q),
      ).length;
      const bilan: RetourSaisie = {
        ton: 'succes',
        texte:
          sansReponse === 0
            ? 'Enregistré'
            : `Enregistré · ${sansReponse} question${sansReponse > 1 ? 's' : ''} sans réponse`,
      };
      form.reset(data);
      setRetour(bilan);
      setEnSaisie(false);
      suite.onContinuer(bilan);
    },
    () => {
      setSignaler(true);
      setRetour({
        ton: 'erreur',
        texte: 'Complétez ce qui est en rouge.',
      });
    },
  );

  const communs = {
    repondues,
    signaler,
    onRepondre: (question: Question) => {
      setRetour(null);
      setRepondues((avant) => new Set(avant).add(question));
    },
  };

  const sousTitre = formulaireOuvert
    ? dejaNotes
      ? 'Mise à jour'
      : 'Première saisie'
    : `Notés le ${dayjs(antecedent?.modified).format('DD/MM/YYYY')}`;

  return (
    <section
      aria-label="Antécédents"
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex items-center gap-3 border-b border-border p-4 sm:px-6">
        <span
          aria-hidden="true"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-conducteur-subtle text-conducteur"
        >
          <History className="size-[18px]" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Antécédents</h2>
          {!isLoading && !isError && (
            <p className="text-[13px] text-muted-foreground">{sousTitre}</p>
          )}
        </div>
      </div>

      {isLoading ? (
        <div role="status" className="flex h-40 items-center justify-center">
          <Loader2
            className="size-6 text-muted-foreground motion-safe:animate-spin"
            aria-hidden="true"
          />
          <span className="sr-only">Chargement des antécédents…</span>
        </div>
      ) : isError ? (
        <Bandeau
          ton="anormal"
          className="m-4 sm:m-6"
          action={
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Réessayer
            </Button>
          }
        >
          Les antécédents n&apos;ont pas pu être chargés.
        </Bandeau>
      ) : formulaireOuvert ? (
        <Form {...form}>
          <form onSubmit={enregistrer} noValidate>
            <div className="space-y-2 p-4 sm:p-6">
              <BlocQuestion
                {...communs}
                question="has_antecedents"
                libelle="Le patient a-t-il des antécédents médicaux ?"
              />
              {global === false && dejaNotes && (
                <p className="text-xs font-medium text-warning">
                  « Non » effacera les réponses déjà notées à
                  l&apos;enregistrement.
                </p>
              )}
              {montrerDetails && (
                <>
                  <BlocQuestion
                    {...communs}
                    question="has_antecedents_medico_chirurgicaux"
                    libelle="Antécédents médico-chirurgicaux"
                  >
                    <ListeCim
                      name="antecedents_medico_chirurgicaux"
                      libelle="Lesquels ?"
                    />
                  </BlocQuestion>
                  <BlocQuestion
                    {...communs}
                    question="has_pathologie_ophtalmologique"
                    libelle="Pathologies ophtalmologiques"
                  >
                    <ListeCim
                      name="pathologie_ophtalmologique"
                      libelle="Lesquelles ?"
                    />
                  </BlocQuestion>
                  <div
                    className={cn(
                      'space-y-3 rounded-xl border px-4 py-3',
                      familial.length > 0 ? 'border-primary' : 'border-border',
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">
                        Antécédents familiaux
                      </span>
                      {familial.length === 0 && (
                        <span className="text-[13px] text-muted-foreground">
                          Aucun coché = aucun noté
                        </span>
                      )}
                    </div>
                    <Cases
                      name="familial"
                      libelle="Antécédents familiaux"
                      choix={FAMILIAL_LABELS}
                      details={{ OTHER: 'autre_familial_detail' }}
                    />
                    {familial.includes('OTHER') && (
                      <Precision
                        name="autre_familial_detail"
                        libelle="Autre antécédent familial"
                        max={255}
                      />
                    )}
                  </div>
                  <BlocQuestion
                    {...communs}
                    question="uses_screen"
                    libelle="Utilise un écran chaque jour"
                  >
                    <FormField
                      control={form.control}
                      name="screen_time_hours_per_day"
                      render={({ field: { value, ...field } }) => (
                        <FormItem>
                          <FormLabel>Heures par jour</FormLabel>
                          <FormControl>
                            <ChampNombre
                              {...field}
                              valeur={value}
                              classeCadre="max-w-[200px]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </BlocQuestion>
                  {hasDriver && (
                    <BlocQuestion
                      {...communs}
                      question="addiction"
                      libelle="Addictions"
                    >
                      <Cases
                        name="type_addiction"
                        libelle="Addictions"
                        choix={TYPE_ADDICTION_LABELS}
                        details={{
                          AUTRES: 'autre_addiction_detail',
                          TABAGISME: 'tabagisme_detail',
                        }}
                      />
                      {types.includes('TABAGISME') && (
                        <Precision
                          name="tabagisme_detail"
                          libelle="Tabac : précision (facultatif)"
                          max={50}
                          exemple="Ex. : 10 cigarettes par jour"
                        />
                      )}
                      {types.includes('AUTRES') && (
                        <Precision
                          name="autre_addiction_detail"
                          libelle="Autre addiction"
                          max={255}
                        />
                      )}
                    </BlocQuestion>
                  )}
                </>
              )}
            </div>
            <PiedEcran
              libelle={suite.libelle}
              enCours={isPending}
              retour={retour}
              onContinuer={enregistrer}
            />
          </form>
        </Form>
      ) : (
        <>
          <div className="p-4 sm:p-6">
            <ResumeAntecedents
              valeurs={lireAntecedents(antecedent)}
              addictions={hasDriver}
            />
          </div>
          <PiedEcran
            retour={retour}
            autre={
              <Button
                type="button"
                variant="outline"
                onClick={() => setEnSaisie(true)}
              >
                <Pencil className="size-4" aria-hidden="true" />
                Modifier
              </Button>
            }
            libelle="Étape suivante"
            onContinuer={() => suite.onContinuer()}
          />
        </>
      )}
    </section>
  );
}
