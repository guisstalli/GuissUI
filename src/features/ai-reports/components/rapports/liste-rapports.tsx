'use client';

import { FileText } from 'lucide-react';
import { useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { LigneLien, ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';
import { cn } from '@/utils/cn';

import { useRapports } from '../../api/get-rapports';
import { REPORT_STATUS, type ReportListItem } from '../../types';
import { titreDuRapport } from '../../utils/titre-rapport';

import { EtatRapport } from './etat-rapport';

const { PENDING, DRAFT, APPROVED, REJECTED, DELIVERED, FAILED, INTERRUPTED } =
  REPORT_STATUS;

const GROUPES = [
  { cle: 'tous', libelle: 'Tous les rapports', filtre: '', etats: null },
  { cle: 'relire', libelle: 'À relire', filtre: 'à relire', etats: [DRAFT] },
  {
    cle: 'approuves',
    libelle: 'Approuvés ou diffusés',
    filtre: 'approuvés ou diffusés',
    etats: [APPROVED, DELIVERED],
  },
  {
    cle: 'rejetes',
    libelle: 'Rejetés ou échoués',
    filtre: 'rejetés ou échoués',
    etats: [REJECTED, FAILED, INTERRUPTED],
  },
] as const;

type Groupe = (typeof GROUPES)[number];

const PAR_PAGE = 20;
/** Sans texte à lire : la ligne n'ouvre rien. */
const SANS_TEXTE: string[] = [PENDING, FAILED, INTERRUPTED];
const COLONNES =
  'grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_110px_minmax(0,200px)_90px]';

const estDuGroupe = ({ etats }: Groupe, { status }: ReportListItem) =>
  etats === null || (etats as readonly string[]).includes(status);

function Ligne({ rapport }: { rapport: ReportListItem }) {
  const titre = titreDuRapport(rapport.report_type);
  const date = new Date(rapport.created_at).toLocaleDateString('fr-FR');
  const contenu = (
    <>
      <span className="flex min-w-0 items-center gap-3 font-semibold">
        <FileText
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <span className="min-w-0">{titre}</span>
      </span>
      <span>
        <EtatRapport status={rapport.status} />
      </span>
      <span className="truncate text-muted-foreground">
        {rapport.requester_email ?? 'Tâche planifiée'}
      </span>
      <span className="text-right tabular-nums text-muted-foreground">
        {date}
      </span>
    </>
  );

  if (SANS_TEXTE.includes(rapport.status)) {
    return (
      <div
        className={cn(
          'grid items-center gap-x-3 gap-y-1 py-2.5 pr-7 text-sm',
          COLONNES,
        )}
      >
        {contenu}
      </div>
    );
  }
  return (
    <LigneLien
      href={paths.aiReports.detail.getHref(rapport.id)}
      aria-label={`Ouvrir le rapport « ${titre} » du ${date}`}
      chevron
      className={COLONNES}
    >
      {contenu}
    </LigneLien>
  );
}

/** Rapports par état : quatre tuiles qui filtrent la liste. */
export function ListeRapports({ action }: { action?: React.ReactNode }) {
  const { data, isPending, isError, isFetching, refetch } = useRapports();
  const [groupe, setGroupe] = useState<Groupe>(GROUPES[0]);
  const [affiches, setAffiches] = useState(PAR_PAGE);

  const rapports = data?.results ?? [];
  const retenus = rapports.filter((rapport) => estDuGroupe(groupe, rapport));
  const choisir = (suivant: Groupe) => {
    setGroupe(suivant);
    setAffiches(PAR_PAGE);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {GROUPES.map((g) =>
          isPending ? (
            <Skeleton key={g.cle} className="h-24 rounded-xl" />
          ) : (
            <Chiffre
              key={g.cle}
              valeur={data && rapports.filter((r) => estDuGroupe(g, r)).length}
              libelle={g.libelle}
              actif={groupe.cle === g.cle}
              onClick={() => choisir(g)}
            />
          ),
        )}
      </div>

      <section
        aria-labelledby="titre-rapports"
        className="rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="titre-rapports" className="text-base font-semibold">
              Rapports
            </h2>
            <p role="status" className="text-[13px] text-muted-foreground">
              {groupe.filtre ? `Filtre : ${groupe.filtre}` : 'Tous les états'}
            </p>
          </div>
          {action}
        </div>

        {isError && (
          <Bandeau
            ton="anormal"
            className="mb-2"
            action={
              <Button
                variant="outline"
                size="sm"
                disabled={isFetching}
                onClick={() => refetch()}
              >
                Réessayer
              </Button>
            }
          >
            {data
              ? "La liste n'a pas pu être mise à jour : elle peut être ancienne."
              : 'Impossible de charger les rapports.'}
          </Bandeau>
        )}
        {data && rapports.length < data.count && (
          <Bandeau className="mb-2">
            Seuls les {rapports.length} rapports les plus récents sont comptés
            et affichés, sur {data.count}.
          </Bandeau>
        )}
        {isPending && <Skeleton className="h-48" />}
        {retenus.length > 0 && (
          <ListeLignes aria-labelledby="titre-rapports">
            {retenus.slice(0, affiches).map((rapport) => (
              <li key={rapport.id}>
                <Ligne rapport={rapport} />
              </li>
            ))}
          </ListeLignes>
        )}
        {retenus.length > affiches && (
          <div className="mt-3 text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAffiches((n) => n + PAR_PAGE)}
            >
              Afficher plus ({retenus.length - affiches})
            </Button>
          </div>
        )}
        {data && retenus.length === 0 && (
          <EtatVide
            icone={FileText}
            action={
              groupe.etats && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => choisir(GROUPES[0])}
                >
                  Tout afficher
                </Button>
              )
            }
          >
            {groupe.etats
              ? 'Aucun rapport dans cet état.'
              : "Aucun rapport pour l'instant."}
          </EtatVide>
        )}
      </section>
    </div>
  );
}
