'use client';

import { AppShell as Shell } from '@/app/_shell';
import { ListeSignalements } from '@/features/signalements/components/liste-signalements';

/**
 * Mes signalements. Pas de capacité exigée : la liste ne montre que ce qui est
 * adressé à l'utilisateur ou émis par lui, et le serveur le garantit.
 */
export default function SignalementsPage() {
  return (
    <Shell title="Signalements">
      <ListeSignalements />
    </Shell>
  );
}
