import type { WebSocket } from 'ws';
import * as state from '../services/gameState.js';
import * as gameLogic from '../services/gameLogic.js';
import type { WSMessage } from '../../shared/types.js';

const roomConnections = new Map<string, Set<WebSocket>>();

gameLogic.setOnStateChange((roomId: string) => {
  broadcastStateUpdate(roomId);
});

function broadcastToRoom(roomId: string, message: WSMessage): void {
  const connections = roomConnections.get(roomId);
  if (!connections) return;

  const data = JSON.stringify(message);
  for (const ws of connections) {
    if (ws.readyState === ws.OPEN) {
      ws.send(data);
    }
  }
}

function broadcastStateUpdate(roomId: string): void {
  const roomState = state.getRoomStatusResponse(roomId);
  if (!roomState) return;
  broadcastToRoom(roomId, { type: 'state_update', roomId, state: roomState });
}

export function handleConnection(ws: WebSocket, roomId: string): void {
  const room = state.getRoom(roomId);
  if (!room) {
    ws.send(JSON.stringify({ type: 'error', message: 'Room not found' }));
    ws.close();
    return;
  }

  if (!roomConnections.has(roomId)) {
    roomConnections.set(roomId, new Set());
  }
  roomConnections.get(roomId)!.add(ws);

  ws.on('close', () => {
    const connections = roomConnections.get(roomId);
    if (connections) {
      connections.delete(ws);
      if (connections.size === 0) {
        roomConnections.delete(roomId);
      }
    }
  });

  broadcastStateUpdate(roomId);

  ws.on('message', (raw: Buffer) => {
    let message: WSMessage;
    try {
      message = JSON.parse(raw.toString()) as WSMessage;
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      return;
    }

    switch (message.type) {
      case 'join_room': {
        const existing = state.getPlayer(message.playerId);
        if (!existing) {
          state.addPlayer(message.roomId, message.nickname);
        }
        broadcastStateUpdate(message.roomId);
        break;
      }

      case 'select_station': {
        state.assignStation(message.playerId, message.stationId);
        broadcastStateUpdate(message.roomId);
        break;
      }

      case 'player_ready': {
        state.setPlayerReady(message.playerId);
        broadcastStateUpdate(message.roomId);
        break;
      }

      case 'start_round': {
        const success = gameLogic.startRound(message.roomId);
        if (success) {
          broadcastStateUpdate(message.roomId);
        } else {
          ws.send(JSON.stringify({ type: 'error', message: 'Failed to start round' }));
        }
        break;
      }

      case 'pause_round': {
        const success = gameLogic.pauseRound(message.roomId);
        if (success) {
          broadcastStateUpdate(message.roomId);
        }
        break;
      }

      case 'resume_round': {
        const success = gameLogic.resumeRound(message.roomId);
        if (success) {
          broadcastStateUpdate(message.roomId);
        }
        break;
      }

      case 'end_round': {
        const result = gameLogic.endRound(message.roomId);
        if (result) {
          broadcastStateUpdate(message.roomId);
          broadcastToRoom(message.roomId, {
            type: 'round_complete',
            roomId: message.roomId,
            result,
          });

          const room = state.getRoom(message.roomId);
          if (room && room.status === 'finished') {
            const allResults = state.getRoundResults(message.roomId);
            broadcastToRoom(message.roomId, {
              type: 'game_complete',
              roomId: message.roomId,
              results: allResults,
            });
          }
        }
        break;
      }

      case 'process_complete': {
        gameLogic.processItem(
          message.roomId,
          message.stationId,
          message.itemId,
          message.quality
        );
        broadcastStateUpdate(message.roomId);
        break;
      }

      case 'pass_items': {
        gameLogic.passItems(message.roomId, message.fromStation, message.count);
        broadcastStateUpdate(message.roomId);
        break;
      }

      case 'request_item': {
        gameLogic.requestItem(message.roomId, message.stationId);
        broadcastStateUpdate(message.roomId);
        break;
      }

      case 'emergency_command': {
        broadcastToRoom(message.roomId, {
          type: 'state_update',
          roomId: message.roomId,
          state: state.getRoomStatusResponse(message.roomId)!,
        });
        break;
      }

      default:
        ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
    }
  });
}
