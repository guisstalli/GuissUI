'use client';

import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Link2,
  LogIn,
  MapPin,
  MoreVertical,
  QrCode,
  Search,
  Truck,
  Undo2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { AppShell as Shell } from '@/app/_shell';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown/dropdown';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';
import { Skeleton } from '@/components/ui/skeleton';
import { TruncationNotice } from '@/components/ui/truncation-notice/truncation-notice';
import {
  DriverRecordDialog,
  type DriverEssentials,
} from '@/features/drivers/components/driver-record-dialog';
import { useCheckin } from '@/features/events/api/checkin';
import { useConvertToPatient } from '@/features/events/api/convert-to-patient';
import { useEvent } from '@/features/events/api/get-event';
import {
  useEventStats,
  useInscriptions,
} from '@/features/events/api/get-inscriptions';
import { useEventQRCode } from '@/features/events/api/get-qr-code';
import { AnnulerPointageDialog } from '@/features/events/components/annuler-pointage-dialog';
import type { PatientExistant } from '@/features/events/types/schemas';
import { useDialogCleanup } from '@/hooks/use-dialog-cleanup';
import { usePersistentTabState } from '@/hooks/use-persistent-tab-state';
import { cn } from '@/lib/utils';

interface Inscription {
  id: number;
  numero_inscription: string;
  nom: string;
  prenom: string;
  phone_number: string | null;
  date_de_naissance: string | null;
  sex: 'H' | 'F' | 'A' | null;
  statut: 'inscrit' | 'present' | 'absent' | 'annule';
  patient_id: number | null;
  /**
   * Patient portant DÉJÀ ce numéro de téléphone (unique en base) — distinct de
   * `patient_id`, qui désigne le patient rattaché à l'inscription.
   *
   * Sans cette distinction, l'accueil proposait « Créer patient » sur un numéro
   * déjà pris et l'API répondait 500.
   */
  patient_existant: PatientExistant | null;
  // Servis par l'API depuis toujours, jamais lus par cet écran : le staff
  // ressaisissait donc des données déjà fournies en ligne.
  pour_conducteurs: boolean;
  driver_data: DriverEssentials | null;
  inscrit_at: string;
  presente_at: string | null;
}

interface EventDetail {
  id: number;
  titre: string;
  statut: string;
  date_event: string;
  heure_debut: string;
  heure_fin: string;
  lieu: string;
  capacite_max: number | null;
  places_restantes: number | null;
  slug: string;
}

interface Stats {
  inscrits: number;
  presents: number;
  absents: number;
  annules: number;
  total: number;
  taux_presence: number;
}

function statutBadge(s: string) {
  switch (s) {
    case 'inscrit':
      return (
        <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
          Inscrit
        </Badge>
      );
    case 'present':
      return (
        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
          Présent
        </Badge>
      );
    case 'absent':
      return (
        <Badge className="bg-muted text-muted-foreground hover:bg-muted">
          Absent
        </Badge>
      );
    case 'annule':
      return (
        <Badge className="bg-red-100 text-red-700 hover:bg-red-100">
          Annulé
        </Badge>
      );
    default:
      return <Badge variant="secondary">{s}</Badge>;
  }
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(d: string) {
  return new Date(d).toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function QRCodeDialog({ eventId }: { eventId: number }) {
  const [open, setOpen] = useState(false);
  const { data: qrSrc, isLoading: qrLoading } = useEventQRCode(eventId, open);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <QrCode className="mr-2 size-4" />
        QR Code
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>QR Code d&apos;inscription</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-2">
            {qrLoading ? (
              <div className="flex size-56 items-center justify-center rounded-lg border border-border bg-muted">
                <QrCode className="text-muted-foreground/40 size-10" />
              </div>
            ) : qrSrc ? (
              <img
                src={qrSrc}
                alt="QR code inscription"
                className="size-56 rounded-lg border border-border"
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Impossible de charger le QR code.
              </p>
            )}
            <p className="text-center text-xs text-muted-foreground">
              Présentez ce code aux participants pour leur permettre de
              s&apos;inscrire à l&apos;événement.
            </p>
            {qrSrc && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const a = document.createElement('a');
                  a.href = qrSrc;
                  a.download = `qr-event-${eventId}.png`;
                  a.click();
                }}
              >
                Télécharger PNG
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function EventInscriptionsPage() {
  const params = useParams();
  const eventId = Number(params.id);
  const { addNotification } = useNotifications();

  const [statutFilter, setStatutFilter] = usePersistentTabState({
    paramKey: 'statut',
    storageKey: `guiss.tab.inscriptions.${eventId}`,
    defaultValue: 'all',
    allowed: ['all', 'inscrit', 'present', 'absent', 'annule'],
  });
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [checkinValue, setCheckinValue] = useState('');
  const [checkinResult, setCheckinResult] = useState<Inscription | null>(null);
  const [checkinError, setCheckinError] = useState('');
  const [convertingId, setConvertingId] = useState<number | null>(null);
  const [checkinRowId, setCheckinRowId] = useState<number | null>(null);
  const [dossierConducteur, setDossierConducteur] =
    useState<Inscription | null>(null);
  const [annulationPointage, setAnnulationPointage] =
    useState<Inscription | null>(null);
  useDialogCleanup([!!dossierConducteur, !!annulationPointage]);

  // Debounce ~300ms de la recherche pour limiter les requêtes serveur.
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(
      () => setDebouncedSearch(searchInput),
      300,
    );
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchInput]);

  const { data: eventData, isLoading: eventLoading } = useEvent(eventId);
  const event = eventData as EventDetail | null;

  const { data: inscriptionsData, isLoading: inscriptionsLoading } =
    useInscriptions(eventId, {
      statut: statutFilter !== 'all' ? statutFilter : undefined,
      search: debouncedSearch.trim() || undefined,
      limit: 200,
    });

  const { data: statsData } = useEventStats(eventId);
  const stats = statsData as Stats | null;

  const inscriptions: Inscription[] =
    (inscriptionsData as { results?: Inscription[] })?.results ??
    (Array.isArray(inscriptionsData)
      ? (inscriptionsData as Inscription[])
      : []);

  const inscriptionsTotal = (inscriptionsData as { count?: number } | undefined)
    ?.count;

  const { mutate: checkin, isPending: checkinPending } = useCheckin(eventId, {
    onSuccess: (data) => {
      setCheckinResult(data as Inscription);
      setCheckinError('');
      setCheckinValue('');
      setCheckinRowId(null);
    },
    onError: () => {
      setCheckinError('Participant introuvable ou déjà enregistré.');
      setCheckinResult(null);
      setCheckinRowId(null);
    },
  });

  // Check-in direct depuis une ligne du tableau (réutilise l'endpoint par n°).
  const handleInlineCheckin = (ins: Inscription) => {
    setCheckinRowId(ins.id);
    checkin({ numero_inscription: ins.numero_inscription });
  };

  const { mutate: convertToPatient } = useConvertToPatient(eventId, {
    // Le serveur annonce ce qu'il a fait : sur un numéro déjà connu il
    // RATTACHE au dossier existant plutôt que d'en créer un second. Annoncer
    // « dossier créé » dans ce cas serait un mensonge.
    onSuccess: (resultat) => {
      setConvertingId(null);
      addNotification({
        type: 'success',
        title:
          resultat.action === 'rattache'
            ? 'Inscription rattachée'
            : 'Dossier patient créé',
        message:
          resultat.action === 'rattache'
            ? "Ce numéro était déjà connu : l'inscription a été rattachée au dossier existant."
            : 'Le dossier patient a été créé à partir de cette inscription.',
      });
    },
    onError: () => setConvertingId(null),
  });

  const handleCheckin = () => {
    if (!checkinValue.trim()) return;
    setCheckinError('');
    setCheckinResult(null);
    const isPhone = /^\+?[\d\s-]{8,}$/.test(checkinValue.trim());
    checkin(
      isPhone
        ? { phone_number: checkinValue.trim() }
        : { numero_inscription: checkinValue.trim() },
    );
  };

  const TABS = [
    { value: 'all', label: 'Tous' },
    { value: 'inscrit', label: 'Inscrits' },
    { value: 'present', label: 'Présents' },
    { value: 'absent', label: 'Absents' },
    { value: 'annule', label: 'Annulés' },
  ];

  return (
    <Shell title={event ? `Inscriptions — ${event.titre}` : 'Inscriptions'}>
      <div className="flex flex-1 flex-col gap-6">
        {/* Back + header */}
        <div className="flex flex-col gap-4">
          <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
            <Link href="/gestion/evenements">
              <ArrowLeft className="mr-2 size-4" />
              Retour aux événements
            </Link>
          </Button>

          {eventLoading ? (
            <Skeleton className="h-16 rounded-xl" />
          ) : event ? (
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-lg font-bold text-foreground">
                  {event.titre}
                </span>
                <QRCodeDialog eventId={eventId} />
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="size-4" />
                  {formatDate(event.date_event)}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="size-4" />
                  {event.heure_debut.slice(0, 5)} –{' '}
                  {event.heure_fin.slice(0, 5)}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="size-4" />
                  {event.lieu}
                </span>
                {event.capacite_max && (
                  <span className="flex items-center gap-1">
                    <Users className="size-4" />
                    {event.places_restantes ?? '?'} / {event.capacite_max}{' '}
                    places restantes
                  </span>
                )}
              </div>
            </div>
          ) : null}
        </div>

        {/* Stats KPI row */}
        {stats && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: 'Inscrits',
                value: stats.inscrits,
                color: 'text-blue-700',
                bg: 'bg-blue-50',
              },
              {
                label: 'Présents',
                value: stats.presents,
                color: 'text-emerald-700',
                bg: 'bg-emerald-50',
              },
              {
                label: 'Absents',
                value: stats.absents,
                color: 'text-slate-600',
                bg: 'bg-slate-50',
              },
              {
                label: 'Taux de présence',
                value: `${stats.taux_presence.toFixed(0)} %`,
                color: 'text-foreground',
                bg: 'bg-muted/50',
              },
            ].map((kpi) => (
              <div key={kpi.label} className={cn('rounded-xl p-4', kpi.bg)}>
                <p className="text-sm text-muted-foreground">{kpi.label}</p>
                <p className={cn('mt-1 text-2xl font-bold', kpi.color)}>
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Check-in block (only for en_cours events) */}
        {event?.statut === 'en_cours' && (
          <div className="rounded-xl border border-border bg-card p-4">
            <h2 className="mb-3 font-semibold">Check-in jour J</h2>
            <div className="flex gap-2">
              <Input
                placeholder="Numéro d'inscription ou téléphone"
                value={checkinValue}
                onChange={(e) => {
                  setCheckinValue(e.target.value);
                  setCheckinError('');
                  setCheckinResult(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCheckin();
                }}
                className="max-w-sm"
              />
              <Button onClick={handleCheckin} disabled={checkinPending}>
                <Search className="mr-2 size-4" />
                {checkinPending ? 'Recherche...' : 'Check-in'}
              </Button>
            </div>

            {checkinError && (
              <div className="mt-3 flex items-center gap-2 text-sm text-red-600">
                <XCircle className="size-4" />
                {checkinError}
              </div>
            )}
            {checkinResult && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>
                  <strong>
                    {checkinResult.prenom} {checkinResult.nom}
                  </strong>{' '}
                  — {checkinResult.numero_inscription} — check-in enregistré
                </span>
              </div>
            )}
          </div>
        )}

        {/* Inscriptions list */}
        <div>
          {/* Recherche par nom complet, téléphone ou n° d'inscription */}
          <div className="relative mb-3">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Rechercher par nom, prénom, téléphone ou n° d'inscription…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <div className="mb-3 flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
            {TABS.map((tab) => (
              <button
                type="button"
                key={tab.value}
                onClick={() => setStatutFilter(tab.value)}
                className={cn(
                  'shrink-0 flex-1 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
                  statutFilter === tab.value
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <TruncationNotice
            shown={inscriptions.length}
            total={inscriptionsTotal}
          />
          {inscriptionsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : inscriptions.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-border py-12 text-center">
              <Users className="text-muted-foreground/40 mx-auto mb-3 size-10" />
              <p className="font-semibold text-muted-foreground">
                Aucune inscription
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/30 border-b border-border">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      N°
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      Participant
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      Téléphone
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      Statut
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      Inscrit le
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      Présent le
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {inscriptions.map((ins) => (
                    <tr
                      key={ins.id}
                      className="hover:bg-muted/20 border-b border-border last:border-0"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {ins.numero_inscription}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {ins.prenom} {ins.nom}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {ins.phone_number ?? '—'}
                      </td>
                      <td className="px-4 py-3">{statutBadge(ins.statut)}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDateTime(ins.inscrit_at)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {ins.presente_at
                          ? formatDateTime(ins.presente_at)
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {(() => {
                          const pe = ins.patient_existant;
                          const canCheckin =
                            event?.statut === 'en_cours' &&
                            ins.statut === 'inscrit';
                          // Pointé par erreur : possible tant que l'événement
                          // n'est pas clos (le serveur refuse aussi si l'examen
                          // ouvert par le pointage contient déjà des données).
                          const canAnnulerPointage =
                            ins.statut === 'present' &&
                            event?.statut !== 'termine' &&
                            event?.statut !== 'annule';
                          const canViewPatient = !!ins.patient_id;
                          // Numéro déjà pris : on RATTACHE, on ne crée pas.
                          // Créer produisait un 500 (`phone_number` unique).
                          const canRattacher =
                            !ins.patient_id && !!pe && !pe.is_deleted;
                          const canCreatePatient =
                            !ins.patient_id &&
                            !pe &&
                            (ins.statut === 'inscrit' ||
                              ins.statut === 'absent');
                          // Le dossier conducteur se greffe sur un patient
                          // DÉJÀ créé, et une seule fois.
                          const canCreateDriver =
                            ins.pour_conducteurs &&
                            !!ins.patient_id &&
                            !pe?.has_driver;
                          const canViewDriver =
                            ins.pour_conducteurs &&
                            !!ins.patient_id &&
                            !!pe?.has_driver;

                          if (
                            !canCheckin &&
                            !canAnnulerPointage &&
                            !canCreatePatient &&
                            !canRattacher &&
                            !canViewPatient &&
                            !canCreateDriver &&
                            !canViewDriver
                          ) {
                            return (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            );
                          }

                          return (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-7"
                                  aria-label="Actions"
                                >
                                  <MoreVertical className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {canCheckin && (
                                  <DropdownMenuItem
                                    disabled={checkinRowId === ins.id}
                                    onSelect={(e) => {
                                      e.preventDefault();
                                      handleInlineCheckin(ins);
                                    }}
                                  >
                                    <LogIn className="mr-2 size-3.5" />
                                    {checkinRowId === ins.id
                                      ? 'Check-in…'
                                      : 'Check-in'}
                                  </DropdownMenuItem>
                                )}
                                {canAnnulerPointage && (
                                  <DropdownMenuItem
                                    onSelect={(e) => {
                                      e.preventDefault();
                                      setAnnulationPointage(ins);
                                    }}
                                  >
                                    <Undo2 className="mr-2 size-3.5" />
                                    Annuler le pointage
                                  </DropdownMenuItem>
                                )}
                                {canViewPatient && (
                                  <DropdownMenuItem asChild>
                                    <Link href={`/patients/${ins.patient_id}`}>
                                      <Users className="mr-2 size-3.5" />
                                      Voir patient
                                    </Link>
                                  </DropdownMenuItem>
                                )}
                                {canRattacher && (
                                  <DropdownMenuItem
                                    disabled={convertingId === ins.id}
                                    onSelect={(e) => {
                                      e.preventDefault();
                                      setConvertingId(ins.id);
                                      convertToPatient(ins.id);
                                    }}
                                  >
                                    <Link2 className="mr-2 size-3.5" />
                                    {convertingId === ins.id
                                      ? 'Rattachement…'
                                      : `Rattacher à ${pe!.full_name}`}
                                  </DropdownMenuItem>
                                )}
                                {canCreatePatient && (
                                  <DropdownMenuItem
                                    disabled={convertingId === ins.id}
                                    onSelect={(e) => {
                                      e.preventDefault();
                                      setConvertingId(ins.id);
                                      convertToPatient(ins.id);
                                    }}
                                  >
                                    <UserPlus className="mr-2 size-3.5" />
                                    {convertingId === ins.id
                                      ? 'Création…'
                                      : 'Créer patient'}
                                  </DropdownMenuItem>
                                )}
                                {/* Le dossier conducteur se greffe sur un
                                    patient DÉJÀ créé : proposé seulement une
                                    fois le check-in fait, et une seule fois. */}
                                {canCreateDriver && (
                                  <DropdownMenuItem
                                    onSelect={(e) => {
                                      e.preventDefault();
                                      setDossierConducteur(ins);
                                    }}
                                  >
                                    <Truck className="mr-2 size-3.5" />
                                    Dossier conducteur
                                  </DropdownMenuItem>
                                )}
                                {canViewDriver && (
                                  <DropdownMenuItem asChild>
                                    <Link
                                      href={`/conducteurs/${pe!.driver_id}`}
                                    >
                                      <Truck className="mr-2 size-3.5" />
                                      Voir le dossier conducteur
                                    </Link>
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          );
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {annulationPointage && (
        <AnnulerPointageDialog
          eventId={eventId}
          inscriptionId={annulationPointage.id}
          participant={`${annulationPointage.prenom} ${annulationPointage.nom}`}
          onClose={() => setAnnulationPointage(null)}
        />
      )}

      {dossierConducteur?.patient_id && (
        <DriverRecordDialog
          open
          onOpenChange={(ouvert) => !ouvert && setDossierConducteur(null)}
          patientId={dossierConducteur.patient_id}
          patientNom={`${dossierConducteur.prenom} ${dossierConducteur.nom}`}
          driverData={dossierConducteur.driver_data}
          onCreated={() => setDossierConducteur(null)}
        />
      )}
    </Shell>
  );
}
