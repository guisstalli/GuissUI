'use client';

import dayjs from 'dayjs';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { Initiales } from '@/components/ui/initiales/initiales';
import {
  type ExamenRecent,
  examenRecentDepuis,
  useOuvrirExamen,
} from '@/features/exams/api/ouvrir-examen';
import { usePatientExams } from '@/features/patients/api/get-patient-exams';
import type { Patient } from '@/features/patients/types/types';
import { SiteSelector } from '@/features/sites/components/site-selector';
import { lienExamen, useDroitsExamen } from '@/lib/droits-examen';
import {
  ecrireTelephone,
  LIBELLE_TYPE,
  SEXES,
  texteAge,
  type TypePatient,
} from '@/utils/fiche-patient';
import { prendreFocus } from '@/utils/prendre-focus';

const MOTIF_MAX = 200;

/** Ce que demande le second examen, d'après le réglage de la garde côté API. */
type Etape = 'ferme' | 'site' | 'motif' | 'confirmation';

const ilYA = (minutes: number): string => {
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const heures = Math.floor(minutes / 60);
  return heures < 24
    ? `il y a ${heures} h`
    : `il y a ${Math.floor(heures / 24)} j`;
};

/** Tête de la fiche : qui c'est, et « Nouvel examen ». */
export function EntetePatient({
  patient,
  type,
}: {
  patient: Patient;
  type: TypePatient;
}) {
  const telephone = ecrireTelephone(patient.phone_number);
  const telephoneParent = ecrireTelephone(patient.guardian_phone_number);
  const reperes = [
    texteAge(patient),
    SEXES.find(({ valeur }) => valeur === patient.sex)?.libelle,
    telephone || (telephoneParent && `${telephoneParent} (parent)`),
  ].filter(Boolean);

  return (
    <section
      aria-labelledby="fiche-nom"
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-4 p-4 sm:px-5">
        <Initiales
          nom={patient.full_name}
          type={type}
          className="size-12 text-base"
        />
        <div className="min-w-0 flex-1 basis-52">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="fiche-nom" className="break-words text-lg font-semibold">
              {patient.full_name}
            </h2>
            <Badge variant={type}>{LIBELLE_TYPE[type]}</Badge>
          </div>
          <ul className="mt-1.5 flex flex-wrap gap-1.5 text-[13px] text-text-secondary">
            {reperes.map((repere) => (
              <li
                key={repere}
                className="rounded-md bg-surface-muted px-2 py-0.5 tabular-nums"
              >
                {repere}
              </li>
            ))}
          </ul>
        </div>
        <NouvelExamen patient={patient} />
      </div>
    </section>
  );
}

function NouvelExamen({ patient }: { patient: Patient }) {
  const router = useRouter();
  const droits = useDroitsExamen();
  const { data: examens } = usePatientExams({ patientId: patient.id });
  const ouvrir = useOuvrirExamen();

  const [etape, setEtape] = useState<Etape>('ferme');
  const [siteId, setSiteId] = useState<number | null>(null);
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState('');
  const [refus, setRefus] = useState<ExamenRecent | null>(null);

  const memeType = patient.is_adult ? examens?.adult : examens?.child;
  const duJour = [...(memeType ?? [])]
    .sort((a, b) => b.created.localeCompare(a.created))
    .find(({ created }) => dayjs(created).isSame(dayjs(), 'day'));
  // Le refus du serveur l'emporte : lui seul connaît la fenêtre de la garde.
  const recent = refus
    ? {
        id: refus.examen_existant_id,
        minutes: refus.il_y_a_minutes,
        site: refus.site_libelle,
      }
    : duJour && {
        id: duJour.id,
        minutes: dayjs().diff(duJour.created, 'minute'),
        site: duJour.site_libelle,
      };
  const termine = memeType?.find(({ id }) => id === recent?.id)?.is_completed;

  const rappel = `Examen ${patient.is_adult ? 'adulte' : 'enfant'} (${patient.age} ans le ${dayjs().format('DD/MM')})`;

  const fermer = () => {
    setEtape('ferme');
    setMotif('');
    setErreur('');
  };

  const creer = (options: { motif?: string; confirmer?: boolean } = {}) => {
    if (!siteId) {
      setEtape('site');
      setErreur('Choisissez le site.');
      return;
    }
    setErreur('');
    ouvrir.mutate(
      {
        patientId: patient.id,
        estAdulte: patient.is_adult,
        siteId,
        ...options,
      },
      {
        onSuccess: ({ id }) =>
          router.push(
            lienExamen(
              { id, estAdulte: patient.is_adult, termine: false },
              false,
            ),
          ),
        onError: (echec) => {
          const existant = examenRecentDepuis(echec);
          if (!existant) return;
          setRefus(existant);
          setEtape(existant.action === 'confirmer' ? 'confirmation' : 'motif');
        },
      },
    );
  };

  return (
    <>
      {recent ? (
        <div className="flex flex-wrap gap-2">
          {droits.creer && (
            <Button
              variant="outline"
              aria-expanded={etape !== 'ferme'}
              aria-controls="second-examen"
              onClick={() => (etape === 'ferme' ? setEtape('site') : fermer())}
            >
              Créer un second examen
            </Button>
          )}
          <Button
            onClick={() =>
              router.push(
                lienExamen(
                  { id: recent.id, estAdulte: patient.is_adult, termine },
                  droits.voirConclusion,
                ),
              )
            }
          >
            {droits.saisir && !termine
              ? "Reprendre l'examen du jour"
              : "Ouvrir l'examen du jour"}
          </Button>
        </div>
      ) : (
        droits.creer && (
          <Button
            aria-expanded={etape !== 'ferme'}
            aria-controls="second-examen"
            onClick={() => (etape === 'ferme' ? setEtape('site') : fermer())}
          >
            <Plus aria-hidden="true" />
            Nouvel examen
          </Button>
        )
      )}

      <div className="-mx-4 -mb-4 flex shrink-0 basis-[calc(100%+2rem)] flex-col border-t border-border bg-surface-muted text-[13px] sm:-mx-5 sm:basis-[calc(100%+2.5rem)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-text-secondary sm:px-5">
          <span>{rappel}</span>
          <span role="status" className="font-medium text-warning">
            {recent &&
              `Un examen a été créé pour ce patient${recent.minutes === undefined ? '' : ` ${ilYA(recent.minutes)}`}${recent.site ? ` (${recent.site})` : ''}.`}
          </span>
        </div>
        <div id="second-examen">
          {etape === 'site' && (
            <div className="flex flex-wrap items-end gap-3 border-t border-border bg-card px-4 py-3 sm:px-5">
              <div
                role="group"
                aria-labelledby="site-examen"
                className="min-w-0 flex-1 basis-60 space-y-1.5"
              >
                <p id="site-examen" className="text-sm font-medium">
                  Site de l&apos;examen
                  <span className="sr-only"> (obligatoire)</span>
                </p>
                <SiteSelector
                  value={siteId}
                  onChange={(site) => {
                    setSiteId(site);
                    setErreur('');
                  }}
                />
              </div>
              <Button variant="ghost" onClick={fermer}>
                Annuler
              </Button>
              <Button
                isLoading={ouvrir.isPending}
                disabled={ouvrir.isPending}
                onClick={() => creer()}
              >
                Créer l&apos;examen
              </Button>
              <p
                role="alert"
                className="basis-full text-xs text-danger empty:hidden"
              >
                {erreur}
              </p>
            </div>
          )}
          {etape === 'motif' && (
            <form
              noValidate
              className="flex flex-wrap items-start gap-3 border-t border-border bg-card px-4 py-3 sm:px-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!motif.trim()) {
                  setErreur('Donnez le motif du second examen.');
                  return;
                }
                creer({ motif });
              }}
            >
              <div className="min-w-0 flex-1 basis-60">
                <ChampSaisie
                  libelle="Motif du second examen"
                  obligatoire
                  indice="ex. reprise après dilatation, contrôle de fin de séance"
                  maxLength={MOTIF_MAX}
                  valeur={motif}
                  onChange={(valeur) => {
                    setMotif(valeur);
                    setErreur('');
                  }}
                  erreur={erreur}
                />
                <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                  {motif.length} / {MOTIF_MAX}
                </p>
              </div>
              <div className="flex gap-3 sm:pt-[26px]">
                <Button variant="ghost" type="button" onClick={fermer}>
                  Annuler
                </Button>
                <Button
                  type="submit"
                  isLoading={ouvrir.isPending}
                  disabled={ouvrir.isPending}
                >
                  Créer le second examen
                </Button>
              </div>
            </form>
          )}
          {etape === 'confirmation' && (
            <div
              role="alertdialog"
              aria-labelledby="titre-second-examen"
              className="flex flex-wrap items-center gap-3 border-t border-border bg-card px-4 py-3 sm:px-5"
            >
              <p
                id="titre-second-examen"
                className="min-w-0 flex-1 basis-60 text-sm font-medium"
              >
                Créer un second examen pour {patient.full_name} ?
              </p>
              <Button variant="ghost" ref={prendreFocus} onClick={fermer}>
                Annuler
              </Button>
              <Button
                isLoading={ouvrir.isPending}
                disabled={ouvrir.isPending}
                onClick={() => creer({ confirmer: true })}
              >
                Confirmer
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
