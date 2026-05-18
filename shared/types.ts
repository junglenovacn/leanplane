export type StationType = "marking" | "cutting" | "folding" | "labeling" | "testing" | "inspection";
export type ProductionMode = "push" | "pull" | "improvement";
export type RoomStatus = "waiting" | "playing" | "paused" | "finished";
export type RoundStatus = "pending" | "playing" | "paused" | "completed";
export type ProductType = "basic" | "advanced";
export type Difficulty = "easy" | "normal" | "hard";
export type ItemQuality = "ok" | "defective" | "unknown";

export interface StationConfig {
  type: StationType;
  standardTime: number;
  defectRate: number;
  label: string;
  icon: string;
  description?: string;
}

export const STATION_CONFIGS: StationConfig[] = [
  { type: "marking", standardTime: 3000, defectRate: 0.05, label: "划线", icon: "pencil-line" },
  { type: "cutting", standardTime: 2000, defectRate: 0.03, label: "裁剪", icon: "scissors" },
  { type: "folding", standardTime: 4000, defectRate: 0.10, label: "折叠", icon: "fold-vertical" },
  { type: "labeling", standardTime: 3000, defectRate: 0.05, label: "贴标", icon: "tag" },
  { type: "testing", standardTime: 5000, defectRate: 0.08, label: "试飞", icon: "plane" },
  { type: "inspection", standardTime: 2000, defectRate: 0, label: "质检", icon: "check-circle" },
];

export const PUSH_BATCH_SIZE = 5;
export const PULL_KANBAN_LIMIT = 1;
export const TRANSFER_DELAY_PUSH = 1000;
export const TRANSFER_DELAY_PULL = 500;

export interface Room {
  id: string;
  code: string;
  totalRounds: number;
  roundDuration: number;
  productType: ProductType;
  difficulty: Difficulty;
  status: RoomStatus;
  currentRound: number;
  createdAt: number;
}

export interface Player {
  id: string;
  roomId: string;
  nickname: string;
  stationId: string | null;
  isReady: boolean;
  joinedAt: number;
}

export interface StationState {
  id: string;
  roomId: string;
  type: StationType;
  orderIndex: number;
  playerId: string | null;
  pendingItems: ProductionItem[];
  completedItems: number;
  defectiveItems: number;
  isBottleneck: boolean;
}

export interface ProductionItem {
  id: string;
  currentStation: string;
  quality: ItemQuality;
  history: { station: string; timestamp: number; quality: ItemQuality }[];
  createdAt: number;
}

export interface Round {
  id: number;
  roomId: string;
  roundNumber: number;
  productionMode: ProductionMode;
  status: RoundStatus;
  duration: number;
  startedAt: number | null;
  endedAt: number | null;
}

export interface RoundResult {
  roundNumber: number;
  productionMode: ProductionMode;
  totalOutput: number;
  totalDefective: number;
  leadTime: number;
  avgWip: number;
  maxWip: number;
  stationMetrics: StationMetric[];
}

export interface StationMetric {
  stationId: string;
  stationType: StationType;
  throughput: number;
  defectCount: number;
  avgProcessTime: number;
  maxQueueLength: number;
}

export interface RoomStatusResponse {
  roomId: string;
  code: string;
  status: RoomStatus;
  currentRound: number;
  totalRounds: number;
  productionMode: ProductionMode;
  roundTimeRemaining: number;
  stations: StationStatusResponse[];
  players: PlayerInfo[];
}

export interface StationStatusResponse {
  stationId: string;
  stationType: StationType;
  orderIndex: number;
  playerId: string | null;
  playerName: string | null;
  pendingItems: number;
  processedItems: number;
  completedItems: number;
  defectiveItems: number;
  isBottleneck: boolean;
}

export interface PlayerInfo {
  playerId: string;
  nickname: string;
  stationId: string | null;
  stationType: StationType | null;
  isReady: boolean;
}

export type WSMessage =
  | { type: "join_room"; roomId: string; playerId: string; nickname: string }
  | { type: "select_station"; roomId: string; playerId: string; stationId: string }
  | { type: "player_ready"; roomId: string; playerId: string }
  | { type: "start_round"; roomId: string }
  | { type: "pause_round"; roomId: string }
  | { type: "resume_round"; roomId: string }
  | { type: "end_round"; roomId: string }
  | { type: "process_complete"; roomId: string; stationId: string; itemId: string; quality: ItemQuality }
  | { type: "pass_items"; roomId: string; fromStation: string; count: number }
  | { type: "request_item"; roomId: string; stationId: string }
  | { type: "emergency_command"; roomId: string; command: string }
  | { type: "state_update"; roomId: string; state: RoomStatusResponse }
  | { type: "round_complete"; roomId: string; result: RoundResult }
  | { type: "game_complete"; roomId: string; results: RoundResult[] }
  | { type: "item_arrived"; roomId: string; stationId: string; items: number }
  | { type: "error"; message: string };

export interface CreateRoomRequest {
  rounds: number;
  roundDuration: number;
  productType: ProductType;
  difficulty: Difficulty;
}

export interface CreateRoomResponse {
  roomId: string;
  code: string;
}
