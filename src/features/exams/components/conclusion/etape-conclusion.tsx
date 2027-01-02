'use client';

import { Check, ClipboardCheck, Loader2, RotateCcw, Save } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import {
  EtatErreurDroits,
  EtatVerificationDroits,
} from '@/components/ui/can/etats-droits';
import { Card, CardContent } from '@/components/ui/card';
import { useUser } from '@/lib/auth';
import { getRoleLabel, type Role } from '@/lib/authorization';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';

import { useRappels } from '../../api/rappels';
import type { TypeExamen } from '../../api/valider-conclusion';
import type { OrdonnanceEnCours } from '../../hooks/use-ordonnance-en-cours';
import type { DemandeTerminer } from '../../hooks/use-terminer-examen';
import {
  conclusionEstAValider,
  estMedecin,
  hasFilledConclusion,
} from '../../utils/conclusion-status';
import { drapeauxReserves, lignesSecurite } from '../../utils/lignes-securite';
import {
  type ExamenDetailApi,
  mesuresDuJour,
} from '../../utils/mesures-du-jour';
import {
  type MesuresNonFaites,
  nomMesure,
} from '../../utils/mesures-non-faites';
import { resumeConclusion } from '../../utils/resume-conclusion';
import { ConclusionValidationBandeau } from '../conclusion-validation-bandeau';
import { ConclusionForm } from '../forms/conclusion-form';
import { ValiderConclusionButton } from '../valider-conclusion-button';

import { BlocOrdonnance } from './bloc-ordonnance';
import { ConclusionReservee } from './conclusion-reservee';
import { DocumentsExamen } from './documents-examen';
import { LignesRouges } from './lignes-rouges';
import { MesuresDuJour } from './mesures-du-jour';
import { MotifsMesures } from './motifs-mesures';
import { RappelsConclusion } from './rappels-conclusion';
import { ResumeConclusion } from './resume-conclusion';
import { SuiteExamen } from './suite-examen';
import { VisaConclusion } from './visa-conclusion';

interface EtapeConclusionProps {
  type: TypeExamen;
  examen: ExamenDetailApi;
  conducteur?: boolean;
  /** Fiche du patient, ou du conducteur. */
  retourHref: string;
  ordonnance: OrdonnanceEnCours;
  isSaving: boolean;
  isCompleting: boolean;
  isUncompleting: boolean;
  mesuresManquantes: string[] | null;
  /** La conclusion affichée diffère-t-elle de celle du serveur ? */
  conclusionModifiee: () => boolean;
  onEnregistrer: () => unknown;
  onTerminer: (demande: DemandeTerminer) => unknown;
  onRouvrir: () => void;
}

function Pied({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border bg-surface-muted px-4 py-3.5 sm:px-6">
      <div className="min-w-0 flex-1 basis-60 text-[13px] text-muted-foreground">
        {note}
      </div>
      {children}
    </div>
  );
}

/**
 * Dernière étape de l'examen, commune à l'adulte, au conducteur et à l'enfant.
 * Ce qu'elle montre dépend du droit d'écrire la conclusion : formulaire ou
 * résumé pour qui l'a, écran réservé pour les autres.
 */
export function EtapeConclusion(props: EtapeConclusionProps) {
  const { type, examen, conducteur = false, retourHref, ordonnance } = props;
  const droits = useMyCapabilities();
  const a = (code: string) => hasCapability(droits.data, code);
  const ecrit = a(CAPABILITY.EXAMS_CONCLUSION_WRITE);
  const exporte = a(CAPABILITY.PATIENTS_EGRESS);
  const mesure = a(CAPABILITY.EXAMS_TECHNICAL_WRITE);

  const rappels = useRappels({
    type,
    examId: examen.id,
    version: examen.version ?? examen.modified,
    enabled: ecrit,
  });

  const contenu = () => {
    if (droits.isPending) return <EtatVerificationDroits />;
    if (!droits.data) return <EtatErreurDroits onReessayer={droits.refetch} />;

    const tuiles = mesuresDuJour({
      type,
      examen,
      conducteur,
      rappels: rappels.data?.map(({ code }) => code),
    });
    const suite = (
      <SuiteExamen
        type={type}
        examId={examen.id}
        retourHref={retourHref}
        terrain={mesure && !exporte}
      />
    );

    if (!ecrit) {
      return (
        <>
          <CardContent className="space-y-4">
            {mesure && <MesuresDuJour tuiles={tuiles} />}
            <LignesRouges lignes={drapeauxReserves(type, examen)} />
            <ConclusionReservee
              termine={examen.is_completed}
              aptitudeDe={examen.clinical_examen?.conclusion}
              montreAptitude={conducteur && !mesure}
              ordonnance={mesure ? undefined : ordonnance}
            />
          </CardContent>
          <Pied>{suite}</Pied>
        </>
      );
    }

    return (
      <>
        <CardContent className="space-y-4">
          <MesuresDuJour tuiles={tuiles} />
          <LignesRouges
            lignes={lignesSecurite(type, examen, rappels.data ?? [])}
          />
          {rappels.isError && (
            <Bandeau
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void rappels.refetch()}
                >
                  Réessayer
                </Button>
              }
            >
              Les rappels de cet examen n&apos;ont pas pu être chargés.
            </Bandeau>
          )}
        </CardContent>
        {examen.is_completed ? (
          <Lecture {...props} exporte={exporte} suite={suite} />
        ) : (
          <Saisie
            {...props}
            rappels={
              rappels.data && (
                <RappelsConclusion
                  type={type}
                  examId={examen.id}
                  rappels={rappels.data}
                />
              )
            }
          />
        )}
      </>
    );
  };

  return (
    <Card className="gap-4 overflow-hidden pb-0 pt-4">
      <div className="flex flex-wrap items-center gap-3 px-4 sm:px-6">
        <span className="flex size-9 items-center justify-center rounded-lg bg-success-subtle text-success">
          <ClipboardCheck className="size-5" aria-hidden="true" />
        </span>
        <h2 className="flex-1 text-base font-semibold">Conclusion</h2>
        <Badge variant={examen.is_completed ? 'succes' : 'info'}>
          {examen.is_completed ? 'Terminé' : 'En cours'}
        </Badge>
      </div>
      {contenu()}
    </Card>
  );
}

/** Examen en cours : formulaire, ordonnance, motifs, puis « Terminer l'examen ». */
function Saisie({
  type,
  examen,
  conducteur,
  ordonnance,
  rappels,
  isSaving,
  isCompleting,
  mesuresManquantes,
  conclusionModifiee,
  onEnregistrer,
  onTerminer,
}: EtapeConclusionProps & { rappels: ReactNode }) {
  const { user } = useUser();
  const medecin = estMedecin(user?.role);
  const { control } = useFormContext();
  // Relit le formulaire à chaque frappe : le pied dépend de ce qui est écrit.
  useWatch({ control, name: 'conclusion' });
  const modifiee = conclusionModifiee();

  const conclusion = examen.clinical_examen?.conclusion;
  const aValider = conclusionEstAValider(conclusion);
  const occupe = isSaving || isCompleting;

  const [motifs, setMotifs] = useState<MesuresNonFaites>({});
  const [essaye, setEssaye] = useState(false);
  const sansMotif = (mesuresManquantes ?? []).filter(
    (mesure) => !motifs[mesure]?.trim(),
  );

  // Seul un médecin valide (PRE-8) : la saisie ne termine pas ce qu'elle conclut.
  const attendMedecin = !medecin && (modifiee || aValider);

  const terminer = () => {
    setEssaye(true);
    if (sansMotif.length > 0) return;
    void onTerminer({
      ...(mesuresManquantes && {
        motifs: Object.fromEntries(
          mesuresManquantes.map((mesure) => [mesure, motifs[mesure].trim()]),
        ),
      }),
      ...(medecin && { enregistrerOrdonnances: ordonnance.enregistrer }),
    });
  };

  return (
    <>
      <CardContent>
        <ConclusionValidationBandeau conclusion={conclusion} />
        <ConclusionForm
          namePrefix="conclusion"
          isDriver={conducteur}
          rappels={rappels}
          ordonnance={
            medecin ? <BlocOrdonnance ordonnance={ordonnance} /> : undefined
          }
        />
        {mesuresManquantes && (
          <MotifsMesures
            mesures={mesuresManquantes}
            motifs={motifs}
            onMotif={(mesure, motif) =>
              setMotifs((avant) => ({ ...avant, [mesure]: motif }))
            }
          />
        )}
      </CardContent>
      <Pied
        note={
          <>
            {user?.name && (
              <p>
                Enregistrée au nom de {user.name} (
                {getRoleLabel(user.role as Role)})
              </p>
            )}
            {attendMedecin && (
              <p>
                {modifiee
                  ? 'Enregistrez la conclusion : un médecin la validera et terminera l’examen.'
                  : 'Un médecin doit valider la conclusion avant la fin de l’examen.'}
              </p>
            )}
            {!modifiee && !hasFilledConclusion(conclusion) && (
              <p>Aucune conclusion saisie.</p>
            )}
          </>
        }
      >
        {essaye && mesuresManquantes && sansMotif.length > 0 && (
          <p role="alert" className="basis-full text-sm text-danger">
            Il manque : le motif de chaque mesure exigée non faite (
            {sansMotif.map(nomMesure).join(', ')}).
          </p>
        )}
        <ValiderConclusionButton
          type={type}
          examId={examen.id}
          conclusion={conclusion}
          // Une version retouchée se valide en s'enregistrant, pas l'ancienne.
          onEnregistrer={modifiee ? onEnregistrer : undefined}
          disabled={occupe}
        />
        {!medecin && (
          <Button
            type="button"
            variant="outline"
            disabled={occupe}
            onClick={() => void onEnregistrer()}
          >
            <Save className="size-4" aria-hidden="true" />
            Préparer la conclusion
          </Button>
        )}
        <Button
          type="button"
          disabled={occupe || attendMedecin}
          onClick={terminer}
        >
          {isCompleting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}
          {medecin && aValider
            ? "Valider et terminer l'examen"
            : "Terminer l'examen"}
        </Button>
      </Pied>
    </>
  );
}

/** Examen terminé : résumé, visa, documents, réouverture et suite. */
function Lecture({
  type,
  examen,
  conducteur = false,
  ordonnance,
  isUncompleting,
  onRouvrir,
  exporte,
  suite,
}: EtapeConclusionProps & { exporte: boolean; suite: ReactNode }) {
  const conclusion = examen.clinical_examen?.conclusion;
  const { liste } = ordonnance;
  return (
    <>
      <CardContent className="space-y-5">
        <ResumeConclusion
          lignes={resumeConclusion({
            examen,
            conducteur,
            ordonnances: liste.data,
          })}
        />
        {liste.isError && (
          <Bandeau
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void liste.refetch()}
              >
                Réessayer
              </Button>
            }
          >
            L&apos;ordonnance n&apos;a pas pu être chargée.
          </Bandeau>
        )}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 pb-4">
          <VisaConclusion conclusion={conclusion} />
          <DocumentsExamen
            type={type}
            examId={examen.id}
            conducteur={conducteur}
            exporte={exporte}
            conclusionAValider={conclusionEstAValider(conclusion)}
            ordonnances={liste.data ?? []}
          />
        </div>
      </CardContent>
      <Pied
        note={
          <Button
            type="button"
            variant="ghost"
            disabled={isUncompleting}
            onClick={onRouvrir}
          >
            {isUncompleting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <RotateCcw className="size-4" aria-hidden="true" />
            )}
            Rouvrir l&apos;examen
          </Button>
        }
      >
        {suite}
      </Pied>
    </>
  );
}
