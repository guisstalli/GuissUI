'use client';

import { Check, Search, Users } from 'lucide-react';
import { useRef, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Initiales } from '@/components/ui/initiales/initiales';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';
import { Skeleton } from '@/components/ui/skeleton';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';
import { TruncationNotice } from '@/components/ui/truncation-notice/truncation-notice';
import { ecrireTelephone } from '@/utils/fiche-patient';

import { usePointer } from '../api/checkin';
import { useInscriptions } from '../api/get-inscriptions';
import type { Inscription } from '../types/inscription';
import { correspond } from '../utils/chercher-inscrit';

import { AnnulerPointageDialog } from './annuler-pointage-dialog';

const ETATS = {
  inscrit: { libelle: 'Inscrit', variante: 'info' },
  present: { libelle: 'Présent', variante: 'succes' },
  absent: { libelle: 'Absent', variante: 'neutre' },
  annule: { libelle: 'Annulé', variante: 'danger' },
} as const;

const nomDe = ({ prenom, nom }: Inscription) => `${prenom} ${nom}`;

const heureDe = (date: string) =>
  new Date(date).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

interface TableInscritsProps {
  eventId: number;
  /** On ne pointe, et on n'annule un pointage, que pendant l'événement. */
  enCours: boolean;
}

/** Chercher une personne, la pointer. Entrée suffit si une seule correspond. */
export function TableInscrits({ eventId, enCours }: TableInscritsProps) {
  const champ = useRef<HTMLInputElement>(null);
  const [recherche, setRecherche] = useState('');
  const [aAnnuler, setAAnnuler] = useState<Inscription | null>(null);
  const { addNotification } = useNotifications();
  const { data, isPending, isError, refetch } = useInscriptions(eventId);
  const pointer = usePointer(eventId);

  // Une inscription annulée n'est ni attendue ni manquée.
  const attendus = (data?.results ?? []).filter((i) => i.statut !== 'annule');
  const trouves = attendus.filter((i) => correspond(i, recherche));
  // Un homonyme, même déjà présent ou pas encore lu, oblige à choisir la ligne.
  const sansHomonyme =
    trouves.length === 1 && data?.results.length === data?.count;
  const seul =
    recherche.trim() &&
    enCours &&
    sansHomonyme &&
    trouves[0].statut === 'inscrit' &&
    !pointer.isPending
      ? trouves[0]
      : null;

  const marquerPresent = (inscription: Inscription) =>
    pointer.mutate(inscription, {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: `Pointé : ${nomDe(inscription)}`,
        });
        setRecherche('');
        champ.current?.focus();
      },
    });

  return (
    <section
      aria-labelledby="titre-pointage"
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
        <h2 id="titre-pointage" className="text-[15px] font-semibold">
          Pointage
        </h2>
        <div className="relative w-full sm:w-80">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            ref={champ}
            type="search"
            autoComplete="off"
            aria-label="Chercher un inscrit"
            placeholder="Nom, téléphone ou numéro d'inscription"
            className="pl-8"
            value={recherche}
            onChange={(e) => {
              setRecherche(e.target.value);
              pointer.reset();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && seul) marquerPresent(seul);
            }}
          />
        </div>
        <span role="status">
          {seul && <Badge variant="info">Entrée : pointer {nomDe(seul)}</Badge>}
        </span>
      </div>

      {pointer.isError && (
        <Bandeau ton="anormal" className="mx-4 mt-3">
          {pointer.variables && `${nomDe(pointer.variables)} : `}
          {pointer.error.message || "le pointage n'a pas été enregistré."}
        </Bandeau>
      )}
      <TruncationNotice shown={data?.results.length ?? 0} total={data?.count} />

      {isPending ? (
        <div role="status" className="space-y-2 p-4">
          <span className="sr-only">Chargement des inscrits</span>
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-11" />
          ))}
        </div>
      ) : isError ? (
        <Bandeau
          ton="anormal"
          className="m-4"
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Réessayer
            </Button>
          }
        >
          Les inscrits n&apos;ont pas pu être chargés.
        </Bandeau>
      ) : trouves.length === 0 ? (
        <EtatVide
          icone={Users}
          action={
            recherche.trim() && (
              <Button variant="outline" onClick={() => setRecherche('')}>
                Effacer la recherche
              </Button>
            )
          }
        >
          {recherche.trim()
            ? 'Aucun inscrit ne correspond.'
            : 'Personne n’est inscrit pour l’instant.'}
        </EtatVide>
      ) : (
        <Table>
          <caption className="sr-only">Inscrits</caption>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Inscrit</TableHead>
              <TableHead className="hidden md:table-cell">Téléphone</TableHead>
              <TableHead className="hidden lg:table-cell">N°</TableHead>
              <TableHead>État</TableHead>
              {enCours && (
                <TableHead className="pr-4 text-right">Pointage</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {trouves.map((inscription) => (
              <TableRow key={inscription.id} className="h-12">
                <TableCell className="pl-4">
                  <span className="flex items-center gap-2.5">
                    <Initiales
                      nom={nomDe(inscription)}
                      className="hidden sm:inline-flex"
                    />
                    <span>
                      <span className="block font-semibold">
                        {nomDe(inscription)}
                      </span>
                      <span className="block text-xs tabular-nums text-muted-foreground md:hidden">
                        {ecrireTelephone(inscription.phone_number)}
                      </span>
                    </span>
                  </span>
                </TableCell>
                <TableCell className="hidden whitespace-nowrap tabular-nums text-muted-foreground md:table-cell">
                  {ecrireTelephone(inscription.phone_number) || '—'}
                </TableCell>
                <TableCell className="hidden whitespace-nowrap tabular-nums text-muted-foreground lg:table-cell">
                  {inscription.numero_inscription}
                </TableCell>
                <TableCell>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={ETATS[inscription.statut].variante}>
                      {ETATS[inscription.statut].libelle}
                    </Badge>
                    {inscription.presente_at && (
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {heureDe(inscription.presente_at)}
                      </span>
                    )}
                  </span>
                </TableCell>
                {enCours && (
                  <TableCell className="pr-4 text-right">
                    {inscription.statut === 'inscrit' && (
                      <Button
                        variant="outline"
                        icon={<Check aria-hidden="true" />}
                        aria-label={`Présent : ${nomDe(inscription)}`}
                        disabled={pointer.isPending}
                        onClick={() => marquerPresent(inscription)}
                      >
                        Présent
                      </Button>
                    )}
                    {inscription.statut === 'present' && (
                      <Button
                        variant="ghost"
                        className="h-auto min-h-8 whitespace-normal text-muted-foreground"
                        aria-label={`Annuler le pointage de ${nomDe(inscription)}`}
                        onClick={() => setAAnnuler(inscription)}
                      >
                        Annuler le pointage
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {aAnnuler && (
        <AnnulerPointageDialog
          eventId={eventId}
          inscriptionId={aAnnuler.id}
          participant={nomDe(aAnnuler)}
          onClose={() => setAAnnuler(null)}
        />
      )}
    </section>
  );
}
