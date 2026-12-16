'use client';

import { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Label,
  TriState,
} from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePersistentLocalTabState } from '@/hooks/use-persistent-tab-state';

import { useBornesSaisie } from '../../api/regles-saisie';

interface RefractionFormProps {
  namePrefix?: string;
  /**
   * Scope localStorage namespacé à l'examen (ex. l'examId). Passé par la page
   * parente pour éviter de coupler ce composant partagé à la structure d'URL.
   */
  scope?: string;
}

/**
 * Refraction Form Component
 * Shared between Child and Adult exams
 *
 * FIELDS (per eye OD / OG):
 * - Sphere (-30 to +30)
 * - Cylinder (-10 to +10)
 * - Axis (0–180)
 * - Visual Acuity
 * - Avec Correction: same fields (conditional on correction toggle)
 *
 * RETINOSCOPY:
 * - Standard: Sphere / Cylinder / Axis
 * - Cycloplegic: Sphere / Cylinder / Axis
 *
 * GLOBAL:
 * - Pupillary Distance (DP)
 *
 * DESIGN: Grouped by eye, correction toggle, Tabs for Retinoscopy
 */
export function RefractionForm({
  namePrefix = '',
  scope,
}: RefractionFormProps) {
  const form = useFormContext();
  const bornes = useBornesSaisie();
  const prefix = namePrefix ? `${namePrefix}.` : '';
  const correction = form.watch(`${prefix}correction`);

  // Persiste l'onglet rétinoscopie (localStorage uniquement, scopé à l'examen).
  const [retinoTab, setRetinoTab] = usePersistentLocalTabState({
    storageKey: `guiss.tab.refraction.${scope ?? 'x'}.retino`,
    defaultValue: 'standard',
    allowed: ['standard', 'cycloplegic'],
  });

  useEffect(() => {
    if (!correction) {
      const fieldsToReset = [
        'od_sphere_avec_correction',
        'od_cylinder_avec_correction',
        'od_axis_avec_correction',
        'od_visual_acuity_avec_correction',
        'og_sphere_avec_correction',
        'og_cylinder_avec_correction',
        'og_axis_avec_correction',
        'og_visual_acuity_avec_correction',
        'odg_visual_acuity_avec_correction',
      ];
      fieldsToReset.forEach((field) =>
        form.setValue(`${prefix}${field}`, null),
      );
    }
  }, [correction, prefix, form]);

  const EyeRefractionFields = ({
    eye,
    label,
    withCorrection = false,
  }: {
    eye: 'od' | 'og';
    label: string;
    withCorrection?: boolean;
  }) => (
    <div className="space-y-3 rounded-md border border-border p-4">
      <Label className="text-sm font-medium">{label}</Label>

      {/* Base Refraction (Sans Correction) */}
      <div>
        <p className="mb-3 text-xs font-semibold text-muted-foreground">
          Sans Correction
        </p>
        <div className="grid grid-cols-4 gap-3">
          <FormField
            control={form.control}
            name={`${prefix}${eye}_sphere`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Sphère (D)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.25"
                    min={bornes.sphere_prescrite.min}
                    max={bornes.sphere_prescrite.max}
                    placeholder={`${bornes.sphere_prescrite.min} à +${bornes.sphere_prescrite.max}`}
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={`${prefix}${eye}_cylinder`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Cylindre (D)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.25"
                    min="-10"
                    max="10"
                    placeholder="-10 à +10"
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={`${prefix}${eye}_axis`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Axe (°)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="0"
                    max="180"
                    placeholder="0-180"
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={`${prefix}${eye}_visual_acuity`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">AV</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    placeholder="0-10"
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      {/* Avec Correction Fields (conditional) */}
      {withCorrection && (
        <div className="border-t border-border pt-3">
          <p className="mb-3 text-xs font-semibold text-muted-foreground">
            Avec Correction
          </p>
          <div className="grid grid-cols-4 gap-3">
            <FormField
              control={form.control}
              name={`${prefix}${eye}_sphere_avec_correction`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Sphère (D)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.25"
                      min={bornes.sphere_prescrite.min}
                      max={bornes.sphere_prescrite.max}
                      placeholder={`${bornes.sphere_prescrite.min} à +${bornes.sphere_prescrite.max}`}
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value ? Number(e.target.value) : null,
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`${prefix}${eye}_cylinder_avec_correction`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Cylindre (D)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.25"
                      min="-10"
                      max="10"
                      placeholder="-10 à +10"
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value ? Number(e.target.value) : null,
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`${prefix}${eye}_axis_avec_correction`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Axe (°)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      max="180"
                      placeholder="0-180"
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value ? Number(e.target.value) : null,
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`${prefix}${eye}_visual_acuity_avec_correction`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">AV</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      max="10"
                      placeholder="0-10"
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value ? Number(e.target.value) : null,
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>
      )}
    </div>
  );

  const RetinoscopyFields = ({
    type,
    label,
  }: {
    type: 'retino' | 'cyclo';
    label: string;
  }) => (
    <div className="space-y-4">
      <Label className="text-sm font-medium text-muted-foreground">
        {label}
      </Label>

      {/* OD */}
      <div className="space-y-2">
        <Label className="text-xs">OD (Droit)</Label>
        <div className="grid grid-cols-3 gap-3">
          <FormField
            control={form.control}
            name={`${prefix}${type}_od_sphere`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Focale H</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.25"
                    min={bornes.retinoscopie_focale.min}
                    max={bornes.retinoscopie_focale.max}
                    placeholder="Focale H"
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={`${prefix}${type}_od_cylinder`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Focale V</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.25"
                    min={bornes.retinoscopie_focale.min}
                    max={bornes.retinoscopie_focale.max}
                    placeholder="Focale V"
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={`${prefix}${type}_od_axis`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Axe H (°)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="0"
                    max="180"
                    placeholder="Axe H"
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      {/* OG */}
      <div className="space-y-2">
        <Label className="text-xs">OG (Gauche)</Label>
        <div className="grid grid-cols-3 gap-3">
          <FormField
            control={form.control}
            name={`${prefix}${type}_og_sphere`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Focale H</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.25"
                    min={bornes.retinoscopie_focale.min}
                    max={bornes.retinoscopie_focale.max}
                    placeholder="Focale H"
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={`${prefix}${type}_og_cylinder`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Focale V</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.25"
                    min={bornes.retinoscopie_focale.min}
                    max={bornes.retinoscopie_focale.max}
                    placeholder="Focale V"
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={`${prefix}${type}_og_axis`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Axe H (°)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="0"
                    max="180"
                    placeholder="Axe H"
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
  );

  return (
    <section className="space-y-4">
      <div className="border-b border-border pb-2">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Réfraction
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Sphère (-30 à +30 D), Cylindre (-10 à +10 D), Axe (0-180°)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="correction" className="text-xs font-medium">
              Correction Prescrite
            </Label>
            <FormField
              control={form.control}
              name={`${prefix}correction`}
              render={({ field }) => (
                <FormControl>
                  <Switch
                    id="correction"
                    checked={field.value ?? false}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              )}
            />
          </div>
        </div>
      </div>

      {/* Cycloplégie : oui / non / non renseigné, sans défaut */}
      <FormField
        control={form.control}
        name={`${prefix}cycloplegie`}
        render={({ field }) => (
          <FormItem className="space-y-2 rounded-md border border-border p-3">
            <span className="text-sm font-medium">
              Réfraction faite sous cycloplégie
            </span>
            <TriState
              aria-label="Réfraction faite sous cycloplégie"
              value={field.value}
              onChange={field.onChange}
            />
          </FormItem>
        )}
      />

      {/* Main Refraction by Eye */}
      <div className="space-y-4">
        <EyeRefractionFields
          eye="od"
          label="OD (Oeil Droit)"
          withCorrection={correction}
        />
        <EyeRefractionFields
          eye="og"
          label="OG (Oeil Gauche)"
          withCorrection={correction}
        />
      </div>

      {/* Binocular Visual Acuity (Avec Correction if applicable) */}
      {correction && (
        <div className="rounded-md border border-border p-4">
          <Label className="text-sm font-medium text-muted-foreground">
            Acuité Visuelle Binoculaire
          </Label>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name={`${prefix}odg_visual_acuity_avec_correction`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">
                    OD + OG Avec Correction
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      max="10"
                      placeholder="0-10"
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value ? Number(e.target.value) : null,
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Addition (vision de près) */}
          <div className="mt-4">
            <Label className="text-sm font-medium text-muted-foreground">
              Addition (vision de près)
            </Label>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name={`${prefix}addition_od`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Addition OD</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.25"
                        min="0"
                        max="5"
                        placeholder="0-5 D"
                        {...field}
                        value={field.value ?? ''}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value ? Number(e.target.value) : null,
                          )
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`${prefix}addition_og`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Addition OG</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.25"
                        min="0"
                        max="5"
                        placeholder="0-5 D"
                        {...field}
                        value={field.value ?? ''}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value ? Number(e.target.value) : null,
                          )
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        </div>
      )}

      {/* Retinoscopy Tabs */}
      <Tabs value={retinoTab} onValueChange={setRetinoTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="standard">Rétinoscopie Standard</TabsTrigger>
          <TabsTrigger value="cycloplegic">
            Rétinoscopie Cycloplégique
          </TabsTrigger>
        </TabsList>
        <TabsContent value="standard" className="mt-4">
          <RetinoscopyFields type="retino" label="Standard" />
        </TabsContent>
        <TabsContent value="cycloplegic" className="mt-4">
          <RetinoscopyFields type="cyclo" label="Cycloplégique" />
        </TabsContent>
      </Tabs>

      {/* Pupillary Distance */}
      <div className="max-w-xs">
        <FormField
          control={form.control}
          name={`${prefix}dp`}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm">
                Distance Pupillaire (DP)
              </FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="0.5"
                  min="40"
                  max="80"
                  placeholder="40-80 mm"
                  {...field}
                  value={field.value ?? ''}
                  onChange={(e) =>
                    field.onChange(
                      e.target.value ? Number(e.target.value) : null,
                    )
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </section>
  );
}
