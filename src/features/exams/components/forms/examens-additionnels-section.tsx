'use client';

import { Plus, ScanLine } from 'lucide-react';
import { useId } from 'react';
import { get, useFormContext, useFormState, useWatch } from 'react-hook-form';

import { Input } from '@/components/ui/form';
import type { ExamenAdditionel } from '@/features/exams/types/schemas';

import {
  poserExamen,
  rangerExamens,
  TITRE_OCT,
} from '../../utils/examens-complementaires';

import { CarteExamen } from './carte-examen';

interface ExamensAdditionelsSectionProps {
  namePrefix?: string;
  lectureSeule?: boolean;
}

const ecrireValeur = ({ value }: ExamenAdditionel): string => {
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  return typeof value === 'number' ? String(value).replace('.', ',') : value;
};

const CHAMP = 'max-w-xl space-y-1.5';

/** OCT maculaire et un autre examen au choix, chacun avec son résultat écrit. */
export function ExamensAdditionelsSection({
  namePrefix = 'perimetry',
  lectureSeule,
}: ExamensAdditionelsSectionProps) {
  const form = useFormContext();
  const id = useId();
  const name = `${namePrefix}.examens_additionnels`;
  const liste = (useWatch({ control: form.control, name }) ??
    []) as ExamenAdditionel[];
  const { errors } = useFormState({ control: form.control });
  const rangs = rangerExamens(liste);
  const oct = liste[rangs.oct];
  const autre = liste[rangs.autre];
  const erreurTitre = get(errors, `${name}.${rangs.autre}.titre`)?.message;

  const changer = (suite: ExamenAdditionel[]) => {
    form.clearErrors(name);
    form.setValue(name, suite);
  };
  const changerAutre = (modif: { titre?: string; value?: string }) => {
    const examen = {
      titre: autre?.titre ?? '',
      value: String(autre?.value ?? ''),
      ...modif,
    };
    changer(
      poserExamen(
        liste,
        rangs.autre,
        examen,
        examen.titre !== '' || examen.value !== '',
      ),
    );
  };

  return (
    <div className="space-y-2.5">
      <CarteExamen
        titre={TITRE_OCT}
        icone={ScanLine}
        classeIcone="bg-info-subtle text-info"
        renseigne={!!oct}
        lectureSeule={lectureSeule}
      >
        <div className={CHAMP}>
          <label htmlFor={`${id}-oct`} className="text-sm font-medium">
            <span className="sr-only">{TITRE_OCT}, </span>Résultat
          </label>
          <Input
            id={`${id}-oct`}
            value={String(oct?.value ?? '')}
            onChange={(e) =>
              changer(
                poserExamen(
                  liste,
                  rangs.oct,
                  { titre: TITRE_OCT, value: e.target.value },
                  e.target.value !== '',
                ),
              )
            }
          />
        </div>
      </CarteExamen>

      <CarteExamen
        titre="Autre examen"
        icone={Plus}
        classeIcone="bg-surface-muted text-text-secondary"
        renseigne={!!autre}
        enErreur={!!erreurTitre}
        lectureSeule={lectureSeule}
      >
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <div className={CHAMP}>
            <label htmlFor={`${id}-titre`} className="text-sm font-medium">
              Nom de l’examen{' '}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
              <span className="sr-only"> obligatoire</span>
            </label>
            <Input
              id={`${id}-titre`}
              value={autre?.titre ?? ''}
              aria-invalid={!!erreurTitre}
              aria-describedby={`${id}-erreur`}
              onChange={(e) => changerAutre({ titre: e.target.value })}
            />
            {erreurTitre && (
              <p
                id={`${id}-erreur`}
                role="alert"
                className="text-xs font-medium text-danger"
              >
                {erreurTitre}
              </p>
            )}
          </div>
          <div className={CHAMP}>
            <label htmlFor={`${id}-resultat`} className="text-sm font-medium">
              <span className="sr-only">Autre examen, </span>Résultat
            </label>
            <Input
              id={`${id}-resultat`}
              value={String(autre?.value ?? '')}
              onChange={(e) => changerAutre({ value: e.target.value })}
            />
          </div>
        </div>
      </CarteExamen>

      {rangs.anciens.length > 0 && (
        <section
          aria-labelledby={`${id}-anciens`}
          className="rounded-xl border border-border bg-surface-muted px-4 py-3"
        >
          <h4 id={`${id}-anciens`} className="text-sm font-semibold">
            Autres examens déjà enregistrés
          </h4>
          <dl className="mt-2 space-y-1 text-sm">
            {rangs.anciens.map((examen, i) => (
              <div
                key={`${examen.titre}-${i}`}
                className="flex flex-wrap gap-x-2"
              >
                <dt className="text-muted-foreground">{examen.titre}</dt>
                <dd className="font-medium">{ecrireValeur(examen)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
