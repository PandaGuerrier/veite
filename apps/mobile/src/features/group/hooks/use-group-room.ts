import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/features/auth/providers/auth-provider';
import type { DeckCard } from '@/features/movies/api/movies-api';
import { haptics } from '@/lib/haptics';

import { GROUP_SOCKET_URL, cardKey, type ClientMessage, type Room, type ServerMessage } from '../api/group-api';

const locale = Intl.DateTimeFormat().resolvedOptions().locale.split('-')[0];
/** Back-off between reconnection attempts, capped: the tunnel or the phone's network blinked. */
const RETRY_MS = [500, 1000, 2000, 4000, 8000];

export type ConnectionStatus = 'connecting' | 'online' | 'offline';

/**
 * One live group room over a websocket. The server keeps the seat for a minute after a drop,
 * so reconnecting resumes the same room, deck and answers without the user doing anything.
 */
export function useGroupRoom() {
  const { token } = useAuth();
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [me, setMe] = useState<string | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [cards, setCards] = useState<DeckCard[]>([]);
  const [error, setError] = useState<string | null>(null);
  const socket = useRef<WebSocket | null>(null);
  const pending = useRef<ClientMessage[] | null>([]);
  const closedByUs = useRef(false);
  const phase = useRef<Room['phase'] | null>(null);

  const send = useCallback((message: ClientMessage) => {
    const ws = socket.current;
    // Before the server said "ready", messages wait: the first one must be the auth.
    if (ws && ws.readyState === WebSocket.OPEN && pending.current === null) {
      ws.send(JSON.stringify(message));
    } else {
      (pending.current ??= []).push(message);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    closedByUs.current = false;
    let attempt = 0;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let keepAlive: ReturnType<typeof setInterval> | null = null;

    const open = () => {
      setStatus('connecting');
      const ws = new WebSocket(GROUP_SOCKET_URL);
      socket.current = ws;
      pending.current ??= [];

      ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', token, locale }));

      ws.onmessage = (event) => {
        const message = JSON.parse(String(event.data)) as ServerMessage;
        switch (message.type) {
          case 'ready': {
            attempt = 0;
            setMe(message.me);
            setStatus('online');
            const queued = pending.current ?? [];
            pending.current = null;
            for (const item of queued) ws.send(JSON.stringify(item));
            break;
          }
          case 'state': {
            const previous = phase.current;
            phase.current = message.room.phase;
            if (previous !== message.room.phase) {
              if (message.room.phase === 'done') {
                if (message.room.result?.winner) haptics.success();
                else haptics.warning();
              } else if (message.room.phase === 'voting' || message.room.phase === 'moods') haptics.medium();
            }
            if (message.room.phase !== 'voting') setCards([]);
            setRoom(message.room);
            break;
          }
          case 'deck': {
            const answered = new Set(message.answered);
            setCards(message.cards.filter((card) => !answered.has(cardKey(card))));
            break;
          }
          case 'left':
            phase.current = null;
            setRoom(null);
            setCards([]);
            break;
          case 'error':
            haptics.error();
            setError(message.message);
            break;
        }
      };

      ws.onclose = (event) => {
        socket.current = null;
        if (closedByUs.current) return;
        if (event.code === 4001) {
          setStatus('offline');
          setError('Session expirée, reconnecte-toi.');
          return;
        }
        setStatus('offline');
        retry = setTimeout(open, RETRY_MS[Math.min(attempt++, RETRY_MS.length - 1)]);
      };
    };

    open();
    // Some mobile networks drop silent sockets sooner than the server's own pings.
    keepAlive = setInterval(() => {
      if (socket.current?.readyState === WebSocket.OPEN && pending.current === null) {
        socket.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25_000);

    return () => {
      closedByUs.current = true;
      if (retry) clearTimeout(retry);
      if (keepAlive) clearInterval(keepAlive);
      socket.current?.close();
      socket.current = null;
    };
  }, [token]);

  const vote = useCallback(
    (card: DeckCard, like: boolean) => {
      setCards((current) => current.filter((entry) => cardKey(entry) !== cardKey(card)));
      send({ type: 'vote', key: cardKey(card), like });
    },
    [send]
  );

  return {
    status,
    me,
    room,
    cards,
    error,
    clearError: () => setError(null),
    send,
    vote,
  };
}
