import { isValidPhoneNumber } from 'react-phone-number-input';
import { z } from 'zod';

import { normaliserTelephone } from '@/utils/phone';

// Miroir de apps/agent_channels (backend) — enums.py + serializers.py

export const CHANNELS = ['whatsapp', 'email'] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_LABELS: Record<Channel, string> = {
  whatsapp: 'WhatsApp',
  email: 'E-mail',
};

export const allowedSenderSchema = z.object({
  id: z.number(),
  channel: z.enum(CHANNELS),
  identifier: z.string(),
  user_id: z.number(),
  user_email: z.string(),
  can_chat: z.boolean(),
  can_trigger_actions: z.boolean(),
  conversation_id: z.number().nullable(),
  approved_by_email: z.string().nullable(),
  confirmed: z.boolean(),
  created_at: z.string(),
});
export type AllowedSender = z.infer<typeof allowedSenderSchema>;

export const channelMessageSchema = z.object({
  id: z.number(),
  direction: z.enum(['in', 'out']),
  channel: z.enum(CHANNELS),
  peer: z.string(),
  body: z.string(),
  status: z.string(),
  error_message: z.string(),
  created_at: z.string(),
});
export type ChannelMessage = z.infer<typeof channelMessageSchema>;

// --- Journal paginé --------------------------------------------------------

export const channelMessagesPageSchema = z.object({
  count: z.number(),
  results: z.array(channelMessageSchema),
});
export type ChannelMessagesPage = z.infer<typeof channelMessagesPageSchema>;

/** Liaison demandée : le compte, le canal, et le numéro ou l'adresse à relier. */
export type NouvelleLiaison = Pick<
  AllowedSender,
  'channel' | 'identifier' | 'user_id'
> &
  Partial<Pick<AllowedSender, 'can_chat' | 'can_trigger_actions'>>;

export const relierCanalSchema = z
  .object({
    compte: z.string().min(1, 'Choisissez le compte.'),
    canal: z
      .string()
      .refine((valeur) => (CHANNELS as readonly string[]).includes(valeur), {
        message: 'Choisissez le canal.',
      }),
    contact: z.string().trim(),
  })
  .superRefine(({ canal, contact }, ctx) => {
    const erreur = erreurDeContact(canal, contact);
    if (erreur) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contact'],
        message: erreur,
      });
    }
  });
export type RelierCanalValues = z.infer<typeof relierCanalSchema>;

function erreurDeContact(canal: string, contact: string): string {
  if (canal === 'email') {
    if (!contact) return "Écrivez l'adresse e-mail.";
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)
      ? ''
      : 'Adresse incomplète. Exemple : nom@exemple.sn';
  }
  if (!contact) return 'Écrivez le numéro.';
  return isValidPhoneNumber(normaliserTelephone(contact))
    ? ''
    : 'Un numéro a 9 chiffres. Exemple : 77 123 45 67';
}
