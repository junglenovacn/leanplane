import { v4 as uuidv4 } from 'uuid';
import type {
  Room,
  Player,
  StationState,
  ProductionItem,
  Round,
  RoundResult,
  RoomStatusResponse,
  StationStatusResponse,
  PlayerInfo,
  CreateRoomRequest,
  ProductionMode,
  StationType,
} from '../../shared/types.js';
import { STATION_CONFIGS } from '../../shared/types.js';

const rooms = new Map<string, Room>();
const players = new Map<string, Player>();
const stations = new Map<string, StationState>();
const rounds = new Map<string, Round[]>();
const roundResults = new Map<string, RoundResult[]>();
const wipHistory = new Map<string, { timestamp: number; wip: number }[]>();

export function getRoom(roomId: string): Room | undefined {
  return rooms.get(roomId);
}

export function getRoomByCode(code: string): Room | undefined {
  for (const room of rooms.values()) {
    if (room.code === code) return room;
  }
  return undefined;
}

export function getPlayer(playerId: string): Player | undefined {
  return players.get(playerId);
}

export function getStation(stationId: string): StationState | undefined {
  return stations.get(stationId);
}

export function getStationsByRoom(roomId: string): StationState[] {
  const result: StationState[] = [];
  for (const station of stations.values()) {
    if (station.roomId === roomId) {
      result.push(station);
    }
  }
  return result.sort((a, b) => a.orderIndex - b.orderIndex);
}

export function getPlayersByRoom(roomId: string): Player[] {
  const result: Player[] = [];
  for (const player of players.values()) {
    if (player.roomId === roomId) {
      result.push(player);
    }
  }
  return result;
}

export interface AvailableRoom {
  roomId: string;
  code: string;
  status: Room['status'];
  currentRound: number;
  totalRounds: number;
  playerCount: number;
  createdAt: number;
}

export function getAvailableRooms(): AvailableRoom[] {
  const result: AvailableRoom[] = [];
  for (const room of rooms.values()) {
    if (room.status === 'finished') continue;
    const roomPlayers = getPlayersByRoom(room.id);
    result.push({
      roomId: room.id,
      code: room.code,
      status: room.status,
      currentRound: room.currentRound,
      totalRounds: room.totalRounds,
      playerCount: roomPlayers.length,
      createdAt: room.createdAt,
    });
  }
  return result.sort((a, b) => b.createdAt - a.createdAt);
}

export function getRounds(roomId: string): Round[] {
  return rounds.get(roomId) || [];
}

export function getRoundResults(roomId: string): RoundResult[] {
  return roundResults.get(roomId) || [];
}

export function getWipHistory(roomId: string): { timestamp: number; wip: number }[] {
  return wipHistory.get(roomId) || [];
}

export function addWipRecord(roomId: string, record: { timestamp: number; wip: number }): void {
  if (!wipHistory.has(roomId)) {
    wipHistory.set(roomId, []);
  }
  wipHistory.get(roomId)!.push(record);
}

export function clearWipHistory(roomId: string): void {
  wipHistory.set(roomId, []);
}

export function createRoom(req: CreateRoomRequest): { room: Room; code: string } {
  const id = uuidv4();
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();

  const room: Room = {
    id,
    code,
    totalRounds: req.rounds,
    roundDuration: req.roundDuration,
    productType: req.productType,
    difficulty: req.difficulty,
    status: 'waiting',
    currentRound: 0,
    createdAt: Date.now(),
  };

  rooms.set(id, room);

  for (let i = 0; i < STATION_CONFIGS.length; i++) {
    const config = STATION_CONFIGS[i];
    const stationId = uuidv4();
    const station: StationState = {
      id: stationId,
      roomId: id,
      type: config.type,
      orderIndex: i,
      playerId: null,
      pendingItems: [],
      completedItems: 0,
      defectiveItems: 0,
      isBottleneck: false,
    };
    stations.set(stationId, station);
  }

  rounds.set(id, []);
  roundResults.set(id, []);
  wipHistory.set(id, []);

  return { room, code };
}

export function addPlayer(roomId: string, nickname: string): Player | null {
  const room = rooms.get(roomId);
  if (!room) return null;

  const id = uuidv4();
  const player: Player = {
    id,
    roomId,
    nickname,
    stationId: null,
    isReady: false,
    joinedAt: Date.now(),
  };

  players.set(id, player);
  return player;
}

export function assignStation(playerId: string, stationId: string): boolean {
  const player = players.get(playerId);
  const station = stations.get(stationId);
  if (!player || !station) return false;
  if (station.roomId !== player.roomId) return false;
  if (station.playerId !== null) return false;

  if (player.stationId) {
    const oldStation = stations.get(player.stationId);
    if (oldStation) {
      oldStation.playerId = null;
    }
  }

  player.stationId = stationId;
  station.playerId = playerId;
  return true;
}

export function setPlayerReady(playerId: string): boolean {
  const player = players.get(playerId);
  if (!player) return false;
  player.isReady = true;
  return true;
}

export function updateRoomStatus(roomId: string, status: Room['status']): void {
  const room = rooms.get(roomId);
  if (room) {
    room.status = status;
  }
}

export function updateRoomCurrentRound(roomId: string, roundNumber: number): void {
  const room = rooms.get(roomId);
  if (room) {
    room.currentRound = roundNumber;
  }
}

export function addRound(roomId: string, round: Round): void {
  if (!rounds.has(roomId)) {
    rounds.set(roomId, []);
  }
  rounds.get(roomId)!.push(round);
}

export function updateRound(roomId: string, roundNumber: number, updates: Partial<Round>): void {
  const roomRounds = rounds.get(roomId);
  if (!roomRounds) return;
  const round = roomRounds.find((r) => r.roundNumber === roundNumber);
  if (round) {
    Object.assign(round, updates);
  }
}

export function getCurrentRound(roomId: string): Round | undefined {
  const roomRounds = rounds.get(roomId);
  if (!roomRounds || roomRounds.length === 0) return undefined;
  return roomRounds[roomRounds.length - 1];
}

export function addRoundResult(roomId: string, result: RoundResult): void {
  if (!roundResults.has(roomId)) {
    roundResults.set(roomId, []);
  }
  roundResults.get(roomId)!.push(result);
}

export function addPendingItem(stationId: string, item: ProductionItem): void {
  const station = stations.get(stationId);
  if (station) {
    station.pendingItems.push(item);
  }
}

export function removePendingItem(stationId: string, itemId: string): ProductionItem | undefined {
  const station = stations.get(stationId);
  if (!station) return undefined;
  const idx = station.pendingItems.findIndex((i) => i.id === itemId);
  if (idx === -1) return undefined;
  return station.pendingItems.splice(idx, 1)[0];
}

export function incrementCompleted(stationId: string): void {
  const station = stations.get(stationId);
  if (station) {
    station.completedItems++;
  }
}

export function incrementDefective(stationId: string): void {
  const station = stations.get(stationId);
  if (station) {
    station.defectiveItems++;
  }
}

export function updateBottleneck(roomId: string): void {
  const roomStations = getStationsByRoom(roomId);
  let maxPending = 0;
  let bottleneckId = '';

  for (const s of roomStations) {
    if (s.pendingItems.length > maxPending) {
      maxPending = s.pendingItems.length;
      bottleneckId = s.id;
    }
    s.isBottleneck = false;
  }

  if (bottleneckId) {
    const bottleneck = stations.get(bottleneckId);
    if (bottleneck) {
      bottleneck.isBottleneck = true;
    }
  }
}

export function getProductionModeForRound(roundNumber: number): ProductionMode {
  if (roundNumber === 1) return 'push';
  if (roundNumber === 2) return 'pull';
  return 'improvement';
}

export function getRoomStatusResponse(roomId: string): RoomStatusResponse | null {
  const room = rooms.get(roomId);
  if (!room) return null;

  const roomStations = getStationsByRoom(roomId);
  const roomPlayers = getPlayersByRoom(roomId);
  const currentRound = getCurrentRound(roomId);

  let roundTimeRemaining = 0;
  if (currentRound && currentRound.status === 'playing' && currentRound.startedAt) {
    const elapsed = Date.now() - currentRound.startedAt;
    roundTimeRemaining = Math.max(0, room.roundDuration * 1000 - elapsed);
  }

  const stationResponses: StationStatusResponse[] = roomStations.map((s) => {
    const player = s.playerId ? players.get(s.playerId) : null;
    return {
      stationId: s.id,
      stationType: s.type,
      orderIndex: s.orderIndex,
      playerId: s.playerId,
      playerName: player ? player.nickname : null,
      pendingItems: s.pendingItems.filter((i) => i.quality === 'unknown').length,
      processedItems: s.pendingItems.filter((i) => i.quality === 'ok').length,
      completedItems: s.completedItems,
      defectiveItems: s.defectiveItems,
      isBottleneck: s.isBottleneck,
    };
  });

  const playerInfos: PlayerInfo[] = roomPlayers.map((p) => {
    const station = p.stationId ? stations.get(p.stationId) : null;
    return {
      playerId: p.id,
      nickname: p.nickname,
      stationId: p.stationId,
      stationType: station ? station.type : null,
      isReady: p.isReady,
    };
  });

  return {
    roomId: room.id,
    code: room.code,
    status: room.status,
    currentRound: room.currentRound,
    totalRounds: room.totalRounds,
    productionMode: currentRound ? currentRound.productionMode : 'push',
    roundTimeRemaining,
    stations: stationResponses,
    players: playerInfos,
  };
}

export function resetStationsForNewRound(roomId: string): void {
  const roomStations = getStationsByRoom(roomId);
  for (const s of roomStations) {
    s.pendingItems = [];
    s.completedItems = 0;
    s.defectiveItems = 0;
    s.isBottleneck = false;
  }
}

export function getTotalPendingItems(roomId: string): number {
  const roomStations = getStationsByRoom(roomId);
  let total = 0;
  for (const s of roomStations) {
    total += s.pendingItems.length;
  }
  return total;
}

export function getFirstStation(roomId: string): StationState | undefined {
  const roomStations = getStationsByRoom(roomId);
  return roomStations[0];
}

export function getLastStation(roomId: string): StationState | undefined {
  const roomStations = getStationsByRoom(roomId);
  return roomStations[roomStations.length - 1];
}

export function getStationByOrder(roomId: string, orderIndex: number): StationState | undefined {
  const roomStations = getStationsByRoom(roomId);
  return roomStations.find((s) => s.orderIndex === orderIndex);
}

export function getUpstreamStation(roomId: string, stationId: string): StationState | undefined {
  const station = stations.get(stationId);
  if (!station) return undefined;
  if (station.orderIndex === 0) return undefined;
  return getStationByOrder(roomId, station.orderIndex - 1);
}

export function getDownstreamStation(roomId: string, stationId: string): StationState | undefined {
  const station = stations.get(stationId);
  if (!station) return undefined;
  const roomStations = getStationsByRoom(roomId);
  if (station.orderIndex >= roomStations.length - 1) return undefined;
  return getStationByOrder(roomId, station.orderIndex + 1);
}
