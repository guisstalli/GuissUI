'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { useNotifications } from '@/components/ui/notifications';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { useUsers } from '@/features/admin/api/get-users';
import { useToggleActive } from '@/features/admin/api/toggle-active';
import type { UserListItem } from '@/features/admin/types/schemas';
import { enregistrerDroits } from '@/features/administration/api/enregistrer-droits';
import {
  PERMISSION_GROUPS_QUERY_KEY,
  usePermissionGroups,
} from '@/features/administration/api/get-permission-groups';
import { deleteSender } from '@/features/agent-channels/api/delete-sender';
import {
  getSendersQueryOptions,
  useSenders,
} from '@/features/agent-channels/api/get-senders';
import { CHANNEL_LABELS } from '@/features/agent-channels/types';
import { useUser } from '@/lib/auth';
import { getRoleLabel } from '@/lib/authorization';
import { administre, estCompteSupprime, nomDuCompte } from '@/lib/comptes';

type Avancement = 'a-faire' | 'fait' | 'echec';
const ETATS = {
  'a-faire': ['neutre', 'À faire'],
  fait: ['succes', 'Fait'],
  echec: ['danger', 'Échec'],
} as const;

/** Ce que le serveur a répondu, s'il l'a dit lisiblement. */
function raisonDe(erreur: unknown): string {
  const { status, data, message } = (erreur ?? {}) as {
    status?: number;
    data?: unknown;
    message?: string;
  };
  if (status === 403) return "votre compte n'a pas ce droit.";
  if (status === undefined) {
    return erreur instanceof TypeError || !message
      ? 'pas de réponse du serveur.'
      : message;
  }
  return message && typeof data === 'object' && data !== null
    ? message
    : "le serveur n'a pas donné de raison.";
}

/** Les étapes d'un compte choisi, menées l'une après l'autre. */
function Etapes({ compte }: { compte: UserListItem }) {
  const nom = nomDuCompte(compte);
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  const { mutateAsync: basculerCompte } = useToggleActive();
  const groupes = usePermissionGroups();
  const canaux = useSenders();

  const [doute, setDoute] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [faites, setFaites] = useState(0);
  /** Raison de l'arrêt. */
  const [echec, setEchec] = useState<string>();
  // Ce qui va être retiré : la liste se vide à mesure que les étapes passent.
  const [avant, setAvant] = useState<{ groupes: string; canaux: string }>();

  if (groupes.isLoadingError || canaux.isLoadingError) {
    return (
      <Bandeau
        ton="anormal"
        className="m-4"
        action={
          <Button
            variant="outline"
            onClick={() => {
              void groupes.refetch();
              void canaux.refetch();
            }}
          >
            Réessayer
          </Button>
        }
      >
        Les groupes et les canaux de ce compte n&apos;ont pas pu être chargés.
      </Bandeau>
    );
  }
  if (!groupes.data || !canaux.data) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  const siens = {
    groupes:
      groupes.data
        .filter(({ user_ids }) => user_ids.includes(compte.id))
        .map(({ name }) => name)
        .join(', ') || 'Aucun groupe',
    canaux:
      canaux.data
        .filter(({ user_id }) => user_id === compte.id)
        .map((c) => `${CHANNEL_LABELS[c.channel]} ${c.identifier}`)
        .join(', ') || 'Aucun',
  };
  const details = avant ?? siens;

  const gestes = [
    async () => {
      if (compte.is_active) {
        await basculerCompte({ id: compte.id, is_active: false });
      }
    },
    async () => {
      await enregistrerDroits({
        brouillon: (groupes.data ?? [])
          .filter(({ user_ids }) => user_ids.includes(compte.id))
          .map(({ id }) => ({ groupe: id, membre: compte.id, ajout: false })),
        onEnregistre: () => undefined,
      });
      await queryClient.invalidateQueries({
        queryKey: PERMISSION_GROUPS_QUERY_KEY,
      });
    },
    async () => {
      const options = getSendersQueryOptions();
      const relies = await queryClient.fetchQuery({ ...options, staleTime: 0 });
      for (const { id, user_id } of relies) {
        if (user_id === compte.id) await deleteSender(id);
      }
      await queryClient.invalidateQueries({ queryKey: options.queryKey });
    },
  ];
  const finie = faites === gestes.length;

  const mener = async () => {
    setDoute(false);
    setEchec(undefined);
    setEnCours(true);
    setAvant(details);
    try {
      for (let rang = faites; rang < gestes.length; rang += 1) {
        await gestes[rang]();
        setFaites(rang + 1);
      }
      addNotification({
        type: 'success',
        title: `Procédure de départ terminée pour ${nom}`,
      });
    } catch (erreur) {
      setEchec(raisonDe(erreur));
    } finally {
      setEnCours(false);
    }
  };

  const etat = (rang: number): Avancement => {
    if (rang < faites) return 'fait';
    return echec && rang === faites ? 'echec' : 'a-faire';
  };
  const etapes = [
    {
      libelle: 'Désactiver le compte',
      detail: `${nom} ne peut plus se connecter.`,
      etat: etat(0),
    },
    {
      libelle: 'Sortir de tous les groupes',
      detail: details.groupes,
      etat: etat(1),
    },
    {
      libelle: 'Délier les canaux IA',
      detail: details.canaux,
      etat: etat(2),
    },
    {
      libelle: 'Fermer les sessions et les connexions en direct',
      detail: 'Tous les appareils, avec la désactivation du compte',
      etat: etat(0),
    },
  ];
  const pied = finie
    ? 'Procédure terminée.'
    : echec
      ? "Une étape a échoué : la procédure s'est arrêtée là. Vous pouvez la reprendre."
      : "Les étapes se font l'une après l'autre.";

  return (
    <>
      <ol aria-label="Étapes" className="divide-y divide-border px-4">
        {etapes.map(({ libelle, detail, etat: avancement }, rang) => {
          const [ton, mot] = ETATS[avancement];
          return (
            <li key={libelle} className="flex items-center gap-3 py-3 text-sm">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-semibold"
              >
                {rang + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{libelle}</span>
                <span className="block break-words text-[13px] text-muted-foreground">
                  {detail}
                </span>
              </span>
              <Badge variant={ton}>{mot}</Badge>
            </li>
          );
        })}
      </ol>
      {echec && !finie && (
        <Bandeau ton="anormal" className="mx-4 mb-3">
          {etapes[faites].libelle} : {echec}
        </Bandeau>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm">
        <span role="status" className="text-[13px] text-muted-foreground">
          {enCours ? 'Procédure en cours…' : pied}
        </span>
        {!finie &&
          (doute ? (
            <span
              role="group"
              aria-label="Mener la procédure"
              className="inline-flex flex-wrap items-center gap-2"
            >
              Désactiver {nom} et retirer ses accès ?
              <Button variant="outline" onClick={() => setDoute(false)}>
                Non
              </Button>
              <Button variant="destructive" onClick={mener}>
                Oui, mener la procédure
              </Button>
            </span>
          ) : (
            <Button
              variant="destructive"
              disabled={enCours}
              onClick={() => (echec ? mener() : setDoute(true))}
            >
              {echec ? 'Reprendre la procédure' : 'Mener la procédure'}
            </Button>
          ))}
      </div>
    </>
  );
}

/** Une personne quitte le centre : ses accès se retirent sur un seul écran. */
export function ProcedureDepart() {
  const { user } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { data, isPending, isLoadingError, refetch } = useUsers();

  const partants = (data?.results ?? []).filter(
    (compte) =>
      String(compte.id) !== user?.id &&
      administre(user?.role, compte.role) &&
      !estCompteSupprime(compte),
  );
  const compte = partants.find(({ id }) => String(id) === params.get('compte'));

  return (
    <div className="flex flex-col gap-4">
      <Link
        href={paths.admin.users.getHref()}
        className="cible inline-flex w-fit items-center gap-1.5 text-sm text-text-secondary underline underline-offset-2"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Retour aux utilisateurs
      </Link>
      <section
        aria-label="Un compte quitte le centre"
        className="rounded-xl border border-border bg-card"
      >
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
          <h2 className="flex-1 basis-48 text-base font-semibold">
            Un compte quitte le centre
          </h2>
          {data && (
            <div className="w-full sm:w-80">
              <ChampSaisie
                libelle="Compte"
                valeur={compte ? String(compte.id) : ''}
                onChange={(id) =>
                  router.replace(id ? `${pathname}?compte=${id}` : pathname, {
                    scroll: false,
                  })
                }
                options={partants.map((partant) => ({
                  valeur: String(partant.id),
                  libelle: `${nomDuCompte(partant)} · ${getRoleLabel(partant.role)}${partant.is_active ? '' : ' · désactivé'}`,
                }))}
              />
            </div>
          )}
        </div>
        {isLoadingError ? (
          <Bandeau
            ton="anormal"
            className="m-4"
            action={
              <Button variant="outline" onClick={() => refetch()}>
                Réessayer
              </Button>
            }
          >
            Les comptes n&apos;ont pas pu être chargés.
          </Bandeau>
        ) : isPending ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : compte ? (
          <Etapes key={compte.id} compte={compte} />
        ) : (
          <EtatVide>Choisissez le compte qui quitte le centre.</EtatVide>
        )}
      </section>
    </div>
  );
}
