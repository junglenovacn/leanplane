import { useRef, useEffect, useCallback, useState } from 'react';
import { useGameStore } from '@/stores/gameStore';
import type { WSMessage } from '@shared/types';

const RECONNECT_DELAY = 3000;
const MAX_RECONNECT_ATTEMPTS = 10;

export function useWebSocket(roomId: string | null) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [connected, setConnected] = useState(false);

  const updateState = useGameStore((s) => s.updateState);
  const addRoundResult = useGameStore((s) => s.addRoundResult);
  const setWsConnected = useGameStore((s) => s.setWsConnected);

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const handleMessage = useCallback(
    (event: MessageEvent) => {
      try {
        const message: WSMessage = JSON.parse(event.data as string);

        switch (message.type) {
          case 'state_update': {
            updateState(message.state);
            break;
          }
          case 'round_complete': {
            addRoundResult(message.result);
            break;
          }
          case 'game_complete': {
            for (const result of message.results) {
              addRoundResult(result);
            }
            break;
          }
          case 'item_arrived': {
            break;
          }
          case 'error': {
            console.error(`[WS Error] ${message.message}`);
            break;
          }
        }
      } catch (err) {
        console.error('[WS] Failed to parse message:', err);
      }
    },
    [updateState, addRoundResult],
  );

  const connect = useCallback(() => {
    if (!roomId) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws?roomId=${roomId}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      reconnectAttemptsRef.current = 0;
      setConnected(true);
      setWsConnected(true);
    };

    ws.onclose = () => {
      setConnected(false);
      setWsConnected(false);
      wsRef.current = null;

      if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
        reconnectTimerRef.current = setTimeout(() => {
          reconnectAttemptsRef.current += 1;
          connect();
        }, RECONNECT_DELAY);
      }
    };

    ws.onerror = () => {
      ws.close();
    };

    ws.onmessage = handleMessage;
    wsRef.current = ws;
  }, [roomId, handleMessage, setWsConnected]);

  const send = useCallback(
    (message: WSMessage) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        console.warn('[WS] Cannot send, connection not open');
        return;
      }
      ws.send(JSON.stringify(message));
    },
    [],
  );

  useEffect(() => {
    connect();
    return () => {
      clearReconnectTimer();
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect, clearReconnectTimer]);

  return { send, connected };
}
