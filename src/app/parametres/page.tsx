'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  Bell,
  Building2,
  CreditCard,
  Loader2,
  Pill,
  Save,
  Sliders,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { AppShell as Shell } from '@/app/_shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Textarea,
} from '@/components/ui/form';
import { Link } from '@/components/ui/link';
import { useNotifications } from '@/components/ui/notifications';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { paths } from '@/config/paths';
import { useReminderConfig } from '@/features/appointments/api/get-reminder-config';
import { ReminderMessageForm } from '@/features/appointments/components/reminder-message-form';
import { useBillingPreferences } from '@/features/billing/api/get-billing-preferences';
import { useUpdateBillingPreferences } from '@/features/billing/api/update-billing-preferences';
import type { BillingPreferences } from '@/features/billing/types/schemas';
import { useClinicSettings } from '@/features/clinic/api/get-clinic-settings';
import { ClinicSettingsForm } from '@/features/clinic/components/clinic-settings-form';
import { ClinicalParametersForm } from '@/features/clinic/components/clinical-parameters-form';
import { MedicamentsAdminTable } from '@/features/medicaments-admin/components/medicaments-admin-table';
import { usePersistentTabState } from '@/hooks/use-persistent-tab-state';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

// ─── Billing preferences form ─────────────────────────────────────────────────

const BillingSchema = z.object({
  prefixe_facture: z.string().min(1).max(10),
  conditions_paiement: z.string().max(200),
  mention_legale: z.string(),
});

type BillingFormInput = z.infer<typeof BillingSchema>;

function BillingPreferencesForm({ prefs }: { prefs: BillingPreferences }) {
  const { addNotification } = useNotifications();
  const { mutate: update, isPending } = useUpdateBillingPreferences({
    onSuccess: () =>
      addNotification({
        type: 'success',
        title: 'Préférences enregistrées',
        message: 'Les préférences de facturation ont été mises à jour.',
      }),
    onError: () =>
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de sauvegarder.',
      }),
  });

  const form = useForm<BillingFormInput>({
    resolver: zodResolver(BillingSchema),
    defaultValues: {
      prefixe_facture: prefs.prefixe_facture,
      conditions_paiement: prefs.conditions_paiement,
      mention_legale: prefs.mention_legale,
    },
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((data) => update(data))}
        className="space-y-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="prefixe_facture"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Préfixe des factures</FormLabel>
                <FormControl>
                  <Input placeholder="FAC" {...field} />
                </FormControl>
                <p className="mt-1 text-xs text-muted-foreground">
                  Ex: FAC → FAC-2025-0001
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Prochain numéro</p>
            <div className="flex h-9 items-center rounded-md border bg-muted px-3 text-sm text-muted-foreground">
              {prefs.prochain_numero}
            </div>
            <p className="text-xs text-muted-foreground">
              Incrémenté automatiquement
            </p>
          </div>
        </div>

        <FormField
          control={form.control}
          name="conditions_paiement"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Conditions de paiement</FormLabel>
              <FormControl>
                <Input placeholder="Paiement à la prestation" {...field} />
              </FormControl>
              <p className="mt-1 text-xs text-muted-foreground">
                Mention imprimée sur les factures
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="mention_legale"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mention légale</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  placeholder="Pied de page légal…"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end">
          <Button type="submit" disabled={isPending} className="gap-2">
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            Enregistrer
          </Button>
        </div>
      </form>
    </Form>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ParametresPage() {
  const { user } = useUser();
  // Le test de rôle en ligne (`role === 'ADMIN' || 'SUPERUSER'`) contournait le
  // registre de permissions, et sa branche ADMIN était morte : ADMIN n'accède
  // pas à l'application interne (voir INTERNAL_APP_ROLES).
  const canManage = hasPermission(user, 'settings:manage');
  const peutReglerNotifications = useHasCapability(
    CAPABILITY.NOTIFICATIONS_REGLAGES,
  );
  // Les onglets réservés ne doivent pas figurer dans `allowed` : sinon
  // `?tab=clinique` sur un compte non autorisé sélectionne un onglet dont ni
  // le déclencheur ni le contenu ne sont rendus — panneau vide, sans message.
  const [activeTab, setActiveTab] = usePersistentTabState({
    paramKey: 'tab',
    storageKey: 'guiss.tab.parametres',
    defaultValue: 'rappels',
    allowed: canManage
      ? ['rappels', 'facturation', 'clinique', 'medicaments']
      : ['rappels', 'facturation'],
  });
  const { data: reminderConfig, isLoading: loadingReminder } =
    useReminderConfig();
  const { data: billingPrefs, isLoading: loadingBilling } =
    useBillingPreferences();
  const { data: clinicSettings, isLoading: loadingClinic } =
    useClinicSettings();

  return (
    <Shell title="Paramètres">
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <Sliders className="size-6" />
            Paramètres
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Rappels de rendez-vous, facturation, informations de la clinique et
            référentiel des médicaments.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="rappels" className="gap-2">
              <Bell className="size-4" />
              Rappels RDV
            </TabsTrigger>
            <TabsTrigger value="facturation" className="gap-2">
              <CreditCard className="size-4" />
              Facturation
            </TabsTrigger>
            {canManage && (
              <TabsTrigger value="clinique" className="gap-2">
                <Building2 className="size-4" />
                Clinique
              </TabsTrigger>
            )}
            {canManage && (
              <TabsTrigger value="medicaments" className="gap-2">
                <Pill className="size-4" />
                Médicaments
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="rappels" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Rappels automatiques
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <p className="rounded-lg border bg-muted px-4 py-3 text-sm">
                  Le moment et le moyen d’envoi des rappels se règlent avec les
                  autres notifications.{' '}
                  {peutReglerNotifications ? (
                    <Link
                      href={paths.notifications.reglages.getHref()}
                      className="font-medium text-primary underline underline-offset-2"
                    >
                      Régler les notifications
                    </Link>
                  ) : (
                    'Demandez à une personne qui a accès à ces réglages.'
                  )}
                </p>
                {loadingReminder ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 rounded-lg" />
                    ))}
                  </div>
                ) : reminderConfig ? (
                  <ReminderMessageForm
                    message={reminderConfig.message_template}
                    readOnly={!canManage}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Impossible de charger la configuration.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="facturation" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Préférences de facturation
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingBilling ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 rounded-lg" />
                    ))}
                  </div>
                ) : billingPrefs ? (
                  <BillingPreferencesForm prefs={billingPrefs} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Impossible de charger les préférences.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {canManage && (
            <TabsContent value="clinique" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Informations de la clinique
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingClinic ? (
                    <div className="space-y-4">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-10 rounded-lg" />
                      ))}
                    </div>
                  ) : clinicSettings ? (
                    <ClinicSettingsForm settings={clinicSettings} />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Impossible de charger les paramètres.
                    </p>
                  )}
                </CardContent>
              </Card>
              {clinicSettings && (
                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle className="text-base">
                      Paramètres cliniques
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ClinicalParametersForm settings={clinicSettings} />
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          )}

          {canManage && (
            <TabsContent value="medicaments" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Référentiel médicaments
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Niveau 3 du référentiel (table locale). Les médecins voient
                    ces entrées en autocomplétion lors de la prescription, et
                    les résultats RxNorm matchant un DCI local sont enrichis
                    automatiquement.
                  </p>
                </CardHeader>
                <CardContent>
                  <MedicamentsAdminTable />
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </Shell>
  );
}
