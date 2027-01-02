import dayjs from 'dayjs';
import { ArrowLeft, CalendarDays, Check, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { cn } from '@/lib/utils';

import type { EtapeExamen, IdEtape } from '../utils/etapes-examen';

/**
 * Sous cette largeur de fenêtre, le menu de l'application et le panneau de
 * l'examen ne tiennent plus côte à côte avec le formulaire.
 */
export const LARGEUR_PANNEAU_EXAMEN = 1280;

export interface PatientPanneau {
  nom: string;
  age: number;
  /** Code de l'API : H, F ou A (anonyme). */
  sexe: string;
  enfant: boolean;
  conducteur: boolean;
}

interface PanneauEtapesProps {
  patient: PatientPanneau;
  /** Jour de l'examen, tel que l'API le rend. */
  dateExamen?: string;
  site?: string | null;
  termine: boolean;
  etapes: readonly EtapeExamen[];
  active: IdEtape | undefined;
  onOuvrir: (id: IdEtape) => void;
  retour: { href: string; texte: string };
  /** Écran étroit : les étapes se déplient à la demande. */
  etroit?: boolean;
}

const SEXES: Record<string, [adulte: string, enfant: string]> = {
  H: ['homme', 'garçon'],
  F: ['femme', 'fille'],
};

const initialesDe = (nom: string): string => {
  const mots = nom.trim().split(/\s+/).filter(Boolean);
  const retenus = mots.length > 1 ? [mots[0], mots[mots.length - 1]] : mots;
  return retenus.map((mot) => mot.charAt(0).toUpperCase()).join('');
};

function CartePatient({
  patient,
  dateExamen,
  site,
  termine,
}: Pick<PanneauEtapesProps, 'patient' | 'dateExamen' | 'site' | 'termine'>) {
  const { nom, age, sexe, enfant, conducteur } = patient;
  const jour = dateExamen ? dayjs(dateExamen).format('DD/MM/YYYY') : null;
  const ligne = [`${age} ans`, SEXES[sexe]?.[enfant ? 1 : 0]]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className={cn(
            'inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold',
            enfant
              ? 'bg-enfant-subtle text-enfant'
              : 'bg-adulte-subtle text-adulte',
          )}
        >
          {initialesDe(nom)}
        </span>
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold text-foreground">
            {nom}
          </p>
          <p className="text-xs tabular-nums text-muted-foreground">{ligne}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Badge variant={enfant ? 'enfant' : 'adulte'}>
          {enfant ? 'Enfant' : 'Adulte'}
        </Badge>
        {conducteur && <Badge variant="conducteur">Conducteur</Badge>}
        <Badge variant={termine ? 'succes' : 'alerte'}>
          {termine ? 'Terminé' : 'En cours'}
        </Badge>
      </div>
      {jour && (
        <p className="flex items-center gap-1.5 border-t border-border pt-2 text-xs tabular-nums text-muted-foreground">
          <CalendarDays className="size-[13px] shrink-0" aria-hidden="true" />
          Examen du {jour}
          {site && ` · ${site}`}
        </p>
      )}
    </div>
  );
}

function LigneEtape({
  etape,
  numero,
  active,
  onOuvrir,
}: {
  etape: EtapeExamen;
  numero: number;
  active: boolean;
  onOuvrir: () => void;
}) {
  const faite = etape.etat === 'Faite';
  const enCours = etape.etat === 'En cours';
  return (
    <li>
      <button
        type="button"
        onClick={onOuvrir}
        aria-current={active ? 'step' : undefined}
        className={cn(
          'cible relative flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-offset-1',
          active &&
            "bg-info-subtle before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-sm before:bg-primary before:content-['']",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] text-xs font-semibold tabular-nums',
            faite
              ? 'border-success bg-success text-white dark:text-primary-foreground'
              : active || enCours
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border-strong bg-card text-text-secondary',
          )}
        >
          {faite ? <Check className="size-[13px]" strokeWidth={3} /> : numero}
        </span>
        <span
          className={cn(
            'min-w-0 flex-1 text-sm',
            active ? 'font-semibold' : 'font-medium',
          )}
        >
          {etape.titre}
        </span>
        <span
          className={cn(
            'whitespace-nowrap text-[11px] font-medium',
            faite
              ? 'text-success'
              : enCours
                ? 'text-info'
                : etape.lectureSeule
                  ? 'text-conducteur'
                  : 'text-muted-foreground',
          )}
        >
          {etape.etat}
        </span>
      </button>
    </li>
  );
}

/**
 * Panneau de gauche de l'examen, adulte et enfant : le patient, les étapes et
 * l'avancement. Il ne porte aucune action : elles sont dans la Conclusion.
 */
export function PanneauEtapes({
  patient,
  dateExamen,
  site,
  termine,
  etapes,
  active,
  onOuvrir,
  retour,
  etroit = false,
}: PanneauEtapesProps) {
  const [deplie, setDeplie] = useState(false);
  const id = useId();
  const faites = etapes.filter(({ etat }) => etat === 'Faite').length;
  const rang = etapes.findIndex((etape) => etape.id === active);
  const montrerEtapes = !etroit || deplie;

  return (
    <aside
      aria-label="Panneau de l'examen"
      className={cn(
        'flex shrink-0 flex-col gap-3.5',
        etroit
          ? 'mb-4'
          : 'w-60 overflow-y-auto border-r border-border bg-card p-4',
      )}
    >
      <Link
        href={retour.href}
        className="cible inline-flex min-h-6 w-fit items-center gap-1.5 rounded text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        {retour.texte}
      </Link>

      <CartePatient
        patient={patient}
        dateExamen={dateExamen}
        site={site}
        termine={termine}
      />

      {etroit && (
        <Button
          type="button"
          variant="outline"
          className="w-full justify-between"
          aria-expanded={deplie}
          aria-controls={id}
          onClick={() => setDeplie((ouvert) => !ouvert)}
        >
          {rang >= 0
            ? `Étape ${rang + 1} sur ${etapes.length} : ${etapes[rang].titre}`
            : 'Étapes'}
          <ChevronDown
            className={cn('size-4', deplie && 'rotate-180')}
            aria-hidden="true"
          />
        </Button>
      )}

      <nav
        id={id}
        aria-label="Étapes de l'examen"
        hidden={!montrerEtapes}
        className="space-y-2.5"
      >
        <div className="flex items-baseline justify-between">
          <LibelleSection>Étapes</LibelleSection>
          <span className="text-xs tabular-nums text-muted-foreground">
            {faites} sur {etapes.length}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Avancement de l'examen"
          aria-valuemin={0}
          aria-valuemax={etapes.length}
          aria-valuenow={faites}
          className="h-1 overflow-hidden rounded-full bg-surface-muted"
        >
          <span
            className="block h-1 rounded-full bg-success"
            style={{
              width: `${etapes.length ? Math.round((faites / etapes.length) * 100) : 0}%`,
            }}
          />
        </div>
        <ol className="space-y-0.5">
          {etapes.map((etape, i) => (
            <LigneEtape
              key={etape.id}
              etape={etape}
              numero={i + 1}
              active={etape.id === active}
              onOuvrir={() => {
                setDeplie(false);
                onOuvrir(etape.id);
              }}
            />
          ))}
        </ol>
      </nav>
    </aside>
  );
}
