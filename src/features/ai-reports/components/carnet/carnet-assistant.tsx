'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';

import { postChat } from '../../api/chat';
import { streamChat } from '../../api/chat-stream';
import {
  getConversationQueryOptions,
  useConversation,
} from '../../api/get-conversation';
import { usePerimetreCarnet } from '../../stores/perimetre-store';
import {
  toChatMessage,
  type ChatMessage,
  type ChatResponse,
  type ConversationDetail,
  type ConversationMessage,
} from '../../types';
import { messageDEchec } from '../../utils/message-echec';
import {
  filtresDuPerimetre,
  PERIMETRE_ENTIER,
  type PerimetreCarnet,
} from '../../utils/perimetre';

import { AccueilDuCarnet } from './accueil-du-carnet';
import { BarrePerimetre, type SiteDuPerimetre } from './barre-perimetre';
import { ChampQuestion } from './champ-question';
import type { EtapeEnCours } from './fiche';
import { FilDuCarnet } from './fil-du-carnet';

const LONGUEUR_TITRE = 255;

/** Le tour qui vient de finir, tel que le serveur l'a enregistré. */
const tourEnregistre = (
  question: string,
  reponse: ChatResponse,
): ConversationMessage[] => {
  const commun = {
    status: 'SUCCESS' as const,
    error_message: '',
    sources: null,
    verification: null,
    created_at: new Date().toISOString(),
  };
  return [
    {
      ...commun,
      // Identifiant provisoire : le serveur ne renvoie que celui de la réponse.
      id: -reponse.message_id,
      role: 'USER',
      content: question,
      sources_display: null,
      tools_used: [],
      artifacts: [],
    },
    {
      ...commun,
      id: reponse.message_id,
      role: 'ASSISTANT',
      content: reponse.answer_markdown,
      sources_display: reponse.sources_display ?? null,
      tools_used: reponse.tools_used,
      artifacts: reponse.artifacts ?? [],
    },
  ];
};

type CarnetAssistantProps = {
  /** Absent : nouveau carnet, créé par la première question. */
  conversationId?: number;
  sites: SiteDuPerimetre[];
  /** La personne a le droit de lire les chiffres du dépistage. */
  litLesChiffres: boolean;
};

/**
 * Carnet de l'assistant. Le fil vient du cache de la conversation ; seules la
 * question en cours et son éventuel échec vivent dans l'écran.
 */
export function CarnetAssistant({
  conversationId,
  sites,
  litLesChiffres,
}: CarnetAssistantProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { perimetre, choisir } = usePerimetreCarnet();

  const existe = conversationId !== undefined;
  const conversation = useConversation(conversationId ?? 0, {
    enabled: existe,
  });

  const [enVol, setEnVol] = useState<ChatMessage[]>([]);
  const [occupe, setOccupe] = useState(false);
  const [etapes, setEtapes] = useState<EtapeEnCours[]>([]);
  const abandon = useRef<AbortController | null>(null);
  useEffect(() => () => abandon.current?.abort(), []);

  const enregistrer = (question: string, reponse: ChatResponse) => {
    const tour = tourEnregistre(question, reponse);
    const maintenant = new Date().toISOString();
    queryClient.setQueryData<ConversationDetail>(
      getConversationQueryOptions(reponse.conversation_id).queryKey,
      (ancienne) =>
        ancienne
          ? {
              ...ancienne,
              updated_at: maintenant,
              messages: [...ancienne.messages, ...tour],
            }
          : {
              id: reponse.conversation_id,
              title: question.slice(0, LONGUEUR_TITRE),
              created_at: maintenant,
              updated_at: maintenant,
              messages: tour,
            },
    );
    if (!existe) {
      router.replace(
        paths.aiReports.conversation.getHref(reponse.conversation_id),
      );
    }
    setEnVol([]);
  };

  const demander = async (question: string, lu: PerimetreCarnet) => {
    if (occupe) return;
    const posee: ChatMessage = {
      id: 'question-en-vol',
      role: 'user',
      content: question,
      timestamp: Date.now(),
    };
    setEnVol([posee]);
    setEtapes([]);
    setOccupe(true);
    const controleur = new AbortController();
    abandon.current = controleur;
    const envoi = {
      question,
      filters: litLesChiffres ? filtresDuPerimetre(lu) : {},
      signal: controleur.signal,
      ...(existe ? { conversation_id: conversationId } : {}),
    };

    try {
      let reponse: ChatResponse;
      try {
        reponse = await streamChat({
          ...envoi,
          onEvent: (e) => {
            if (e.type === 'step') {
              setEtapes((vues) => [
                ...vues.map((etape) => ({ ...etape, terminee: true })),
                { index: e.index, outils: [], terminee: false },
              ]);
            } else if (e.type === 'tools') {
              setEtapes((vues) =>
                vues.map((etape) =>
                  etape.index === e.index
                    ? { ...etape, outils: e.tools }
                    : etape,
                ),
              );
            }
          },
        });
      } catch (erreur) {
        const metier = (erreur as { business?: boolean }).business === true;
        if (metier || controleur.signal.aborted) throw erreur;
        // Flux coupé par le réseau avant d'avoir commencé : même question, sans flux.
        reponse = await postChat(envoi);
      }
      enregistrer(question, reponse);
    } catch (erreur) {
      if (controleur.signal.aborted) return;
      setEnVol([
        posee,
        {
          id: 'echec-en-vol',
          role: 'assistant',
          content: messageDEchec(erreur),
          timestamp: Date.now(),
          isError: true,
        },
      ]);
    } finally {
      setOccupe(false);
      // Le serveur garde aussi une question restée sans réponse.
      queryClient.invalidateQueries({ queryKey: ['ai-conversations'] });
    }
  };

  if (existe && conversation.isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (existe && conversation.isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
        <p className="text-sm text-muted-foreground">
          Carnet introuvable ou supprimé.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href={paths.aiReports.chat.getHref()}>Nouveau carnet</Link>
        </Button>
      </div>
    );
  }

  const messages = [
    ...(conversation.data?.messages ?? []).map(toChatMessage),
    ...enVol,
  ];
  const derniereQuestion = messages
    .filter(({ role }) => role === 'user')
    .at(-1);

  const changerDePerimetre = (suivant: PerimetreCarnet) => {
    choisir(suivant);
    if (derniereQuestion) demander(derniereQuestion.content, suivant);
  };

  return (
    <section
      aria-label="Carnet de questions"
      className="mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col"
    >
      {litLesChiffres ? (
        <BarrePerimetre
          perimetre={perimetre}
          sites={sites}
          occupe={occupe}
          onChange={changerDePerimetre}
        />
      ) : (
        <Bandeau ton="info">
          Avec vos droits, l&apos;assistant ne lit pas les chiffres du
          dépistage.
        </Bandeau>
      )}
      {messages.length === 0 ? (
        <AccueilDuCarnet
          avecFrequentes={litLesChiffres}
          onDemander={(question) => demander(question, perimetre)}
        />
      ) : (
        <FilDuCarnet
          messages={messages}
          enCours={occupe}
          etapes={etapes}
          conversationId={conversationId}
        />
      )}
      <div className="border-t border-border-strong pt-3">
        <ChampQuestion
          occupe={occupe}
          onDemander={(question) =>
            demander(question, litLesChiffres ? perimetre : PERIMETRE_ENTIER)
          }
        />
      </div>
    </section>
  );
}
