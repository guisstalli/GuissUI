'use client';

import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { AppShell as Shell } from '@/app/_shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/form';
import { KpiCard } from '@/components/ui/kpi-card/kpi-card';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useChildExams } from '@/features/exams/api/child/get-child-exams';
import type { ExamsQueryParams } from '@/features/exams/types/types';

const ITEMS_PER_PAGE = 10;

export default function ChildExamsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Debounce search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      if (searchQuery !== debouncedSearch) {
        setCurrentPage(1);
      }
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, debouncedSearch]);

  // Construire les paramètres de requête
  const queryParams: ExamsQueryParams = {
    limit: ITEMS_PER_PAGE,
    offset: (currentPage - 1) * ITEMS_PER_PAGE,
    ...(debouncedSearch && { search: debouncedSearch }),
    ordering: '-created',
  };

  const {
    data: examsData,
    isLoading,
    isError,
    refetch,
  } = useChildExams({ params: queryParams });

  const { data: allExamsData } = useChildExams({
    params: { limit: 1, offset: 0 },
  });
  const { data: completedExamsData } = useChildExams({
    params: { limit: 1, offset: 0, is_completed: true },
  });

  const exams = examsData?.results ?? [];
  const totalCount = examsData?.count ?? 0;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  const totalExams = allExamsData?.count ?? 0;
  const completedExams = completedExamsData?.count ?? 0;
  const inProgressExams = totalExams - completedExams;

  const handleStatusFilter = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  // Filtrage côté client pour le statut (basé sur reflet_pupillaire et fo)
  const filteredExams =
    statusFilter === 'all'
      ? exams
      : exams.filter((exam) => {
          const isComplete = exam.reflet_pupillaire && exam.fo;
          return statusFilter === 'complete' ? isComplete : !isComplete;
        });

  return (
    <Shell title="Examens Enfants">
      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          title="Total examens"
          value={totalExams}
          subtitle="depuis le début"
          icon={ClipboardList}
        />
        <KpiCard
          title="Complétés"
          value={completedExams}
          subtitle={
            totalExams > 0
              ? `${Math.round((completedExams / totalExams) * 100)}% du total`
              : '—'
          }
          icon={CheckCircle2}
          className="border-emerald-200 dark:border-emerald-900/40"
        />
        <KpiCard
          title="En cours"
          value={inProgressExams}
          subtitle="examens non finalisés"
          icon={Clock}
          className="border-amber-200 dark:border-amber-900/40"
        />
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-center gap-3 sm:gap-4">
        <div className="relative w-full max-w-sm sm:w-auto sm:min-w-56 sm:flex-1">
          <Search
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            placeholder="Rechercher par patient ou numéro d'examen..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Rechercher des examens"
          />
        </div>

        <Select value={statusFilter} onValueChange={handleStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filtrer par statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="complete">Complété</SelectItem>
            <SelectItem value="in-progress">En cours</SelectItem>
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          size="icon"
          onClick={() => refetch()}
          disabled={isLoading}
        >
          <RefreshCw
            className={`size-4 ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span className="sr-only">Rafraîchir</span>
        </Button>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="flex h-64 flex-col items-center justify-center gap-4">
          <p className="text-destructive">
            Erreur lors du chargement des examens
          </p>
          <Button variant="outline" onClick={() => refetch()}>
            Réessayer
          </Button>
        </div>
      )}

      {/* Exams Table */}
      {!isLoading && !isError && (
        <>
          <div className="rounded-lg border border-border bg-card">
            <Table className="bg-card">
              <TableHeader>
                <TableRow>
                  <TableHead>N° Examen</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Site</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Reflet Pupillaire</TableHead>
                  <TableHead>Fond d&apos;œil</TableHead>
                  <TableHead>Dernière mise à jour</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExams.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="h-24 text-center text-muted-foreground"
                    >
                      Aucun examen trouvé.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredExams.map((exam) => {
                    const isComplete = exam.reflet_pupillaire && exam.fo;
                    return (
                      <TableRow key={exam.id}>
                        <TableCell className="font-mono text-sm text-muted-foreground">
                          {exam.numero_examen}
                        </TableCell>
                        <TableCell>
                          <Link
                            href={`/patients/${exam.patient}`}
                            className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {exam.patient_name}
                          </Link>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {exam.site_libelle || '—'}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(exam.created).toLocaleDateString('fr-FR')}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              exam.reflet_pupillaire === 'normal'
                                ? 'outline'
                                : exam.reflet_pupillaire === 'anormal'
                                  ? 'destructive'
                                  : 'secondary'
                            }
                            className="text-xs"
                          >
                            {exam.reflet_pupillaire ?? 'Non évalué'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              exam.fo === 'normal'
                                ? 'outline'
                                : exam.fo === 'anormal'
                                  ? 'destructive'
                                  : 'secondary'
                            }
                            className="text-xs"
                          >
                            {exam.fo ?? 'Non évalué'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(exam.modified).toLocaleString('fr-FR')}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/exams/child/${exam.id}`}>
                              {isComplete ? 'Voir' : 'Continuer'}
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Affichage de {filteredExams.length} sur {totalCount} examens
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="mr-1 size-4" aria-hidden="true" />
                Précédent
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {currentPage} sur {totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage >= totalPages}
              >
                Suivant
                <ChevronRight className="ml-1 size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}
    </Shell>
  );
}
