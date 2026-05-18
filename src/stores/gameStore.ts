import { create } from 'zustand';
import type { RoomStatusResponse, RoundResult, StationStatusResponse } from '@shared/types';

interface GameState {
  roomId: string | null;
  roomCode: string | null;
  roomStatus: RoomStatusResponse | null;
  playerId: string | null;
  playerName: string | null;
  stationId: string | null;
  wsConnected: boolean;
  roundResults: RoundResult[];
  wipHistory: { time: number; wip: number }[];
}

interface GameActions {
  setRoomInfo: (roomId: string, roomCode: string) => void;
  setPlayerInfo: (playerId: string, playerName: string, stationId: string | null) => void;
  updateState: (state: RoomStatusResponse) => void;
  setWsConnected: (connected: boolean) => void;
  addRoundResult: (result: RoundResult) => void;
  setWipHistory: (history: { time: number; wip: number }[]) => void;
  reset: () => void;
}

const initialState: GameState = {
  roomId: null,
  roomCode: null,
  roomStatus: null,
  playerId: null,
  playerName: null,
  stationId: null,
  wsConnected: false,
  roundResults: [],
  wipHistory: [],
};

export const useGameStore = create<GameState & GameActions>()((set, get) => ({
  ...initialState,

  setRoomInfo: (roomId, roomCode) => set({ roomId, roomCode }),

  setPlayerInfo: (playerId, playerName, stationId) => set({ playerId, playerName, stationId }),

  updateState: (roomStatus) => {
    const prev = get().roomStatus;
    const totalWip = roomStatus.stations.reduce((sum, s) => sum + s.pendingItems, 0);
    const newEntry = { time: Date.now(), wip: totalWip };
    const existingHistory = get().wipHistory;
    const wipHistory = prev ? [...existingHistory, newEntry].slice(-100) : existingHistory;
    set({ roomStatus, wipHistory });
  },

  setWsConnected: (wsConnected) => set({ wsConnected }),

  addRoundResult: (result) =>
    set((state) => ({ roundResults: [...state.roundResults, result] })),

  setWipHistory: (wipHistory) => set({ wipHistory }),

  reset: () => set(initialState),
}));

export function useCurrentStation(): StationStatusResponse | null {
  const roomStatus = useGameStore((s) => s.roomStatus);
  const stationId = useGameStore((s) => s.stationId);
  if (!roomStatus || !stationId) return null;
  return roomStatus.stations.find((s) => s.stationId === stationId) ?? null;
}

export function useIsPlayerReady(): boolean {
  const roomStatus = useGameStore((s) => s.roomStatus);
  const playerId = useGameStore((s) => s.playerId);
  if (!roomStatus || !playerId) return false;
  const player = roomStatus.players.find((p) => p.playerId === playerId);
  return player?.isReady ?? false;
}

export function useAllPlayersReady(): boolean {
  const roomStatus = useGameStore((s) => s.roomStatus);
  if (!roomStatus || roomStatus.players.length === 0) return false;
  return roomStatus.players.every((p) => p.isReady);
}
