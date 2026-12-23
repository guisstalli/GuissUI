'use client';

import { usePublicEvents } from '../../api/get-public-events';
import { etatJournee } from '../../utils/journee';

import { DemanderJournee } from './demander-journee';
import { ListeJournees } from './liste-journees';
import { ProchaineJournee } from './prochaine-journee';

interface PageJourneesProps {
  passees?: boolean;
}

/** La page Journées : la prochaine en tête, les suivantes dessous, ou les passées. */
export function PageJournees({ passees = false }: PageJourneesProps) {
  const requete = usePublicEvents({ passes: passees });
  const journees = requete.data?.pages.flatMap((page) => page.results) ?? [];
  const prochaine = passees
    ? undefined
    : journees.find((j) => ['ouverte', 'complete'].includes(etatJournee(j)));

  return (
    <div className="c page">
      {prochaine ? (
        <ProchaineJournee journee={prochaine} />
      ) : (
        <div className="pile">
          <h1 className="se d">
            {passees ? 'Journées passées' : 'Journées de dépistage'}
          </h1>
          {requete.isSuccess && !passees ? (
            <p className="le">Aucune journée n’est annoncée pour le moment.</p>
          ) : null}
        </div>
      )}
      {requete.isPending ? (
        <div className="g3 pt-10" role="status" aria-label="Chargement">
          {[0, 1, 2].map((rang) => (
            <div key={rang} className="attente aspect-[4/5]" />
          ))}
        </div>
      ) : null}
      {requete.isError ? (
        <div className="pile pt-10" role="alert">
          <p className="alerte">
            Les journées n’ont pas pu être chargées. Vérifiez votre connexion.
          </p>
          <button
            type="button"
            className="bt s"
            onClick={() => void requete.refetch()}
          >
            Réessayer
          </button>
        </div>
      ) : null}
      {requete.isSuccess ? (
        <ListeJournees
          journees={journees.filter((journee) => journee !== prochaine)}
          passees={passees}
          onPlus={
            requete.hasNextPage ? () => void requete.fetchNextPage() : undefined
          }
          enCharge={requete.isFetchingNextPage}
        />
      ) : null}
      <DemanderJournee />
    </div>
  );
}
