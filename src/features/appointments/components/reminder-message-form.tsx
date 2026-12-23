'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Textarea,
} from '@/components/ui/form';
import { useNotifications } from '@/components/ui/notifications';

import { useUpdateReminderConfig } from '../api/update-reminder-config';

const ReminderMessageSchema = z.object({
  message_template: z.string().trim().min(1, 'Écrivez un message.'),
});

type ReminderMessageInput = z.infer<typeof ReminderMessageSchema>;

type ReminderMessageFormProps = {
  message: string;
  /** Reflète le serveur : seuls les administrateurs modifient ce texte. */
  readOnly?: boolean;
};

/**
 * Texte de l'e-mail de rappel, et rien d'autre : l'activation, le canal et
 * l'heure se règlent sur l'écran des notifications. Seul `message_template`
 * est envoyé, pour ne jamais réécrire ces réglages avec une copie ancienne.
 */
export function ReminderMessageForm({
  message,
  readOnly = false,
}: ReminderMessageFormProps) {
  const { addNotification } = useNotifications();
  const { mutate: update, isPending } = useUpdateReminderConfig({
    onSuccess: () =>
      addNotification({ type: 'success', title: 'Message enregistré' }),
  });
  const form = useForm<ReminderMessageInput>({
    resolver: zodResolver(ReminderMessageSchema),
    defaultValues: { message_template: message },
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((data) => update(data))}
        className="space-y-6"
      >
        <FormField
          control={form.control}
          name="message_template"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Texte de l’e-mail de rappel</FormLabel>
              <FormControl>
                <Textarea rows={3} disabled={readOnly} {...field} />
              </FormControl>
              <p className="mt-1 text-xs text-muted-foreground">
                Mots remplacés à l’envoi : {'{date}'}, {'{heure}'},{' '}
                {'{patient_nom}'}, {'{lien_annulation}'}
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
        {readOnly ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">
            Seuls les administrateurs peuvent modifier ce texte.
          </p>
        ) : (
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
        )}
      </form>
    </Form>
  );
}
