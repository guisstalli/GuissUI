'use client';

import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { useEffect, useRef } from 'react';

import { useNotifications as useToastStore } from '@/components/ui/notifications';
import { DELAIS } from '@/config/delais';
import { env } from '@/config/env';
import { CLE_MES_CAPACITES } from '@/lib/capabilities';
import { avecDelai } from '@/lib/delai';
import {
  useReportProgressStore,
  type ReportProgress,
} from '@/stores/report-progress-store';

import { useSocketStatusStore } from '../stores/socket-status-store';
import type { AppNotification } from '../types/schemas';

const RECONNECT_MIN_MS = 1_000;
const RECONNECT_MAX_MS = 30_000;

/**
 * Convert HTTP API URL (e.g. http://localhost:8000/api) into a WebSocket
 * base (e.g. ws://localhost:8000). The `/api` suffix is stripped so the
 * resulting URL matches `apps/notifications/routing.py` which mounts at
 * `ws/notifications/` on the project root.
 */
function deriveWebSocketBase(apiUrl: string): string | null {
  try {
    const url = new URL(apiUrl);
    const wsProtocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${wsProtocol}//${url.host}`;
  } catch {
    return null;
  }
}

function playPing() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtxClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtxClass) return;
    const ctx = new AudioCtxClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
    osc.onended = () => ctx.close().catch(() => undefined);
  } catch {
    // Audio is best-effort; ignore failures (autoplay policy, etc.)
  }
}

/**
 * Le système affiche cette notification même sur un écran verrouillé. Elle ne
 * reprend donc JAMAIS le titre ni le message reçus : ils portent des noms de
 * patients. Le contenu se lit dans l'application, une fois connecté.
 */
function showBrowserNotification(notificationId: number) {
  if (typeof window === 'undefined') return;
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    const browserNotif = new Notification('Nouvelle notification Guiss.', {
      body: 'Ouvrez l’application pour la lire.',
      icon: '/logo192.png',
      tag: `guiss-notif-${notificationId}`,
      requireInteraction: false,
    });
    browserNotif.onclick = () => {
      window.focus();
      browserNotif.close();
    };
  } catch {
    // Some browsers throw on `new Notification` from non-user contexts.
  }
}

/**
 * Rafraîchit la liste des inscriptions d'un événement à la volée.
 *
 * La notification temps réel arrivait bien, mais rien n'était invalidé : le
 * tableau ne bougeait qu'après un rechargement complet de la page.
 *
 * L'invalidation reste CHIRURGICALE : la liste et les compteurs de
 * l'événement concerné, jamais `['events']` en bloc (détail et liste de tous
 * les événements refaits à chaque inscription).
 */
export function invaliderInscriptions(
  queryClient: QueryClient,
  payload: AppNotification,
): void {
  // Le backend émettait ces notifications en catégorie « system » : on se fie
  // aussi à la présence d'une inscription dans les métadonnées, ce qui couvre
  // les notifications déjà en base et un backend pas encore redéployé.
  const concerneInscription =
    payload.category === 'inscription' ||
    typeof payload.metadata?.inscription_id === 'number';
  if (!concerneInscription) return;

  const eventId = payload.metadata?.event_id;
  if (typeof eventId === 'number') {
    queryClient.invalidateQueries({
      queryKey: ['events', eventId, 'inscriptions'],
    });
    // Les compteurs « Inscrits / Présents » sont sur la même page : sans eux,
    // la ligne apparaissait mais le compteur restait à l'ancienne valeur.
    queryClient.invalidateQueries({ queryKey: ['events', eventId, 'stats'] });
    return;
  }

  // L'événement n'est pas identifié : on ne touche QUE les listes
  // d'inscriptions, quel que soit l'événement — jamais les détails ni les stats.
  queryClient.invalidateQueries({
    predicate: (query) => query.queryKey[2] === 'inscriptions',
  });
}

/**
 * Opens a single WebSocket connection to the Django Channels notifications
 * consumer for the authenticated user. On message:
 *   - invalidates the notifications + unread-count queries (badge & list)
 *   - shows an in-app toast
 *   - shows a neutral browser notification, without content (if permission granted)
 *   - plays a short audible ping
 *
 * Auto-reconnects with capped exponential backoff on unexpected close.
 */
export function useNotificationSocket() {
  const { data: session, status } = useSession();
  const queryClient = useQueryClient();
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const attemptRef = useRef(0);

  const accessToken =
    status === 'authenticated' ? (session?.accessToken ?? null) : null;

  useEffect(() => {
    if (!accessToken) return;
    if (typeof window === 'undefined') return;

    const wsBase = deriveWebSocketBase(env.API_URL);
    if (!wsBase) return;

    let isCancelled = false;

    const connect = async () => {
      if (isCancelled) return;

      let wsUrl: string;
      try {
        const res = await avecDelai(DELAIS.ECRAN_MS, (signal) =>
          fetch(`${env.API_URL}/notifications/ws-ticket/`, {
            signal,
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}` },
            credentials: 'include',
          }),
        );
        if (!res.ok) throw new Error(`ws-ticket HTTP ${res.status}`);
        const data = (await res.json()) as { ticket?: string };
        if (!data.ticket || isCancelled) return;
        wsUrl = `${wsBase}/ws/notifications/?ticket=${encodeURIComponent(data.ticket)}`;
      } catch {
        // Repli silencieux : ne jamais exposer le JWT bearer en query string (P1-49)
        return;
      }

      if (isCancelled) return;
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        attemptRef.current = 0;
        useSocketStatusStore.getState().setConnected(true);
        // Rattrape ce qui a pu arriver pendant que la socket était coupée.
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      };

      socket.onmessage = (event) => {
        let brut: unknown = null;
        try {
          brut = JSON.parse(event.data);
        } catch {
          return;
        }
        if (!brut || typeof brut !== 'object') return;

        // La socket transporte désormais deux natures de messages. Sans ce
        // routage, chaque étape de génération produirait une bulle de
        // notification VIDE — `title` et `message` étant absents du payload de
        // progression.
        if ((brut as { type?: string }).type === 'report_progress') {
          const progression = brut as ReportProgress;
          useReportProgressStore.getState().publier(progression);
          // Génération terminée (ou échouée) : rafraîchir pour récupérer le
          // contenu et les fichiers. C'est ce qui remplace le sondage à 3 s.
          if (progression.status !== 'running') {
            queryClient.invalidateQueries({
              queryKey: ['ai-reports', 'detail', progression.report_id],
            });
            queryClient.invalidateQueries({ queryKey: ['ai-reports', 'list'] });
          }
          return;
        }

        // Message de contrôle, sans contenu : relire les droits suffit, la
        // veille des droits prévient la personne s'ils ont changé.
        if ((brut as { type?: string }).type === 'permissions_changed') {
          queryClient.invalidateQueries({ queryKey: CLE_MES_CAPACITES });
          return;
        }

        const payload = brut as AppNotification;

        queryClient.invalidateQueries({ queryKey: ['notifications'] });
        queryClient.invalidateQueries({
          queryKey: ['notifications', 'unread-count'],
        });

        invaliderInscriptions(queryClient, payload);

        useToastStore.getState().addNotification({
          type: 'info',
          title: payload.title,
          message: payload.message,
        });

        showBrowserNotification(payload.id);
        playPing();
      };

      socket.onclose = (event) => {
        socketRef.current = null;
        // Après démontage, une fermeture tardive ne doit pas écraser l'état
        // de la socket qui a pris le relais.
        if (!isCancelled) useSocketStatusStore.getState().setConnected(false);
        // Auth failure: don't reconnect (token will be refreshed elsewhere).
        if (event.code === 4001 || isCancelled) return;

        const delay = Math.min(
          RECONNECT_MAX_MS,
          RECONNECT_MIN_MS * 2 ** attemptRef.current,
        );
        attemptRef.current += 1;
        reconnectTimeoutRef.current = setTimeout(connect, delay);
      };

      socket.onerror = () => {
        // onclose will fire next — let it handle reconnection.
      };
    };

    connect();

    return () => {
      isCancelled = true;
      useSocketStatusStore.getState().setConnected(false);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      if (socketRef.current) {
        socketRef.current.close(1000);
        socketRef.current = null;
      }
      attemptRef.current = 0;
    };
  }, [accessToken, queryClient]);
}

export function NotificationSocketProvider() {
  useNotificationSocket();
  return null;
}
