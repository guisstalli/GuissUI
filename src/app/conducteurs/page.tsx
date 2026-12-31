'use client';

import dayjs from 'dayjs';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  Filter,
  MoreVertical,
  Pencil,
  Search,
  Trash2,
  Truck,
  UserPlus,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import { AppShell as Shell } from '@/app/_shell';
import { CreateExamDialog } from '@/app/create-exam-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown/dropdown';
import { Input } from '@/components/ui/form/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/form/select';
import { KpiCard } from '@/components/ui/kpi-card/kpi-card';
import { Spinner } from '@/components/ui/spinner';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCreateDriver } from '@/features/drivers/api/create-driver';
import { useDeleteDriver } from '@/features/drivers/api/delete-driver';
import { useDrivers } from '@/features/drivers/api/get-drivers';
import { DriverForm } from '@/features/drivers/components/driver-form';
import {
  REGIONS,
  SERVICE_VALUES,
  TYPE_PERMIS_VALUES,
  type Driver,
} from '@/features/drivers/types/schemas';
import { PatientCandidatsHint } from '@/features/patients/components/patient-candidats-hint';
import { PhoneLookupHint } from '@/features/patients/components/phone-lookup-hint';
import { SiteSelector } from '@/features/sites/components/site-selector';
import { useDialogCleanup } from '@/hooks/use-dialog-cleanup';
import { sitePatientPourApi } from '@/utils/site-patient';

const ITEMS_PER_PAGE = 15;

const SERVICE_LABELS: Record<string, string> = {
  Public: 'Public',
  Prive: 'Privé',
  Particulier: 'Particulier',
};
const TYPE_PERMIS_LABELS: Record<string, string> = {
  Leger: 'Léger',
  Lourd: 'Lourd',
  Autres: 'Autres',
};

export default function ConducteursPage() {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [typePermisFilter, setTypePermisFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [driverToDelete, setDriverToDelete] = useState<Driver | null>(null);
  // Conducteur pour lequel on ouvre le choix du site avant de creer l'examen.
  const [driverPourExamen, setDriverPourExamen] = useState<Driver | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useDialogCleanup([showCreateDialog, !!driverToDelete, !!driverPourExamen]);

  const handleSearchChange = useCallback((value: string) => {
    setSearchInput(value);
    setCurrentPage(1);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(value), 300);
  }, []);

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const queryParams = {
    limit: ITEMS_PER_PAGE,
    offset: (currentPage - 1) * ITEMS_PER_PAGE,
    // `debouncedSearch` était calculé, alimentait le bouton « Réinitialiser »…
    // et n'entrait jamais ici : la barre de recherche était donc purement
    // décorative. Le serveur cherche sur nom, prénom, numéro d'identifiant et
    // numéro de permis.
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(serviceFilter ? { service: serviceFilter } : {}),
    ...(typePermisFilter ? { type_permis: typePermisFilter } : {}),
    ...(regionFilter ? { zone_de_residence: regionFilter } : {}),
  };

  const { data, isLoading } = useDrivers({ params: queryParams });

  const { data: allDriversData } = useDrivers({
    params: { limit: 1, offset: 0 },
  });
  const { data: newThisMonthData } = useDrivers({
    params: {
      limit: 1,
      offset: 0,
      date_start: dayjs().startOf('month').format('YYYY-MM-DD'),
    },
  });

  const createMutation = useCreateDriver({
    mutationConfig: { onSuccess: () => setShowCreateDialog(false) },
  });

  const deleteMutation = useDeleteDriver({
    mutationConfig: { onSuccess: () => setDriverToDelete(null) },
  });

  const drivers = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  const totalDrivers = allDriversData?.count ?? 0;
  const newThisMonth = newThisMonthData?.count ?? 0;

  const hasActiveFilters =
    !!serviceFilter ||
    !!typePermisFilter ||
    !!regionFilter ||
    !!debouncedSearch;

  const clearFilters = () => {
    setServiceFilter('');
    setTypePermisFilter('');
    setRegionFilter('');
    setSearchInput('');
    setDebouncedSearch('');
    setCurrentPage(1);
  };

  return (
    <Shell title="Conducteurs">
      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          title="Total conducteurs"
          value={totalDrivers}
          subtitle="inscrits dans le système"
          icon={Truck}
        />
        <KpiCard
          title="Nouveaux ce mois"
          value={newThisMonth}
          subtitle={dayjs().format('MMMM YYYY')}
          icon={CalendarDays}
          className="border-cyan-200 dark:border-cyan-900/40"
        />
        <KpiCard
          title="Résultats filtrés"
          value={totalCount}
          subtitle="selon les filtres actifs"
          icon={UserPlus}
          className="border-blue-200 dark:border-blue-900/40"
        />
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Liste des conducteurs</h2>
            <p className="text-sm text-muted-foreground">
              {totalCount} conducteur{totalCount !== 1 ? 's' : ''} trouvé
              {totalCount !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters((v) => !v)}
            >
              <Filter className="mr-1.5 size-3.5" />
              Filtres
              {hasActiveFilters && (
                <span className="ml-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                  !
                </span>
              )}
            </Button>
            <Button size="sm" onClick={() => setShowCreateDialog(true)}>
              <UserPlus className="mr-1.5 size-3.5" />
              Nouveau conducteur
            </Button>
          </div>
        </div>

        {/* Recherche TOUJOURS visible : c'est l'action la plus frequente sur
            cette liste, et l'enfouir derriere « Filtres » imposait un clic
            avant de pouvoir taper. Les filtres par secteur, permis et region
            restent replies — on les regle rarement. */}
        <div className="relative max-w-sm">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Rechercher un conducteur…"
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>

        {showFilters && (
          <div className="bg-muted/30 rounded-lg border p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Select
                value={serviceFilter}
                onValueChange={(v) => {
                  setServiceFilter(v === '__all__' ? '' : v);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Secteur" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tous les secteurs</SelectItem>
                  {SERVICE_VALUES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {SERVICE_LABELS[v]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={typePermisFilter}
                onValueChange={(v) => {
                  setTypePermisFilter(v === '__all__' ? '' : v);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Type de permis" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tous les permis</SelectItem>
                  {TYPE_PERMIS_VALUES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {TYPE_PERMIS_LABELS[v]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={regionFilter}
                onValueChange={(v) => {
                  setRegionFilter(v === '__all__' ? '' : v);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Région" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Toutes les régions</SelectItem>
                  {REGIONS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {hasActiveFilters && (
              <div className="mt-3 flex justify-end">
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X className="mr-1.5 size-3.5" />
                  Effacer les filtres
                </Button>
              </div>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner />
          </div>
        ) : drivers.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-center">
            <p className="font-medium text-muted-foreground">
              Aucun conducteur trouvé
            </p>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-2"
                onClick={clearFilters}
              >
                Effacer les filtres
              </Button>
            )}
          </div>
        ) : (
          <div className="rounded-lg border bg-card">
            <Table className="bg-card">
              <TableHeader>
                <TableRow>
                  <TableHead>Conducteur</TableHead>
                  <TableHead>N° Permis</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Secteur</TableHead>
                  <TableHead>Région</TableHead>
                  <TableHead>Créé le</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drivers.map((driver) => (
                  // Ligne cliquable menant DIRECTEMENT aux examens : c'est ce
                  // qu'on vient consulter, et il fallait trois clics pour y
                  // arriver (Actions -> Voir -> onglet). `?tab=examens` prime
                  // sur l'onglet memorise (voir usePersistentTabState), donc
                  // l'arrivee est la meme pour qui a deja ouvert une fiche.
                  // Le nom reste un vrai lien,
                  // pour le clavier, l'ouverture dans un nouvel onglet et les
                  // lecteurs d'ecran — un `onClick` sur la ligne n'offre rien
                  // de tout cela.
                  <TableRow
                    key={driver.id}
                    className="cursor-pointer"
                    onClick={() =>
                      router.push(`/conducteurs/${driver.id}?tab=examens`)
                    }
                  >
                    <TableCell className="font-medium">
                      <Link
                        href={`/conducteurs/${driver.id}?tab=examens`}
                        className="hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {driver.patient.full_name}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {driver.patient.numero_identifiant}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {driver.numero_permis}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {TYPE_PERMIS_LABELS[driver.type_permis] ??
                          driver.type_permis}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {SERVICE_LABELS[driver.service] ?? driver.service}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {driver.zone_de_residence}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {dayjs(driver.created).format('DD/MM/YYYY')}
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="size-4" />
                              <span className="sr-only">Actions</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/conducteurs/${driver.id}`}>
                                Voir
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link
                                href={`/conducteurs/${driver.id}?edit=true`}
                              >
                                <Pencil className="mr-2 size-3.5" />
                                Modifier
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDriverPourExamen(driver)}
                              disabled={!driver.patient?.id}
                            >
                              <ClipboardPlus className="mr-2 size-3.5" />
                              Nouvel examen adulte
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => setDriverToDelete(driver)}
                            >
                              <Trash2 className="mr-2 size-3.5" />
                              Supprimer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Page {currentPage} sur {totalPages} ({totalCount} résultats)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Create dialog */}
      <Dialog
        open={showCreateDialog}
        onOpenChange={(open) => {
          if (!open) setShowCreateDialog(false);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-[70%] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nouveau conducteur</DialogTitle>
            <DialogDescription>
              Créer un conducteur et son dossier patient associé.
            </DialogDescription>
          </DialogHeader>
          <DriverForm
            onSubmit={({ patient, ...conducteur }) => {
              const { site, site_inconnu_motif: motif, ...identite } = patient;
              createMutation.mutate({
                ...conducteur,
                patient: {
                  ...identite,
                  ...sitePatientPourApi({ site, site_inconnu_motif: motif }),
                },
              });
            }}
            isPending={createMutation.isPending}
            // Composé ici : `features/drivers` ne peut pas importer
            // `features/patients` (import inter-features interdit).
            phoneHint={(numero) => <PhoneLookupHint phoneNumber={numero} />}
            doublonHint={(patient) => <PatientCandidatsHint {...patient} />}
            selecteurSite={(site, changer) => (
              <SiteSelector value={site} onChange={changer} />
            )}
          />
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog
        open={!!driverToDelete}
        onOpenChange={(open) => {
          if (!open) setDriverToDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="size-5" />
              Supprimer le conducteur
            </DialogTitle>
            <DialogDescription>
              Voulez-vous supprimer{' '}
              <span className="font-semibold">
                {driverToDelete?.patient.full_name}
              </span>{' '}
              ? Cette action est{' '}
              <span className="font-semibold text-destructive">
                irréversible
              </span>
              .
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDriverToDelete(null)}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() =>
                driverToDelete && deleteMutation.mutate(driverToDelete.id)
              }
            >
              {deleteMutation.isPending ? 'Suppression…' : 'Supprimer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Choix du site AVANT creation. Le menu creait l'examen directement :
          il naissait donc sans site, et la colonne « Site » restait vide a
          vie alors que `site_id` est accepte par le serveur. Meme dialogue
          que les fiches patient et conducteur — un seul endroit ou la regle
          « un examen a toujours un lieu » est ecrite. */}
      {driverPourExamen?.patient?.id && (
        <CreateExamDialog
          open
          onOpenChange={(ouvert) => !ouvert && setDriverPourExamen(null)}
          patientId={driverPourExamen.patient.id}
          patientFullName={driverPourExamen.patient.full_name}
          isAdult
          onCreated={(exam) => {
            setDriverPourExamen(null);
            router.push(`/exams/adult/${exam.id}`);
          }}
        />
      )}
    </Shell>
  );
}
