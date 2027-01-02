'use client';

import { useState, type ReactNode } from 'react';

import { Badge } from '@/components/ui/badge/badge';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs/tabs';
import { cn } from '@/utils/cn';

import { useAAppeler } from '../../api/get-a-appeler';
import { useUnreadCount } from '../../api/get-unread-count';

import { AAppelerListe } from './a-appeler-liste';
import { EnvoisJournal } from './envois-journal';
import { PourMoiListe } from './pour-moi-liste';

const VUES = ['a-appeler', 'pour-moi', 'envois'] as const;
type Vue = (typeof VUES)[number];

const VUES_RESERVEES: readonly Vue[] = ['a-appeler', 'envois'];

const CLASSE_CARTE = 'mt-3 overflow-hidden rounded-xl border bg-card';

type CentreNotificationsProps = {
  /** Permission `notifications.appels` : ouvre « À appeler » et « Envois ». */
  peutAppeler: boolean;
  vueInitiale?: string | null;
  onVue?: (vue: string) => void;
  /** À droite des vues : lien vers les réglages. */
  actions?: ReactNode;
};

function Compteur({
  nombre,
  urgent,
}: {
  /** `undefined` : inconnu (chargement ou échec). On n'écrit alors rien. */
  nombre: number | undefined;
  urgent?: boolean;
}) {
  if (!nombre) return null;
  return (
    <Badge
      variant="secondary"
      className={cn(
        'px-2 tabular-nums',
        urgent && 'bg-danger-subtle text-red-800 dark:text-red-200',
      )}
    >
      {nombre}
    </Badge>
  );
}

export function CentreNotifications({
  peutAppeler,
  vueInitiale,
  onVue,
  actions,
}: CentreNotificationsProps) {
  const [choisie, setChoisie] = useState(vueInitiale);
  const { data: aAppeler, isError: appelsEnEchec } = useAAppeler({
    enabled: peutAppeler,
  });
  const { data: nonLues } = useUnreadCount();

  const permises = VUES.filter(
    (vue) => peutAppeler || !VUES_RESERVEES.includes(vue),
  );
  const vue = permises.find((permise) => permise === choisie) ?? permises[0];

  const changer = (nouvelle: string) => {
    setChoisie(nouvelle);
    onVue?.(nouvelle);
  };

  return (
    <Tabs value={vue} onValueChange={changer}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList aria-label="Vues des notifications">
          {peutAppeler && (
            <TabsTrigger value="a-appeler">
              À appeler
              <Compteur
                nombre={appelsEnEchec ? undefined : aAppeler?.count}
                urgent
              />
            </TabsTrigger>
          )}
          <TabsTrigger value="pour-moi">
            Pour moi
            <Compteur nombre={nonLues?.count} />
          </TabsTrigger>
          {peutAppeler && <TabsTrigger value="envois">Envois</TabsTrigger>}
        </TabsList>
        {actions}
      </div>
      {peutAppeler && (
        <TabsContent value="a-appeler" className={CLASSE_CARTE}>
          <AAppelerListe />
        </TabsContent>
      )}
      <TabsContent value="pour-moi" className={CLASSE_CARTE}>
        <PourMoiListe />
      </TabsContent>
      {peutAppeler && (
        <TabsContent value="envois" className={CLASSE_CARTE}>
          <EnvoisJournal />
        </TabsContent>
      )}
    </Tabs>
  );
}
