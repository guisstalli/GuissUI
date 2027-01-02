'use client';

import { Badge } from '@/components/ui/badge';
import { PastilleFait } from '@/components/ui/onglets-liens/onglets-liens';
import { Segments } from '@/components/ui/segments/segments';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BiomicroscopyAnteriorForm } from '@/features/exams/components/forms/biomicroscopy-anterior-form';
import { BiomicroscopyPosteriorForm } from '@/features/exams/components/forms/biomicroscopy-posterior-form';
import { ExamensComplementairesForm } from '@/features/exams/components/forms/examens-complementaires-form';
import { PlaintesForm } from '@/features/exams/components/forms/plaintes-form';
import type { ClinicalSubsection } from '@/features/exams/types/adult-exam';
import { TITRES_ECRANS } from '@/features/exams/utils/parcours-examen';

import type { SectionStatus } from './adult-exam-types';
import { CommentThread } from './comment-thread';
import { ExamAttachmentsSection } from './exam-attachments-section';

interface AdultExamClinicalPanelProps {
  examId: number;
  clinicalSubsection: ClinicalSubsection;
  setClinicalSubsection: (s: ClinicalSubsection) => void;
  sectionStatus: SectionStatus;
  conducteur: boolean;
  lectureSeule: boolean;
  /** Examen terminé : la mention « Lecture seule » est déjà en haut de page. */
  termine: boolean;
  /** L'accueil ouvre les commentaires, pas le volet médical. */
  commentairesSeuls?: boolean;
  clinicalExamId?: number;
  ouvrirClinique: () => Promise<number | null>;
  onUploaded?: () => void;
  /** Un fichier est choisi mais pas encore joint. */
  onFichierEnAttente?: (enAttente: boolean) => void;
  /** Bouton de l'écran ouvert. */
  pied: React.ReactNode;
}

type Onglet = Exclude<ClinicalSubsection, 'biomicroscopy_post'>;

const ONGLETS: readonly Onglet[] = [
  'plaintes',
  'biomicroscopy',
  'perimetry',
  'attachments',
  'comments',
];

const SEGMENTS = [
  { valeur: 'biomicroscopy', libelle: 'Antérieur' },
  { valeur: 'biomicroscopy_post', libelle: 'Postérieur' },
] as const;

const YEUX = [
  { cote: 'od', libelle: 'Œil droit (OD)' },
  { cote: 'og', libelle: 'Œil gauche (OG)' },
] as const;

export function AdultExamClinicalPanel({
  examId,
  clinicalSubsection,
  setClinicalSubsection,
  sectionStatus,
  conducteur,
  lectureSeule,
  termine,
  commentairesSeuls = false,
  clinicalExamId,
  ouvrirClinique,
  onUploaded,
  onFichierEnAttente,
  pied,
}: AdultExamClinicalPanelProps) {
  const posterieur = clinicalSubsection === 'biomicroscopy_post';
  const onglet: Onglet = commentairesSeuls
    ? 'comments'
    : posterieur
      ? 'biomicroscopy'
      : (clinicalSubsection as Onglet);

  return (
    <section
      aria-label="Volet clinique"
      className="rounded-xl border border-border bg-card shadow-sm"
    >
      <Tabs
        value={onglet}
        onValueChange={(v) => setClinicalSubsection(v as ClinicalSubsection)}
        className="gap-0"
      >
        <TabsList
          variant="ligne"
          aria-label="Volet clinique"
          className="px-4 sm:px-6"
        >
          {ONGLETS.filter((o) => !commentairesSeuls || o === 'comments').map(
            (o) => (
              <TabsTrigger key={o} value={o}>
                {TITRES_ECRANS[o]}
                {o !== 'comments' && sectionStatus.clinical[o] && (
                  <PastilleFait />
                )}
              </TabsTrigger>
            ),
          )}
          {lectureSeule && !termine && !commentairesSeuls && (
            <Badge variant="neutre" className="ml-auto self-center">
              Lecture seule
            </Badge>
          )}
        </TabsList>

        <TabsContent value="plaintes" className="p-4 sm:p-6">
          <fieldset disabled={lectureSeule} className="min-w-0">
            <PlaintesForm namePrefix="plaintes" />
          </fieldset>
        </TabsContent>

        <TabsContent value="biomicroscopy" className="p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {posterieur ? 'Segment postérieur' : 'Segment antérieur'}
              </h2>
              <p className="text-sm text-muted-foreground">
                Un état par œil ; les structures seulement s’il n’est pas normal
              </p>
            </div>
            <Segments
              libelle="Segment"
              options={SEGMENTS}
              valeur={posterieur ? 'biomicroscopy_post' : 'biomicroscopy'}
              onChange={setClinicalSubsection}
            />
          </div>
          <fieldset
            disabled={lectureSeule}
            className="grid min-w-0 gap-4 lg:grid-cols-2"
          >
            {YEUX.map(({ cote, libelle }) =>
              posterieur ? (
                <BiomicroscopyPosteriorForm
                  key={cote}
                  namePrefix={`${cote}.bp_sg_posterieur`}
                  eyeLabel={libelle}
                />
              ) : (
                <BiomicroscopyAnteriorForm
                  key={cote}
                  namePrefix={`${cote}.bp_sg_anterieur`}
                  eyeLabel={libelle}
                />
              ),
            )}
          </fieldset>
        </TabsContent>

        <TabsContent value="perimetry" className="p-4 sm:p-6">
          <ExamensComplementairesForm
            namePrefix="perimetry"
            conducteur={conducteur}
            lectureSeule={lectureSeule}
          />
        </TabsContent>

        {/* Hors du bloc désactivé : on télécharge et on commente aussi un
            examen terminé. */}
        <TabsContent value="attachments" className="p-4 sm:p-6">
          <ExamAttachmentsSection
            clinicalExamId={clinicalExamId}
            ouvrirClinique={ouvrirClinique}
            lectureSeule={lectureSeule}
            onUploaded={onUploaded}
            onEnAttente={onFichierEnAttente}
          />
        </TabsContent>
        <TabsContent value="comments" className="p-4 sm:p-6">
          <CommentThread examenType="adult" examenId={examId} />
        </TabsContent>
      </Tabs>
      {pied}
    </section>
  );
}
