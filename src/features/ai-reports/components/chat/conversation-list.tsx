'use client';

import {
  MessageSquarePlus,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Search,
  Trash,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/dialog/confirmation-dialog/confirmation-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown/dropdown';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { cn } from '@/utils/cn';

import { useDeleteConversation } from '../../api/delete-conversation';
import { useConversations } from '../../api/get-conversations';
import { useRenameConversation } from '../../api/rename-conversation';
import type { ConversationListItem } from '../../types';

import { AgentMemoryPanel } from './agent-memory-panel';

const SIDEBAR_PAGE_SIZE = 50;

type ConversationListProps = {
  activeConversationId?: number;
};

function ConversationRow({
  conversation,
  isActive,
  onDeleted,
}: {
  conversation: ConversationListItem;
  isActive: boolean;
  onDeleted: () => void;
}) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(conversation.title);
  const renameInputRef = useRef<HTMLInputElement>(null);

  // Focus au passage en mode renommage (action explicite de l'utilisateur —
  // pas d'autoFocus au chargement de page, conforme jsx-a11y).
  useEffect(() => {
    if (isRenaming) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [isRenaming]);

  const renameMutation = useRenameConversation({
    mutationConfig: { onSuccess: () => setIsRenaming(false) },
  });
  const deleteMutation = useDeleteConversation({
    mutationConfig: { onSuccess: onDeleted },
  });

  const submitRename = () => {
    const title = draftTitle.trim();
    if (!title || title === conversation.title) {
      setIsRenaming(false);
      setDraftTitle(conversation.title);
      return;
    }
    renameMutation.mutate({ conversationId: conversation.id, title });
  };

  if (isRenaming) {
    return (
      <div className="px-1 py-0.5">
        <Input
          ref={renameInputRef}
          value={draftTitle}
          maxLength={255}
          className="h-8 text-sm"
          disabled={renameMutation.isPending}
          onChange={(event) => setDraftTitle(event.target.value)}
          onBlur={submitRename}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              submitRename();
            }
            if (event.key === 'Escape') {
              setIsRenaming(false);
              setDraftTitle(conversation.title);
            }
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'group flex items-center gap-1 rounded-md px-1 py-0.5',
        isActive ? 'bg-accent' : 'hover:bg-accent/60',
      )}
    >
      <Link
        href={paths.aiReports.conversation.getHref(conversation.id)}
        className="min-w-0 flex-1 px-2 py-1.5 text-sm"
        aria-current={isActive ? 'page' : undefined}
      >
        <span className="flex items-center gap-1.5 truncate">
          {conversation.pinned && (
            <Pin
              className="size-3 shrink-0 text-muted-foreground"
              aria-label="Épinglée"
            />
          )}
          <span className="truncate">
            {conversation.title || 'Conversation sans titre'}
          </span>
        </span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              'size-7 shrink-0 opacity-0 focus-visible:opacity-100 group-hover:opacity-100',
              isActive && 'opacity-100',
            )}
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
            <span className="sr-only">Actions de la conversation</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem
            onSelect={() => {
              setDraftTitle(conversation.title);
              setIsRenaming(true);
            }}
          >
            <Pencil className="mr-2 size-4" aria-hidden="true" />
            Renommer
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              renameMutation.mutate({
                conversationId: conversation.id,
                pinned: !conversation.pinned,
              })
            }
          >
            {conversation.pinned ? (
              <PinOff className="mr-2 size-4" aria-hidden="true" />
            ) : (
              <Pin className="mr-2 size-4" aria-hidden="true" />
            )}
            {conversation.pinned ? 'Désépingler' : 'Épingler'}
          </DropdownMenuItem>
          <ConfirmationDialog
            isDone={deleteMutation.isSuccess}
            icon="danger"
            title="Supprimer la conversation ?"
            body="La conversation et tous ses messages seront supprimés définitivement."
            cancelButtonText="Annuler"
            triggerButton={
              <DropdownMenuItem
                onSelect={(event) => event.preventDefault()}
                className="text-destructive focus:text-destructive"
              >
                <Trash className="mr-2 size-4" aria-hidden="true" />
                Supprimer
              </DropdownMenuItem>
            }
            confirmButton={
              <Button
                size="sm"
                variant="destructive"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(conversation.id)}
              >
                Supprimer
              </Button>
            }
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/**
 * Sidebar de l'assistant : historique des conversations (triées par activité
 * côté backend), création, renommage, suppression. Rendue par le layout du
 * segment /assistant-ia — elle persiste entre les navigations.
 */
export function ConversationList({
  activeConversationId,
}: ConversationListProps) {
  const router = useRouter();
  const { data, isLoading, isError, refetch, isFetching } = useConversations({
    params: { limit: SIDEBAR_PAGE_SIZE },
  });

  const [recherche, setRecherche] = useState('');
  const conversations = data?.results ?? [];
  // Filtrage LOCAL sur les conversations déjà chargées : la sidebar en tient au
  // plus quelques dizaines, et un aller-retour serveur par frappe coûterait
  // plus cher que le service rendu. Le jour où l'historique dépassera cette
  // page, il faudra une recherche côté serveur.
  const filtrees = recherche.trim()
    ? conversations.filter((conversation) =>
        (conversation.title ?? '')
          .toLowerCase()
          .includes(recherche.trim().toLowerCase()),
      )
    : conversations;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <Button asChild variant="outline" size="sm" className="justify-start">
        <Link href={paths.aiReports.chat.getHref()}>
          <MessageSquarePlus className="mr-2 size-4" aria-hidden="true" />
          Nouvelle conversation
        </Link>
      </Button>
      <AgentMemoryPanel />
      {conversations.length > 0 && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
            placeholder="Rechercher une conversation…"
            aria-label="Rechercher une conversation"
            className="w-full rounded-md border border-input bg-background py-1.5 pl-7 pr-2 text-xs"
          />
        </div>
      )}
      {isLoading ? (
        <div className="flex flex-1 items-center justify-center">
          <Spinner size="sm" />
        </div>
      ) : isError ? (
        /* Un échec réseau tombait jusqu'ici dans la branche « Aucune
           conversation » : l'utilisateur croyait son historique vide alors
           que la requête avait échoué. */
        <div className="flex flex-col items-start gap-2 px-2 py-4">
          <p className="text-xs text-muted-foreground">
            Historique indisponible — la requête a échoué.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            Réessayer
          </Button>
        </div>
      ) : conversations.length === 0 ? (
        <p className="px-2 py-4 text-xs text-muted-foreground">
          Aucune conversation. Posez votre première question pour en créer une.
        </p>
      ) : (
        <ScrollArea className="min-h-0 flex-1">
          <nav
            aria-label="Historique des conversations"
            className="space-y-0.5 pr-2"
          >
            {filtrees.map((conversation) => (
              <ConversationRow
                key={conversation.id}
                conversation={conversation}
                isActive={conversation.id === activeConversationId}
                onDeleted={() => {
                  // Suppression de la conversation active → retour à l'accueil du chat.
                  if (conversation.id === activeConversationId) {
                    router.replace(paths.aiReports.chat.getHref());
                  }
                }}
              />
            ))}
            {filtrees.length === 0 && (
              <p className="px-2 py-4 text-xs text-muted-foreground">
                Aucune conversation ne correspond à « {recherche} ».
              </p>
            )}
          </nav>
        </ScrollArea>
      )}
    </div>
  );
}
