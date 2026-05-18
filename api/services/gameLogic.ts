import { v4 as uuidv4 } from 'uuid';
import type {
  Round,
  RoundResult,
  StationMetric,
  ProductionItem,
  ItemQuality,
  ProductionMode,
} from '../../shared/types.js';
import {
  PUSH_BATCH_SIZE,
  PULL_KANBAN_LIMIT,
  STATION_CONFIGS,
} from '../../shared/types.js';
import * as state from './gameState.js';

const autoGenerateTimers = new Map<string, NodeJS.Timeout>();
const roundTimers = new Map<string, NodeJS.Timeout>();
const wipTrackers = new Map<string, NodeJS.Timeout>();
const broadcastTimers = new Map<string, NodeJS.Timeout>();
const autoWorkerTimers = new Map<string, NodeJS.Timeout>();

let onStateChange: ((roomId: string) => void) | null = null;

export function setOnStateChange(callback: (roomId: string) => void): void {
  onStateChange = callback;
}

function notifyStateChange(roomId: string): void {
  if (onStateChange) {
    onStateChange(roomId);
  }
}

export function startRound(roomId: string): boolean {
  const room = state.getRoom(roomId);
  if (!room) return false;
  if (room.status === 'finished') return false;
  if (room.status === 'playing') return false;

  const currentRound = room.currentRound + 1;
  if (currentRound > room.totalRounds) return false;

  const productionMode = state.getProductionModeForRound(currentRound);

  state.updateRoomCurrentRound(roomId, currentRound);
  state.updateRoomStatus(roomId, 'playing');
  state.resetStationsForNewRound(roomId);
  state.clearWipHistory(roomId);

  const round: Round = {
    id: currentRound,
    roomId,
    roundNumber: currentRound,
    productionMode,
    status: 'playing',
    duration: room.roundDuration,
    startedAt: Date.now(),
    endedAt: null,
  };

  state.addRound(roomId, round);

  startAutoGenerate(roomId, productionMode);
  startRoundTimer(roomId, room.roundDuration * 1000);
  startWipTracker(roomId);
  startBroadcastTimer(roomId);
  startAutoWorker(roomId);

  return true;
}

function startAutoGenerate(roomId: string, mode: ProductionMode): void {
  stopAutoGenerate(roomId);

  const interval = mode === 'push' ? 3000 : 3000;

  const timer = setInterval(() => {
    const room = state.getRoom(roomId);
    if (!room || room.status !== 'playing') {
      stopAutoGenerate(roomId);
      return;
    }

    const firstStation = state.getFirstStation(roomId);
    if (!firstStation) return;

    if (mode === 'push') {
      const item = createProductionItem(firstStation.id);
      state.addPendingItem(firstStation.id, item);
      state.updateBottleneck(roomId);
      notifyStateChange(roomId);
    } else {
      const unknownCount = firstStation.pendingItems.filter((i) => i.quality === 'unknown').length;
      if (unknownCount < PULL_KANBAN_LIMIT) {
        const item = createProductionItem(firstStation.id);
        state.addPendingItem(firstStation.id, item);
        state.updateBottleneck(roomId);
        notifyStateChange(roomId);
      }
    }
  }, interval);

  autoGenerateTimers.set(roomId, timer);
}

function stopAutoGenerate(roomId: string): void {
  const timer = autoGenerateTimers.get(roomId);
  if (timer) {
    clearInterval(timer);
    autoGenerateTimers.delete(roomId);
  }
}

function startRoundTimer(roomId: string, duration: number): void {
  stopRoundTimer(roomId);

  const timer = setTimeout(() => {
    endRound(roomId);
  }, duration);

  roundTimers.set(roomId, timer);
}

function stopRoundTimer(roomId: string): void {
  const timer = roundTimers.get(roomId);
  if (timer) {
    clearTimeout(timer);
    roundTimers.delete(roomId);
  }
}

function startWipTracker(roomId: string): void {
  stopWipTracker(roomId);

  const timer = setInterval(() => {
    const room = state.getRoom(roomId);
    if (!room || room.status !== 'playing') {
      stopWipTracker(roomId);
      return;
    }

    const wip = state.getTotalPendingItems(roomId);
    state.addWipRecord(roomId, { timestamp: Date.now(), wip });
  }, 2000);

  wipTrackers.set(roomId, timer);
}

function stopWipTracker(roomId: string): void {
  const tracker = wipTrackers.get(roomId);
  if (tracker) {
    clearInterval(tracker);
    wipTrackers.delete(roomId);
  }
}

function startBroadcastTimer(roomId: string): void {
  stopBroadcastTimer(roomId);

  const timer = setInterval(() => {
    const room = state.getRoom(roomId);
    if (!room || room.status !== 'playing') {
      stopBroadcastTimer(roomId);
      return;
    }
    notifyStateChange(roomId);
  }, 1000);

  broadcastTimers.set(roomId, timer);
}

function stopBroadcastTimer(roomId: string): void {
  const timer = broadcastTimers.get(roomId);
  if (timer) {
    clearInterval(timer);
    broadcastTimers.delete(roomId);
  }
}

function startAutoWorker(roomId: string): void {
  stopAutoWorker(roomId);

  const timer = setInterval(() => {
    const room = state.getRoom(roomId);
    if (!room || room.status !== 'playing') {
      stopAutoWorker(roomId);
      return;
    }

    const stations = state.getStationsByRoom(roomId);
    let changed = false;

    for (const station of stations) {
      if (station.playerId) continue;

      const unknownItems = station.pendingItems.filter((i) => i.quality === 'unknown');
      if (unknownItems.length > 0) {
        const item = unknownItems[0];
        item.quality = 'ok';
        item.history.push({ station: station.id, timestamp: Date.now(), quality: 'ok' });
        changed = true;
      }

      const okItems = station.pendingItems.filter((i) => i.quality === 'ok');
      if (okItems.length > 0) {
        passItems(roomId, station.id, 1);
        changed = true;
      }
    }

    if (changed) {
      state.updateBottleneck(roomId);
      notifyStateChange(roomId);
    }
  }, 2000);

  autoWorkerTimers.set(roomId, timer);
}

function stopAutoWorker(roomId: string): void {
  const timer = autoWorkerTimers.get(roomId);
  if (timer) {
    clearInterval(timer);
    autoWorkerTimers.delete(roomId);
  }
}

function createProductionItem(stationId: string): ProductionItem {
  const id = uuidv4();
  return {
    id,
    currentStation: stationId,
    quality: 'unknown',
    history: [{ station: stationId, timestamp: Date.now(), quality: 'unknown' }],
    createdAt: Date.now(),
  };
}

export function processItem(
  roomId: string,
  stationId: string,
  _itemId: string,
  quality: ItemQuality
): boolean {
  const room = state.getRoom(roomId);
  if (!room || room.status !== 'playing') return false;

  const station = state.getStation(stationId);
  if (!station || station.roomId !== roomId) return false;

  const item = station.pendingItems.find((i) => i.quality === 'unknown');
  if (!item) return false;

  item.quality = quality;
  item.history.push({ station: stationId, timestamp: Date.now(), quality });

  if (quality === 'defective') {
    state.removePendingItem(stationId, item.id);
    state.incrementDefective(stationId);
  }

  state.updateBottleneck(roomId);
  return true;
}

export function passItems(
  roomId: string,
  fromStationId: string,
  count: number
): boolean {
  const room = state.getRoom(roomId);
  if (!room || room.status !== 'playing') return false;

  const fromStation = state.getStation(fromStationId);
  if (!fromStation || fromStation.roomId !== roomId) return false;

  const currentRound = state.getCurrentRound(roomId);
  if (!currentRound) return false;

  const mode = currentRound.productionMode;

  const downstream = state.getDownstreamStation(roomId, fromStationId);
  if (!downstream) {
    const itemsToExit = fromStation.pendingItems.filter(
      (i) => i.quality === 'ok'
    );
    for (const item of itemsToExit.slice(0, count)) {
      state.removePendingItem(fromStationId, item.id);
      state.incrementCompleted(fromStationId);
    }
    state.updateBottleneck(roomId);
    return true;
  }

  if (mode === 'push') {
    const processedItems = fromStation.pendingItems.filter(
      (i) => i.quality === 'ok'
    );
    const toTransfer = processedItems.slice(0, Math.min(count, PUSH_BATCH_SIZE));

    for (const item of toTransfer) {
      state.removePendingItem(fromStationId, item.id);
      item.currentStation = downstream.id;
      item.quality = 'unknown';
      item.history.push({
        station: downstream.id,
        timestamp: Date.now(),
        quality: 'unknown',
      });
      state.addPendingItem(downstream.id, item);
      state.incrementCompleted(fromStationId);
    }
  } else {
    const processedItems = fromStation.pendingItems.filter(
      (i) => i.quality === 'ok'
    );
    if (processedItems.length === 0) return false;

    if (downstream.pendingItems.length >= PULL_KANBAN_LIMIT) {
      return false;
    }

    const item = processedItems[0];
    state.removePendingItem(fromStationId, item.id);
    item.currentStation = downstream.id;
    item.quality = 'unknown';
    item.history.push({
      station: downstream.id,
      timestamp: Date.now(),
      quality: 'unknown',
    });
    state.addPendingItem(downstream.id, item);
    state.incrementCompleted(fromStationId);
  }

  state.updateBottleneck(roomId);
  return true;
}

export function requestItem(roomId: string, stationId: string): boolean {
  const room = state.getRoom(roomId);
  if (!room || room.status !== 'playing') return false;

  const currentRound = state.getCurrentRound(roomId);
  if (!currentRound || currentRound.productionMode === 'push') return false;

  const station = state.getStation(stationId);
  if (!station || station.roomId !== roomId) return false;
  if (station.orderIndex === 0) return false;

  const upstream = state.getUpstreamStation(roomId, stationId);
  if (!upstream) return false;

  if (station.pendingItems.length >= PULL_KANBAN_LIMIT) {
    return false;
  }

  const processedItems = upstream.pendingItems.filter(
    (i) => i.quality === 'ok'
  );

  if (processedItems.length === 0) {
    return false;
  }

  const item = processedItems[0];
  state.removePendingItem(upstream.id, item.id);
  item.currentStation = stationId;
  item.quality = 'unknown';
  item.history.push({
    station: stationId,
    timestamp: Date.now(),
    quality: 'unknown',
  });
  state.addPendingItem(stationId, item);
  state.incrementCompleted(upstream.id);

  state.updateBottleneck(roomId);
  return true;
}

export function endRound(roomId: string): RoundResult | null {
  const room = state.getRoom(roomId);
  if (!room) return null;

  const currentRound = state.getCurrentRound(roomId);
  if (!currentRound || currentRound.status !== 'playing') return null;

  stopAutoGenerate(roomId);
  stopRoundTimer(roomId);
  stopWipTracker(roomId);
  stopBroadcastTimer(roomId);
  stopAutoWorker(roomId);

  currentRound.status = 'completed';
  currentRound.endedAt = Date.now();
  state.updateRound(roomId, currentRound.roundNumber, {
    status: 'completed',
    endedAt: Date.now(),
  });

  const result = calculateRoundResult(roomId, currentRound.roundNumber);
  state.addRoundResult(roomId, result);

  if (room.currentRound >= room.totalRounds) {
    state.updateRoomStatus(roomId, 'finished');
  } else {
    state.updateRoomStatus(roomId, 'waiting');
  }

  notifyStateChange(roomId);

  return result;
}

function calculateRoundResult(roomId: string, roundNumber: number): RoundResult {
  const roomStations = state.getStationsByRoom(roomId);
  const currentRound = state.getCurrentRound(roomId);
  const wipRecords = state.getWipHistory(roomId);

  let totalOutput = 0;
  let totalDefective = 0;
  let leadTime = 0;
  let leadTimeCount = 0;

  const stationMetrics: StationMetric[] = [];

  for (const station of roomStations) {
    const config = STATION_CONFIGS[station.orderIndex];
    totalOutput += station.completedItems;
    totalDefective += station.defectiveItems;

    let maxQueueLength = 0;
    for (const record of wipRecords) {
      if (record.wip > maxQueueLength) {
        maxQueueLength = record.wip;
      }
    }

    stationMetrics.push({
      stationId: station.id,
      stationType: station.type,
      throughput: station.completedItems,
      defectCount: station.defectiveItems,
      avgProcessTime: config.standardTime,
      maxQueueLength,
    });
  }

  const lastStation = state.getLastStation(roomId);
  if (lastStation) {
    for (const item of lastStation.pendingItems) {
      if (item.quality === 'ok' && item.createdAt) {
        const exitTime = item.history[item.history.length - 1]?.timestamp || Date.now();
        leadTime += exitTime - item.createdAt;
        leadTimeCount++;
      }
    }
  }

  const avgWip = wipRecords.length > 0
    ? wipRecords.reduce((sum, r) => sum + r.wip, 0) / wipRecords.length
    : 0;
  const maxWip = wipRecords.length > 0
    ? Math.max(...wipRecords.map((r) => r.wip))
    : 0;

  return {
    roundNumber,
    productionMode: currentRound?.productionMode || 'push',
    totalOutput,
    totalDefective,
    leadTime: leadTimeCount > 0 ? leadTime / leadTimeCount : 0,
    avgWip: Math.round(avgWip * 100) / 100,
    maxWip,
    stationMetrics,
  };
}

export function pauseRound(roomId: string): boolean {
  const room = state.getRoom(roomId);
  if (!room || room.status !== 'playing') return false;

  const currentRound = state.getCurrentRound(roomId);
  if (!currentRound || currentRound.status !== 'playing') return false;

  stopAutoGenerate(roomId);
  stopRoundTimer(roomId);
  stopWipTracker(roomId);
  stopBroadcastTimer(roomId);
  stopAutoWorker(roomId);

  state.updateRoomStatus(roomId, 'paused');
  state.updateRound(roomId, currentRound.roundNumber, { status: 'paused' });

  return true;
}

export function resumeRound(roomId: string): boolean {
  const room = state.getRoom(roomId);
  if (!room || room.status !== 'paused') return false;

  const currentRound = state.getCurrentRound(roomId);
  if (!currentRound || currentRound.status !== 'paused') return false;

  state.updateRoomStatus(roomId, 'playing');
  state.updateRound(roomId, currentRound.roundNumber, { status: 'playing' });

  const remainingTime = room.roundDuration * 1000 - (Date.now() - (currentRound.startedAt || 0));
  if (remainingTime > 0) {
    startRoundTimer(roomId, remainingTime);
  } else {
    endRound(roomId);
    return true;
  }

  startAutoGenerate(roomId, currentRound.productionMode);
  startWipTracker(roomId);
  startAutoWorker(roomId);

  return true;
}

export function cleanupRoom(roomId: string): void {
  stopAutoGenerate(roomId);
  stopRoundTimer(roomId);
  stopWipTracker(roomId);
  stopBroadcastTimer(roomId);
  stopAutoWorker(roomId);
}
