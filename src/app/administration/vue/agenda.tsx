'use client';

import type { EtatRequete } from '@/app/tableau-de-bord/chiffre-charge';
import { TableauGraphique } from '@/components/ui/carte-graphique/tableau-graphique';
import { PhraseLecture } from '@/components/ui/phrase-lecture/phrase-lecture';
import { paths } from '@/config/paths';
import { useRdvParJour } from '@/features/administration/api/get-rdv-par-jour';
import { useJoursFermes } from '@/features/appointments/api/get-jours-fermes';
import {
  dateLongue,
  enMajuscule,
  jourCourt,
  plusJours,
} from '@/utils/dates-fr';

import { Barres, Carte, Ligne } from './carte';

type Jour = { date: string; total: number };

const lecture = (jours: Jour[]): string => {
  const plein = jours.reduce((a, b) => (b.total > a.total ? b : a));
  if (plein.total === 0) return 'Aucun rendez-vous sur ces 7 jours.';
  const vides = jours.filter(({ total }) => total === 0).length;
  return `Jour le plus chargé : ${dateLongue(plein.date)}, ${plein.total} rendez-vous.${
    vides > 0 ? ` ${vides} jour${vides > 1 ? 's' : ''} sans rendez-vous.` : ''
  }`;
};

/** Les 7 prochains jours, en nombres seulement : aucun nom de patient. */
export function Agenda({ jour }: { jour: string }) {
  const dates = Array.from({ length: 7 }, (_, n) => plusJours(jour, n));
  const rdv = useRdvParJour(dates);
  const fermes = useJoursFermes();
  const pret: EtatRequete = rdv;
  const complet = !rdv.isPending && !rdv.isError;
  const ferme = (fermes.data ?? [])
    .map(({ date }) => date)
    .filter((date) => date >= jour)
    .sort()[0];

  return (
    <Carte
      titre="Agenda des 7 prochains jours"
      sousTitre="Rendez-vous par jour, annulés exclus"
      effectif={
        complet
          ? {
              libelle: 'Rendez-vous',
              valeur: rdv.jours.reduce((somme, { total }) => somme + total, 0),
            }
          : undefined
      }
      requetes={[rdv, fermes]}
      pied={{
        texte: 'Rendez-vous de la semaine, noms compris',
        lien: 'Voir les rendez-vous',
        href: paths.rdv.staff.agenda.getHref(),
      }}
    >
      {complet && (
        <>
          <div>
            <Barres
              valeurs={rdv.jours.map(({ total }) => total)}
              className="h-24 gap-2"
            />
            <div
              aria-hidden="true"
              className="mt-1 flex gap-2 text-center text-[11px] tabular-nums text-muted-foreground"
            >
              {rdv.jours.map(({ date, total }) => (
                <span key={date} className="flex-1">
                  <span className="block font-semibold text-foreground">
                    {total}
                  </span>
                  {jourCourt(date).nom}
                </span>
              ))}
            </div>
          </div>
          <PhraseLecture>{lecture(rdv.jours)}</PhraseLecture>
          <TableauGraphique
            colonnes={['Jour', 'Rendez-vous']}
            lignes={rdv.jours.map(({ date, total }) => [
              enMajuscule(dateLongue(date)),
              total,
            ])}
          />
        </>
      )}
      <div>
        <Ligne
          libelle="Présents aujourd'hui"
          requete={pret}
          valeur={rdv.jours[0]?.presents}
        />
        <Ligne
          libelle="Prochain jour fermé"
          requete={fermes}
          valeur={ferme ? dateLongue(ferme) : 'Aucun'}
        />
      </div>
    </Carte>
  );
}
