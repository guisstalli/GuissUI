'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs/tabs';

import { useSenders } from '../api/get-senders';
import { useComptes } from '../api/get-users';
import { CHANNEL_LABELS, CHANNELS, type AllowedSender } from '../types';

import { ComptesRelies } from './comptes-relies';
import { Messages } from './messages';
import { RelierCanal } from './relier-canal';

const estActive = ({ confirmed }: AllowedSender) => confirmed;

function CarteCanal({
  libelle,
  liaisons,
}: {
  libelle: string;
  liaisons: AllowedSender[];
}) {
  const actives = liaisons.filter(estActive).length;
  const attente = liaisons.length - actives;
  return (
    <section
      aria-label={libelle}
      className="flex flex-col items-start gap-1.5 rounded-xl border border-border bg-card px-5 py-4 shadow-sm"
    >
      <h2 className="text-sm font-medium text-text-secondary">{libelle}</h2>
      <Badge variant={actives ? 'succes' : 'neutre'}>
        {actives ? 'Actif' : 'Inactif'}
      </Badge>
      <p className="text-xs text-muted-foreground">
        {actives
          ? `${actives} ${actives > 1 ? 'comptes reliés' : 'compte relié'}`
          : 'Aucun compte relié'}
        {attente > 0 && ` · ${attente} en attente`}
      </p>
    </section>
  );
}

/** Canaux de l'assistant : qui peut lui écrire, et ce qui a circulé. */
export function Canaux({ monAdresse }: { monAdresse: string | undefined }) {
  const liaisons = useSenders();
  const comptes = useComptes();
  const [onglet, setOnglet] = useState('comptes');

  const noms = new Map(comptes.data?.map(({ id, nom }) => [id, nom]));
  const nomDe = ({ user_id, user_email }: AllowedSender) =>
    noms.get(user_id) ?? user_email;

  return (
    <div className="flex flex-col gap-5">
      {liaisons.isPending ? (
        <Skeleton className="h-28 max-w-[900px] rounded-xl" />
      ) : (
        liaisons.data && (
          <div className="grid max-w-[900px] gap-4 sm:grid-cols-2">
            {CHANNELS.map((canal) => (
              <CarteCanal
                key={canal}
                libelle={CHANNEL_LABELS[canal]}
                liaisons={liaisons.data.filter(
                  ({ channel }) => channel === canal,
                )}
              />
            ))}
          </div>
        )
      )}

      {liaisons.isError && (
        <Bandeau
          ton="anormal"
          action={
            <Button
              variant="outline"
              size="sm"
              disabled={liaisons.isFetching}
              onClick={() => liaisons.refetch()}
            >
              Réessayer
            </Button>
          }
        >
          Impossible de charger les comptes reliés.
        </Bandeau>
      )}

      <Tabs
        value={onglet}
        onValueChange={setOnglet}
        className="rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList aria-label="Canaux IA">
            <TabsTrigger value="comptes">Comptes reliés</TabsTrigger>
            <TabsTrigger value="messages">Messages</TabsTrigger>
          </TabsList>
          {onglet === 'comptes' && (
            <RelierCanal
              comptes={comptes.data ?? []}
              comptesEnEchec={comptes.isError}
              monAdresse={monAdresse}
            />
          )}
        </div>
        <TabsContent value="comptes" className="mt-3">
          {liaisons.data && (
            <ComptesRelies liaisons={liaisons.data} nomDe={nomDe} />
          )}
        </TabsContent>
        <TabsContent value="messages" className="mt-3">
          <Messages liaisons={liaisons.data ?? []} nomDe={nomDe} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
