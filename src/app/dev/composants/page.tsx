'use client';

import { useEffect, useRef, useState } from 'react';

import { AppShell as Shell } from '@/app/_shell';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications/notifications-store';
import {
  SavedButton,
  useSavedStatus,
} from '@/components/ui/saved-button/saved-button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { StepTransition } from '@/components/ui/step-transition/step-transition';
import { Switch } from '@/components/ui/switch';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs/tabs';
import { useSoleilStore } from '@/stores/soleil-store';

const PALETTE = [
  { nom: 'Fond', classe: 'bg-background border' },
  { nom: 'Carte', classe: 'bg-card border' },
  { nom: 'Texte', classe: 'bg-foreground' },
  { nom: 'Bordure', classe: 'bg-border' },
  { nom: 'Primaire', classe: 'bg-primary' },
  { nom: 'Primaire pâle', classe: 'bg-primary-subtle border' },
  { nom: 'Succès', classe: 'bg-success' },
  { nom: 'Avertissement', classe: 'bg-warning' },
  { nom: 'Danger', classe: 'bg-danger' },
  { nom: 'Information', classe: 'bg-info' },
];

const ETAPES = ['Identité', 'Acuité', 'Conclusion'];

function Section({
  titre,
  children,
}: {
  titre: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 border-t border-border pt-6">
      <h2 className="text-xl font-semibold">{titre}</h2>
      {children}
    </section>
  );
}

function EtapesDemo() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const aller = (pas: 1 | -1) => {
    setDirection(pas);
    setIndex((i) => Math.min(ETAPES.length - 1, Math.max(0, i + pas)));
  };

  return (
    <div className="space-y-3">
      <div className="min-h-16 border border-border bg-card p-4">
        <StepTransition stepKey={ETAPES[index]} direction={direction}>
          <p className="text-lg">
            Étape {index + 1} sur {ETAPES.length} : {ETAPES[index]}
          </p>
        </StepTransition>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          disabled={index === 0}
          onClick={() => aller(-1)}
        >
          Précédent
        </Button>
        <Button disabled={index === ETAPES.length - 1} onClick={() => aller(1)}>
          Suivant
        </Button>
      </div>
    </div>
  );
}

function EnregistreDemo() {
  const { status, markSaving, markSaved } = useSavedStatus();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const enregistrer = () => {
    markSaving();
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(markSaved, 400);
  };

  return (
    <SavedButton status={status} onClick={enregistrer}>
      Enregistrer l’examen
    </SavedButton>
  );
}

function SoleilDemo() {
  const actif = useSoleilStore((s) => s.actif);
  const toggle = useSoleilStore((s) => s.toggle);

  return (
    <div className="flex items-center gap-3">
      <Switch
        checked={actif}
        onCheckedChange={toggle}
        aria-label="Mode plein soleil"
      />
      <span className="text-sm text-muted-foreground">
        Fond blanc, texte noir, bordures plus marquées, cibles de 44 px pour la
        tablette en campagne.
      </span>
    </div>
  );
}

export default function ComposantsPage() {
  const addNotification = useNotifications((s) => s.addNotification);

  return (
    <Shell title="Contrôle des composants">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="space-y-1">
          <h1 className="sr-only">Contrôle des composants</h1>
          <p className="text-3xl font-semibold">Composants</p>
          <p className="text-muted-foreground">
            Page de contrôle de la charte v13 : jetons, composants de base et
            fonctions transverses. Non liée au menu.
          </p>
        </header>

        <Section titre="Palette">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PALETTE.map(({ nom, classe }) => (
              <li key={nom} className="flex items-center gap-2 text-sm">
                <span className={`size-8 rounded-sm ${classe}`} aria-hidden />
                {nom}
              </li>
            ))}
          </ul>
        </Section>

        <Section titre="Boutons">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Action principale</Button>
            <Button variant="outline">Secondaire</Button>
            <Button variant="secondary">Neutre</Button>
            <Button variant="ghost">Discret</Button>
            <Button variant="destructive">Supprimer</Button>
            <Button variant="link">Lien</Button>
            <Button disabled>Indisponible</Button>
            <Button isLoading>Envoi</Button>
          </div>
        </Section>

        <Section titre="Champs">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 text-sm font-semibold">
              <label htmlFor="dev-nom">Nom du patient</label>
              <Input id="dev-nom" placeholder="Ndiaye" />
            </div>
            <div className="space-y-1.5 text-sm font-semibold">
              <label htmlFor="dev-invalide">Valeur invalide</label>
              <Input id="dev-invalide" aria-invalid defaultValue="9/10 ?" />
            </div>
            <div className="space-y-1.5 text-sm font-semibold">
              <span id="lbl-site">Site</span>
              <Select defaultValue="thies">
                <SelectTrigger aria-labelledby="lbl-site" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="thies">Thiès</SelectItem>
                  <SelectItem value="dakar">Dakar</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Section>

        <Section titre="Cartes">
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle>Examens à relire</CardTitle>
              <CardDescription>
                Carte blanche, coins arrondis, ombre légère.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold tabular-nums">
                7{' '}
                <span className="text-base text-muted-foreground">sur 12</span>
              </p>
            </CardContent>
          </Card>
        </Section>

        <Section titre="Badges">
          <div className="flex flex-wrap gap-2">
            <Badge>Défaut</Badge>
            <Badge variant="secondary">Secondaire</Badge>
            <Badge variant="destructive">Destructif</Badge>
            <Badge variant="outline">Contour</Badge>
          </div>
        </Section>

        <Section titre="Onglets">
          <Tabs defaultValue="resume">
            <TabsList>
              <TabsTrigger value="resume">Résumé</TabsTrigger>
              <TabsTrigger value="examens">Examens</TabsTrigger>
              <TabsTrigger value="historique">Historique</TabsTrigger>
            </TabsList>
            <TabsContent value="resume" className="pt-3">
              Contenu du résumé.
            </TabsContent>
            <TabsContent value="examens" className="pt-3">
              Contenu des examens.
            </TabsContent>
            <TabsContent value="historique" className="pt-3">
              Contenu de l’historique.
            </TabsContent>
          </Tabs>
        </Section>

        <Section titre="Notifications">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['success', 'Examen enregistré'],
                ['info', 'Synchronisation en cours'],
                ['warning', 'Valeur à vérifier'],
                ['error', 'Échec de l’envoi'],
              ] as const
            ).map(([type, title]) => (
              <Button
                key={type}
                variant="outline"
                size="sm"
                onClick={() =>
                  addNotification({
                    type,
                    title,
                    message: 'Exemple de message court.',
                  })
                }
              >
                {title}
              </Button>
            ))}
          </div>
        </Section>

        <Section titre="Transition d’étape">
          <EtapesDemo />
        </Section>

        <Section titre="Retour « Enregistré »">
          <EnregistreDemo />
        </Section>

        <Section titre="Plein soleil">
          <SoleilDemo />
        </Section>
      </div>
    </Shell>
  );
}
