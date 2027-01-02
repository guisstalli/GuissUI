'use client';

import { CalendarOff, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';

import { AppShell as Shell } from '@/app/_shell';
import { Badge } from '@/components/ui/badge/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import { CarteGraphique } from '@/components/ui/carte-graphique/carte-graphique';
import { COULEUR_SERIE } from '@/components/ui/carte-graphique/series';
import {
  ChampSaisie,
  LigneLue,
} from '@/components/ui/champ-saisie/champ-saisie';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Initiales } from '@/components/ui/initiales/initiales';
import { Input } from '@/components/ui/input';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { LienExplorer } from '@/components/ui/lien-explorer/lien-explorer';
import { LigneLien, ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { useNotifications } from '@/components/ui/notifications/notifications-store';
import { OngletsLiens } from '@/components/ui/onglets-liens/onglets-liens';
import { PastillePassage } from '@/components/ui/pastille-passage/pastille-passage';
import { PhraseLecture } from '@/components/ui/phrase-lecture/phrase-lecture';
import { PiedPages } from '@/components/ui/pied-pages/pied-pages';
import {
  PuceFiltre,
  PuceRetirable,
} from '@/components/ui/puce-filtre/puce-filtre';
import {
  SavedButton,
  useSavedStatus,
} from '@/components/ui/saved-button/saved-button';
import { Segments } from '@/components/ui/segments/segments';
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

const TYPES_EXAMEN = [
  { cle: 'adulte', libelle: 'Adultes', total: 24 },
  { cle: 'enfant', libelle: 'Enfants', total: 15 },
  { cle: 'conducteur', libelle: 'Conducteurs', total: 11 },
] as const;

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

function SegmentsDemo() {
  const [etat, setEtat] = useState<'tous' | 'cours' | 'fini'>('tous');
  const [reponse, setReponse] = useState<'oui' | 'non' | null>(null);
  const [site, setSite] = useState(true);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Segments
        libelle="Filtrer par état"
        options={[
          { valeur: 'tous', libelle: 'Tous', compte: 12 },
          { valeur: 'cours', libelle: 'En cours', compte: 5 },
          { valeur: 'fini', libelle: 'Terminés', compte: 7 },
        ]}
        valeur={etat}
        onChange={setEtat}
      />
      <Segments
        libelle="Sous cycloplégie ?"
        usage="reponse"
        options={[
          { valeur: 'oui', libelle: 'Oui' },
          { valeur: 'non', libelle: 'Non' },
        ]}
        valeur={reponse}
        onChange={setReponse}
      />
      <PuceFiltre actif={site} onClick={() => setSite((v) => !v)}>
        Site du jour
      </PuceFiltre>
      <PuceRetirable
        libelleRetrait="Retirer le filtre Thiès"
        onRetirer={() => undefined}
      >
        Thiès
      </PuceRetirable>
    </div>
  );
}

function GraphiqueDemo() {
  return (
    <CarteGraphique
      titre="Examens par type"
      sousTitre="Données inventées"
      effectif={{ valeur: 50, unite: 'examens' }}
      lien={<LienExplorer href="/exams">Voir les examens</LienExplorer>}
      legende={TYPES_EXAMEN.map(({ cle, libelle }) => ({
        libelle,
        couleur: COULEUR_SERIE[cle],
      }))}
      lecture="Près de la moitié des examens concernent des adultes."
      tableau={{
        colonnes: ['Type', 'Examens'],
        lignes: TYPES_EXAMEN.map(({ libelle, total }) => [libelle, total]),
      }}
    >
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={TYPES_EXAMEN.map(({ cle, libelle, total }) => ({
              libelle,
              total,
              fill: COULEUR_SERIE[cle],
            }))}
          >
            <XAxis dataKey="libelle" fontSize={12} tickLine={false} />
            <YAxis fontSize={11} width={28} tickLine={false} axisLine={false} />
            <Bar dataKey="total" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </CarteGraphique>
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
    <Shell
      title="Contrôle des composants"
      fil={[{ libelle: 'Tableau de bord', href: '/tableau-de-bord' }]}
      info="Information à droite du titre"
      soleil
    >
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
          <div className="flex items-center gap-2 text-sm">
            <Checkbox id="dev-case" />
            <label htmlFor="dev-case">Site inconnu</label>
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
          <div className="flex flex-wrap gap-2">
            <Badge variant="neutre">Par défaut</Badge>
            <Badge variant="info">Information</Badge>
            <Badge variant="succes">Complet</Badge>
            <Badge variant="alerte">Incomplet</Badge>
            <Badge variant="danger">Danger</Badge>
            <Badge variant="adulte">Adulte</Badge>
            <Badge variant="enfant">Enfant</Badge>
            <Badge variant="conducteur">Conducteur</Badge>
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

        <Section titre="Onglets soulignés">
          <Tabs defaultValue="acuite">
            <TabsList variant="ligne">
              <TabsTrigger value="acuite">Acuité visuelle</TabsTrigger>
              <TabsTrigger value="refraction">Réfraction</TabsTrigger>
            </TabsList>
            <TabsContent value="acuite" className="pt-3">
              Onglets d’une même page.
            </TabsContent>
            <TabsContent value="refraction" className="pt-3">
              Second panneau.
            </TabsContent>
          </Tabs>
          <OngletsLiens
            libelle="Onglets qui changent d’adresse"
            liens={[
              { href: '#etape-1', libelle: 'Étape faite', fait: true },
              { href: '#etape-2', libelle: 'Étape en cours', actif: true },
            ]}
          />
        </Section>

        <Section titre="Segments et puces de filtre">
          <SegmentsDemo />
        </Section>

        <Section titre="Chiffres">
          <LibelleSection>Petit titre de groupe</LibelleSection>
          <div className="grid gap-4 sm:grid-cols-4">
            <Chiffre
              valeur={11}
              unite="sur 20"
              libelle="présents"
              sousTexte="Aujourd’hui, tous les sites"
            />
            <Chiffre
              valeur={4}
              libelle="à relire"
              ton="surveiller"
              href="/a-relire"
            />
            <Chiffre valeur={2} libelle="à orienter" ton="anormal" />
            <Chiffre valeur={undefined} libelle="non chargé" />
          </div>
        </Section>

        <Section titre="Lignes cliquables">
          <ListeLignes aria-label="Exemple de liste">
            {(
              [
                ['P-001', 'courant', 'En cours', 'alerte'],
                ['P-002', 'attente', 'En attente', 'neutre'],
                ['P-003', 'fini', 'Terminé', 'succes'],
              ] as const
            ).map(([numero, etat, libelle, badge]) => (
              <li key={numero}>
                <LigneLien
                  href="/exams"
                  chevron
                  className="grid-cols-[76px_minmax(0,1fr)_auto]"
                >
                  <PastillePassage numero={numero} etat={etat} />
                  <span className="truncate font-semibold">Patient fictif</span>
                  <Badge variant={badge}>{libelle}</Badge>
                </LigneLien>
              </li>
            ))}
          </ListeLignes>
        </Section>

        <Section titre="Personnes et fiches">
          <div className="flex gap-2">
            <Initiales nom="Patient Adulte" type="adulte" />
            <Initiales nom="Patient Enfant" type="enfant" />
            <Initiales nom="Patient Conducteur" type="conducteur" />
          </div>
          <dl>
            <LigneLue libelle="Valable jusqu’au" avis="Permis expiré.">
              01/01/2020
            </LigneLue>
            <LigneLue libelle="Téléphone" />
          </dl>
          <ChampSaisie
            disposition="ligne"
            libelle="Nom"
            valeur=""
            onChange={() => undefined}
            erreur="Écrivez le nom."
          />
          <PiedPages
            page={2}
            pages={3}
            onPrecedent={() => undefined}
            onSuivant={() => undefined}
          />
        </Section>

        <Section titre="Messages dans la page">
          <Bandeau icone={TriangleAlert}>Trois valeurs à relire.</Bandeau>
          <Bandeau ton="anormal">
            Chargement des chiffres impossible. Les chiffres ne sont pas des
            zéros : ils sont indisponibles.
          </Bandeau>
          <PhraseLecture>
            Une phrase de lecture dit ce que montrent les chiffres au-dessus.
          </PhraseLecture>
          <EtatVide
            icone={CalendarOff}
            action={<Button variant="outline">Voir tous les événements</Button>}
          >
            Aucun événement dans cet état.
          </EtatVide>
        </Section>

        <Section titre="Graphique">
          <GraphiqueDemo />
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
