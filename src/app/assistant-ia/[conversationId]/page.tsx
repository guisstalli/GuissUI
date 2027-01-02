'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { paths } from '@/config/paths';

import { Carnet } from '../carnet';

/** Carnet déjà commencé. `key` vide la question en cours d'un carnet à l'autre. */
export default function ConversationPage() {
  const params = useParams<{ conversationId: string }>();
  const conversationId = Number(params.conversationId);

  if (!Number.isInteger(conversationId) || conversationId <= 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
        <p className="text-sm text-muted-foreground">Carnet introuvable.</p>
        <Button asChild variant="outline" size="sm">
          <Link href={paths.aiReports.chat.getHref()}>Nouveau carnet</Link>
        </Button>
      </div>
    );
  }

  return <Carnet key={conversationId} conversationId={conversationId} />;
}
