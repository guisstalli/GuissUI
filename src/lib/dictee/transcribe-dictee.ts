import { z } from 'zod';

import { api } from '@/lib/api-client';

import type { DicteeChamp } from './champs';

const transcriptionSchema = z.object({
  texte: z.string(),
  avertissements: z.array(z.string()),
});

export type Transcription = z.infer<typeof transcriptionSchema>;

/** Envoie une prise vocale ; rend le texte. L'API ne stocke pas l'audio et n'écrit rien dans le dossier. */
export const transcribeDictee = async ({
  audio,
  champ,
  dureeS,
}: {
  audio: Blob;
  champ: DicteeChamp;
  dureeS: number;
}): Promise<Transcription> => {
  const form = new FormData();
  form.append('audio', audio, 'dictee');
  form.append('champ', champ);
  form.append('duree_s', dureeS.toFixed(1));
  return transcriptionSchema.parse(
    await api.post('/dictee/transcrire/', form, {
      isFormData: true,
      silentErrors: true,
      silentForbidden: true,
    }),
  );
};
