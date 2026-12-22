'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { useNotifications } from '@/components/ui/notifications/notifications-store';
import { useGenerateAdultOrdonnance } from '@/features/exams/api/adult/ordonnance';
import { useAdultOrdonnancePrefill } from '@/features/exams/api/adult/ordonnance-prefill';
import { useGenerateChildOrdonnance } from '@/features/exams/api/child/ordonnance';
import { useChildOrdonnancePrefill } from '@/features/exams/api/child/ordonnance-prefill';
import {
  MODE_TO_TYPE,
  OrdonnanceFormDialogProps,
  OrdonnanceFormSchema,
  OrdonnanceFormValues,
  PrescriptionData,
  buildPrescriptionData,
  normalizeMedicaments,
} from '@/features/exams/utils/ordonnance-schema';

import { OrdonnanceCorrectionSection } from './ordonnance-correction-section';
import { OrdonnanceMedicamentsSection } from './ordonnance-medicaments-section';
import { OrdonnanceModeBanner } from './ordonnance-mode-banner';

export {
  OEIL_LABELS,
  normalizeOeil,
} from '@/features/exams/utils/ordonnance-schema';
export type {
  OeilConcerne,
  PrescriptionData,
  OrdonnanceFormDialogProps,
} from '@/features/exams/utils/ordonnance-schema';

// =============================================================================
// COMPONENT
// =============================================================================

export function OrdonnanceFormDialog({
  examId,
  examType,
  mode,
  open,
  onClose,
  initialData,
}: OrdonnanceFormDialogProps) {
  const lockedType = MODE_TO_TYPE[mode];

  const defaultValues = useMemo<OrdonnanceFormValues>(() => {
    if (!initialData) {
      return {
        type_ordonnance: lockedType,
        correction_prescrit: mode === 'optique',
        medicaments: [],
        notes_generales: '',
        prochain_rdv: '',
      };
    }
    return {
      type_ordonnance: lockedType,
      correction_prescrit:
        mode === 'optique'
          ? true
          : (initialData.correction_optique?.prescrit ?? false),
      od: initialData.correction_optique?.od ?? undefined,
      og: initialData.correction_optique?.og ?? undefined,
      addition_od: initialData.correction_optique?.addition_od ?? undefined,
      addition_og: initialData.correction_optique?.addition_og ?? undefined,
      dp: initialData.correction_optique?.dp ?? undefined,
      // Les valeurs d'œil héritées (OU / NA) sont normalisées ici afin
      // qu'une réponse API en cache ne provoque pas d'échec silencieux.
      medicaments: normalizeMedicaments(initialData.medicaments),
      notes_generales:
        (initialData as PrescriptionData & { notes_generales?: string })
          .notes_generales ?? '',
      prochain_rdv:
        (initialData as PrescriptionData & { prochain_rdv?: string })
          .prochain_rdv ?? '',
    };
  }, [initialData, lockedType, mode]);

  const form = useForm<OrdonnanceFormValues>({
    resolver: zodResolver(OrdonnanceFormSchema),
    defaultValues,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'medicaments',
  });

  const correctionPrescrit = form.watch('correction_prescrit');

  // ---------------------------------------------------------------------------
  // Prefill (only on first generation: when no initialData has been saved yet)
  // ---------------------------------------------------------------------------
  const shouldPrefill = open && !initialData;
  const adultPrefill = useAdultOrdonnancePrefill(
    examId,
    shouldPrefill && examType === 'adult',
  );
  const childPrefill = useChildOrdonnancePrefill(
    examId,
    shouldPrefill && examType === 'child',
  );
  const prefillData =
    examType === 'adult' ? adultPrefill.data : childPrefill.data;

  // Apply prefill once when data lands
  const hasAppliedPrefill = useRef(false);
  useEffect(() => {
    if (!shouldPrefill || !prefillData || hasAppliedPrefill.current) return;
    form.reset({
      ...form.getValues(),
      correction_prescrit: true,
      od: {
        sphere: prefillData.od.sphere ?? null,
        cylindre: prefillData.od.cylindre ?? null,
        axe: prefillData.od.axe ?? null,
      },
      og: {
        sphere: prefillData.og.sphere ?? null,
        cylindre: prefillData.og.cylindre ?? null,
        axe: prefillData.og.axe ?? null,
      },
      addition_od: prefillData.addition_od ?? null,
      addition_og: prefillData.addition_og ?? null,
      dp: prefillData.dp ?? prefillData.dp_loin ?? null,
    });
    hasAppliedPrefill.current = true;
  }, [shouldPrefill, prefillData, form]);

  // Reset the prefill flag when dialog is reopened
  useEffect(() => {
    if (!open) hasAppliedPrefill.current = false;
  }, [open]);

  const clearForm = () => {
    form.reset({
      type_ordonnance: lockedType,
      correction_prescrit: mode === 'optique',
      medicaments: [],
      notes_generales: '',
      prochain_rdv: '',
    });
  };

  // Verrouille le type_ordonnance sur celui dérivé du mode : si jamais
  // initialData ou un useEffect le change, on le réaligne sans dirty-marker.
  useEffect(() => {
    form.setValue('type_ordonnance', lockedType, { shouldDirty: false });
  }, [form, lockedType]);

  const { mutate: generateAdult, isPending: isGeneratingAdult } =
    useGenerateAdultOrdonnance();
  const { mutate: generateChild, isPending: isGeneratingChild } =
    useGenerateChildOrdonnance();
  const addNotification = useNotifications((s) => s.addNotification);

  const isPending = isGeneratingAdult || isGeneratingChild;

  const onSubmit = (values: OrdonnanceFormValues) => {
    const prescriptionData = buildPrescriptionData(values, mode);
    const payload = {
      examId,
      prescriptionData,
      typeOrdonnance: lockedType,
    };
    if (examType === 'adult') {
      generateAdult(payload, { onSuccess: onClose });
    } else {
      generateChild(payload, { onSuccess: onClose });
    }
  };

  // Surface form-validation failures as a toast so the clinician sees why
  // the PDF wasn't generated. Without this, handleSubmit's onValid simply
  // doesn't fire and the button feels inert.
  const onInvalid = (errors: Record<string, unknown>) => {
    // FieldErrors objects carry DOM `ref` properties — recursing into them
    // blows the stack. Skip non-error keys and cap depth.
    const SKIP_KEYS = new Set(['ref', 'refs', 'root', 'type', 'types']);
    const collect = (
      obj: unknown,
      path: string[] = [],
      depth = 0,
    ): string[] => {
      if (depth > 6 || !obj || typeof obj !== 'object') return [];
      const out: string[] = [];
      for (const [key, value] of Object.entries(
        obj as Record<string, unknown>,
      )) {
        if (SKIP_KEYS.has(key)) continue;
        if (key === 'message' && typeof value === 'string') {
          out.push(`${path.join('.') || 'form'} : ${value}`);
        } else if (value && typeof value === 'object') {
          out.push(...collect(value, [...path, key], depth + 1));
        }
      }
      return out;
    };
    const messages = collect(errors);
    const sample = messages.slice(0, 5).join(' • ');
    addNotification({
      type: 'error',
      title: 'Impossible de générer l’ordonnance',
      message: sample || 'Vérifiez les champs en rouge dans le formulaire.',
    });
  };

  // Le mode (verrouillé par le bouton qui ouvre le dialog) détermine quelle
  // section est rendue. Plus de section partagée — l'utilisateur prescrit
  // toujours UN type d'ordonnance à la fois.
  const showCorrection = mode === 'optique';
  const showMedicaments = mode === 'medicamenteuse';
  const wasPrefilled = hasAppliedPrefill.current && !initialData;

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Rédiger l&apos;ordonnance</DialogTitle>
          <DialogDescription>
            Renseignez la correction optique ou les médicaments prescrits, puis
            générez le PDF signé.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit, onInvalid)}
          className="space-y-6"
        >
          <OrdonnanceModeBanner
            mode={mode}
            wasPrefilled={wasPrefilled}
            onClear={clearForm}
          />

          {showCorrection && (
            <OrdonnanceCorrectionSection
              form={form}
              correctionPrescrit={correctionPrescrit}
            />
          )}

          {showMedicaments && (
            <OrdonnanceMedicamentsSection
              form={form}
              fields={fields}
              append={append}
              remove={remove}
            />
          )}

          {/* ---------------------------------------------------------------- */}
          {/* Footer                                                           */}
          {/* ---------------------------------------------------------------- */}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && (
                <Loader2
                  className="mr-2 size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              Générer l&apos;ordonnance PDF
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
