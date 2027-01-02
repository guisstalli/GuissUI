import type { OrdonnanceListItem } from '../api/ordonnances';

import { lireAptitude, LIBELLES_APTITUDE } from './aptitude';
import type { ExamenDetailApi } from './mesures-du-jour';
import { MOTIF_DOSSIER_PAPIER, nomMesure } from './mesures-non-faites';
import { lignesOrdonnance } from './ordonnance-lecture';

export interface LigneResume {
  nom: string;
  valeurs: string[];
}

/** Ce qui a été conclu, une ligne par champ. « — » dit l'absence d'une valeur. */
export function resumeConclusion({
  examen,
  conducteur,
  ordonnances,
}: {
  examen: ExamenDetailApi;
  conducteur: boolean;
  /** `undefined` : pas encore lues, ou illisibles. */
  ordonnances: OrdonnanceListItem[] | undefined;
}): LigneResume[] {
  const conclusion = examen.clinical_examen?.conclusion;
  const diagnostics = conclusion?.diagnostic_cim_11 ?? [];
  const aptitude = lireAptitude(conclusion?.vision);
  const texte = (valeur: string | null | undefined) => [valeur?.trim() || '—'];
  const nonFaites = Object.entries(examen.mesures_non_faites ?? {});
  const papier = nonFaites.filter(
    ([, motif]) => motif === MOTIF_DOSSIER_PAPIER,
  );
  const autres = nonFaites.filter(
    ([, motif]) => motif !== MOTIF_DOSSIER_PAPIER,
  );

  return [
    {
      nom: 'Diagnostic',
      valeurs:
        diagnostics.length > 0 ? diagnostics : ['Aucun diagnostic saisi'],
    },
    ...(conducteur || conclusion?.vision
      ? [
          {
            nom: 'Aptitude visuelle',
            valeurs: [
              aptitude
                ? LIBELLES_APTITUDE[aptitude]
                : conclusion?.vision || 'Non rendue',
            ],
          },
        ]
      : []),
    { nom: 'Conduite à tenir', valeurs: texte(conclusion?.cat) },
    { nom: 'Traitement', valeurs: texte(conclusion?.traitement) },
    ...(ordonnances
      ? [
          {
            nom: 'Ordonnance',
            valeurs:
              ordonnances.length > 0
                ? ordonnances.flatMap(lignesOrdonnance)
                : ['Aucune'],
          },
        ]
      : []),
    ...(autres.length > 0
      ? [
          {
            nom: 'Mesures non faites',
            valeurs: autres.map(
              ([code, motif]) => `${nomMesure(code)} : ${motif}`,
            ),
          },
        ]
      : []),
    ...(papier.length > 0
      ? [
          {
            nom: 'Absentes du dossier papier',
            valeurs: [papier.map(([code]) => nomMesure(code)).join(', ')],
          },
        ]
      : []),
    { nom: 'Observation', valeurs: texte(conclusion?.observation) },
  ];
}
