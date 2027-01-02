'use client';

import {
  Download,
  FileImage,
  FileText,
  Loader2,
  Paperclip,
  Trash2,
  Upload,
} from 'lucide-react';
import { type DragEvent, useId, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { useNotifications } from '@/components/ui/notifications';
import {
  downloadAttachment,
  useAttachments,
  useDeleteAttachment,
  useUploadAttachment,
} from '@/features/exams/api/attachments';
import { cn } from '@/lib/utils';

import type { ExamenSupplementaireList } from '../types/types';

// Limites de l'API, dites avant l'envoi.
const MAX_FICHIERS = 5;
const MAX_OCTETS = 10 * 1024 * 1024;
const TITRE_MAX = 500;
const EXTENSIONS = /\.(pdf|jpe?g|png|webp)$/i;
const ACCEPT =
  '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp';

const ecrireTaille = (octets: number): string =>
  octets >= 1024 * 1024
    ? `${(octets / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`
    : `${Math.max(1, Math.round(octets / 1024))} Ko`;

const refusDe = ({ name, size }: File): string | null => {
  if (!EXTENSIONS.test(name)) {
    return `« ${name} » : seuls les fichiers PDF, JPG, PNG ou WebP sont acceptés.`;
  }
  return size > MAX_OCTETS ? `« ${name} » dépasse 10 Mo.` : null;
};

interface ExamAttachmentsSectionProps {
  /** Volet clinique, qui porte les fichiers ; absent d'un examen neuf. */
  clinicalExamId: number | null | undefined;
  /** Ouvre le volet clinique d'un examen neuf et rend son identifiant. */
  ouvrirClinique: () => Promise<number | null>;
  lectureSeule: boolean;
  onUploaded?: () => void;
  /** Un fichier est choisi mais pas encore joint. */
  onEnAttente?: (enAttente: boolean) => void;
}

/** Fichiers de l'examen : on en joint un à la fois, chacun avec son titre. */
export function ExamAttachmentsSection({
  clinicalExamId,
  ouvrirClinique,
  lectureSeule,
  onUploaded,
  onEnAttente,
}: ExamAttachmentsSectionProps) {
  const id = useId();
  const {
    data: fichiers = [],
    isLoading,
    isError,
    refetch,
  } = useAttachments({
    clinicalExamId: clinicalExamId ?? 0,
    enabled: !!clinicalExamId,
  });
  const { mutateAsync: joindre } = useUploadAttachment();

  const [choisi, setChoisi] = useState<File | null>(null);
  const [titre, setTitre] = useState('');
  const [refus, setRefus] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [survol, setSurvol] = useState(false);

  const plein = fichiers.length >= MAX_FICHIERS;

  const choisir = (fichier: File | undefined) => {
    if (!fichier) return;
    const motif = refusDe(fichier);
    setRefus(motif);
    setChoisi(motif ? null : fichier);
    onEnAttente?.(!motif);
  };
  const abandonner = () => {
    setChoisi(null);
    setTitre('');
    onEnAttente?.(false);
  };

  const envoyer = async () => {
    if (!choisi) return;
    setEnvoi(true);
    try {
      const volet = clinicalExamId ?? (await ouvrirClinique());
      if (!volet) return;
      await joindre({
        clinicalExamId: volet,
        file: choisi,
        description: titre.trim(),
      });
      abandonner();
      onUploaded?.();
    } catch {
      // La mutation a déjà dit pourquoi ; le fichier reste choisi.
    } finally {
      setEnvoi(false);
    }
  };

  const deposer = (e: DragEvent) => {
    e.preventDefault();
    setSurvol(false);
    choisir(e.dataTransfer.files[0]);
  };

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Fichiers joints
          </h2>
          <p className="text-sm text-muted-foreground">
            Images et documents liés à cet examen
          </p>
        </div>
        {!isLoading && !isError && (
          <Badge variant="neutre" className="tabular-nums">
            {fichiers.length === 0
              ? 'Aucun fichier'
              : `${fichiers.length} fichier${fichiers.length > 1 ? 's' : ''} sur ${MAX_FICHIERS}`}
          </Badge>
        )}
      </div>

      {!lectureSeule && !plein && !choisi && (
        <label
          htmlFor={`${id}-fichier`}
          onDragOver={(e) => {
            e.preventDefault();
            setSurvol(true);
          }}
          onDragLeave={() => setSurvol(false)}
          onDrop={deposer}
          className={cn(
            'flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed px-4 py-6 text-center text-sm transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-ring hover:bg-surface-muted',
            survol ? 'border-info bg-info-subtle' : 'border-border-strong',
          )}
        >
          <input
            id={`${id}-fichier`}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => {
              choisir(e.target.files?.[0]);
              // Le même fichier doit pouvoir être choisi de nouveau.
              e.target.value = '';
            }}
          />
          <Upload aria-hidden="true" className="size-5 text-muted-foreground" />
          <span className="font-semibold">
            Déposez un fichier ici, ou cliquez pour le choisir
          </span>
          <span className="text-xs text-muted-foreground">
            PDF, JPG, PNG ou WebP · 10 Mo au plus · {MAX_FICHIERS} fichiers par
            examen
          </span>
        </label>
      )}
      {!lectureSeule && plein && (
        <p role="status" className="text-sm font-medium text-warning">
          {MAX_FICHIERS} fichiers au plus par examen : retirez-en un pour en
          joindre un autre.
        </p>
      )}
      {refus && (
        <p role="alert" className="text-sm font-medium text-danger">
          {refus}
        </p>
      )}

      {choisi && (
        <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border p-4">
          <p className="flex min-w-0 max-w-full items-center gap-2 text-sm font-medium sm:w-60 sm:pb-2">
            <Paperclip aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">
              {choisi.name} ({ecrireTaille(choisi.size)})
            </span>
          </p>
          <div className="min-w-0 flex-1 basis-56 space-y-1.5">
            <label htmlFor={`${id}-titre`} className="text-sm font-medium">
              Titre du document{' '}
              <span aria-hidden="true" className="text-danger">
                *
              </span>
              <span className="sr-only"> obligatoire</span>
            </label>
            <Input
              id={`${id}-titre`}
              value={titre}
              maxLength={TITRE_MAX}
              placeholder="Ex. : Fond d’œil OD"
              onChange={(e) => setTitre(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={envoi || !titre.trim()}
            onClick={envoyer}
          >
            {envoi && (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            )}
            Joindre
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={envoi}
            onClick={abandonner}
          >
            Annuler
          </Button>
        </div>
      )}

      {isLoading ? (
        <p role="status" className="py-6 text-center text-sm">
          Chargement…
        </p>
      ) : isError ? (
        <div role="alert" className="space-y-2 py-4 text-sm">
          <p className="font-medium text-danger">
            La liste des fichiers n’a pas pu être chargée.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
          >
            Réessayer
          </Button>
        </div>
      ) : fichiers.length === 0 ? (
        <p className="flex flex-col items-center gap-2 py-8 text-sm text-muted-foreground">
          <Paperclip aria-hidden="true" className="size-5" />
          Aucun fichier joint.
        </p>
      ) : (
        <div>
          <h3 id={`${id}-liste`} className="mb-1 text-sm font-semibold">
            Déjà joints
          </h3>
          <ul
            aria-labelledby={`${id}-liste`}
            className="divide-y divide-border"
          >
            {fichiers.map((fichier) => (
              <LigneFichier
                key={fichier.id}
                fichier={fichier}
                clinicalExamId={clinicalExamId as number}
                lectureSeule={lectureSeule}
              />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function LigneFichier({
  fichier,
  clinicalExamId,
  lectureSeule,
}: {
  fichier: ExamenSupplementaireList;
  clinicalExamId: number;
  lectureSeule: boolean;
}) {
  const { mutate: retirer, isPending } = useDeleteAttachment();
  const [aConfirmer, setAConfirmer] = useState(false);
  const [telecharge, setTelecharge] = useState(false);
  const nom = fichier.description || fichier.original_filename;
  const Icone = fichier.is_image
    ? FileImage
    : fichier.is_pdf
      ? FileText
      : Paperclip;

  const telecharger = async () => {
    setTelecharge(true);
    try {
      const { url } = await downloadAttachment(fichier.id);
      const lien = document.createElement('a');
      lien.href = url;
      lien.download = fichier.original_filename;
      lien.click();
    } catch {
      useNotifications.getState().addNotification({
        type: 'error',
        title: 'Téléchargement impossible',
        message:
          'Impossible de télécharger le fichier joint. Veuillez réessayer.',
      });
    } finally {
      setTelecharge(false);
    }
  };

  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5">
      <span
        aria-hidden="true"
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-lg',
          fichier.is_pdf
            ? 'bg-danger-subtle text-danger'
            : 'bg-info-subtle text-info',
        )}
      >
        <Icone className="size-4" />
      </span>
      <div className="min-w-0 flex-1 basis-40">
        <p className="break-words text-sm font-medium">{nom}</p>
        <p className="break-words text-xs text-muted-foreground">
          {fichier.original_filename} · {ecrireTaille(fichier.file_size)}
        </p>
      </div>
      {aConfirmer ? (
        <div
          role="group"
          aria-label={`Retirer ${nom}`}
          className="flex flex-wrap items-center gap-2"
        >
          <span className="text-sm">Retirer ce fichier ?</span>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isPending}
            onClick={() =>
              retirer(
                { id: fichier.id, clinicalExamId },
                { onSuccess: () => setAConfirmer(false) },
              )
            }
          >
            Retirer
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setAConfirmer(false)}
          >
            Annuler
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Télécharger ${nom}`}
            disabled={telecharge}
            onClick={telecharger}
          >
            {telecharge ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
          </Button>
          {!lectureSeule && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Retirer ${nom}`}
              onClick={() => setAConfirmer(true)}
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
