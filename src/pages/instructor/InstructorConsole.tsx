import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  QrCode, Play, Pause, Square, AlertTriangle, ChevronDown,
  Users, BarChart3, Package, Clock, AlertCircle, Wifi, WifiOff,
} from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';
import { useWebSocket } from '@/hooks/useWebSocket';
import ProductionLineViz from '@/components/ProductionLineViz';
import StatCard from '@/components/StatCard';
import QRCodeModal from '@/components/QRCodeModal';
import StationIcon, { getStationLabel } from '@/components/StationIcon';

export default function InstructorConsole() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const [showQR, setShowQR] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);

  const { send, connected } = useWebSocket(roomId ?? null);
  const roomStatus = useGameStore((s) => s.roomStatus);
  const storeRoomCode = useGameStore((s) => s.roomCode);
  const roundResults = useGameStore((s) => s.roundResults);

  const roomCode = storeRoomCode || roomStatus?.code;

  const status = roomStatus?.status ?? 'waiting';
  const productionMode = roomStatus?.productionMode ?? 'push';
  const currentRound = roomStatus?.currentRound ?? 0;
  const totalRounds = roomStatus?.totalRounds ?? 0;
  const timeRemaining = roomStatus?.roundTimeRemaining ?? 0;
  const timeRemainingSec = Math.ceil(timeRemaining / 1000);
  const players = roomStatus?.players ?? [];
  const stations = roomStatus?.stations ?? [];

  const totalOutput = stations.reduce((sum, s) => sum + s.completedItems, 0);
  const totalDefective = stations.reduce((sum, s) => sum + s.defectiveItems, 0);
  const totalWip = stations.reduce((sum, s) => sum + s.pendingItems, 0);
  const leadTime = roundResults.length > 0 ? roundResults[roundResults.length - 1].leadTime : 0;

  const statusLabel: Record<string, string> = {
    waiting: '等待中',
    playing: '进行中',
    paused: '已暂停',
    finished: '已结束',
  };

  const statusColor: Record<string, string> = {
    waiting: 'badge-primary',
    playing: 'badge-success',
    paused: 'badge-accent',
    finished: 'badge-warning',
  };

  const modeLabel: Record<string, string> = {
    push: '推式生产',
    pull: '拉式生产',
    improvement: '持续改善',
  };

  const handleStartRound = () => {
    if (roomId) send({ type: 'start_round', roomId });
  };

  const handlePauseRound = () => {
    if (roomId) send({ type: 'pause_round', roomId });
  };

  const handleResumeRound = () => {
    if (roomId) send({ type: 'resume_round', roomId });
  };

  const handleEndRound = () => {
    if (roomId) send({ type: 'end_round', roomId });
  };

  const handleEmergency = (command: string) => {
    if (roomId) {
      send({ type: 'emergency_command', roomId, command });
      setShowEmergency(false);
    }
  };

  return (
    <div className="min-h-screen bg-industrial-bg">
      <div className="bg-primary text-white px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold">讲师控制台</h1>
            <div className="flex items-center gap-2">
              <span className="text-white/70 text-sm">房间号</span>
              <span className="font-mono font-bold text-lg tracking-wider">{roomCode}</span>
            </div>
            <span className={statusColor[status]}>{statusLabel[status]}</span>
            <span className="badge bg-white/20 text-white">{modeLabel[productionMode]}</span>
          </div>
          <div className="flex items-center gap-3">
            {connected ? (
              <Wifi size={18} className="text-green-400" />
            ) : (
              <WifiOff size={18} className="text-red-400" />
            )}
            <button
              onClick={() => setShowQR(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-sm"
            >
              <QrCode size={16} />
              <span>二维码</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div className="card-industrial p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="section-title">
              <Clock size={20} />
              <span>第 {currentRound} / {totalRounds} 回合</span>
              {status === 'playing' && (
                <span className="text-accent font-mono text-base ml-2">
                  {Math.floor(timeRemainingSec / 60)}:{String(timeRemainingSec % 60).padStart(2, '0')}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {status === 'waiting' && (
              <button onClick={handleStartRound} className="btn-accent flex items-center gap-2">
                <Play size={18} /> 开始回合
              </button>
            )}
            {status === 'playing' && (
              <>
                <button onClick={handlePauseRound} className="btn-primary flex items-center gap-2">
                  <Pause size={18} /> 暂停
                </button>
                <button onClick={handleEndRound} className="btn-outline flex items-center gap-2 border-warning text-warning hover:bg-warning hover:text-white">
                  <Square size={18} /> 结束回合
                </button>
              </>
            )}
            {status === 'paused' && (
              <>
                <button onClick={handleResumeRound} className="btn-accent flex items-center gap-2">
                  <Play size={18} /> 继续
                </button>
                <button onClick={handleEndRound} className="btn-outline flex items-center gap-2 border-warning text-warning hover:bg-warning hover:text-white">
                  <Square size={18} /> 结束回合
                </button>
              </>
            )}
            {status === 'finished' && (
              <button
                onClick={() => navigate(`/review/${roomId}`)}
                className="btn-accent flex items-center gap-2"
              >
                <BarChart3 size={18} /> 查看复盘
              </button>
            )}

            <div className="relative">
              <button
                onClick={() => setShowEmergency(!showEmergency)}
                className="btn-outline flex items-center gap-2 border-warning text-warning hover:bg-warning hover:text-white"
              >
                <AlertTriangle size={18} /> 紧急指令
                <ChevronDown size={14} />
              </button>
              {showEmergency && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute top-full left-0 mt-1 card-industrial p-2 z-10 min-w-[160px]"
                >
                  <button
                    onClick={() => handleEmergency('switch_model')}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 rounded transition-colors"
                  >
                    切换机型
                  </button>
                  <button
                    onClick={() => handleEmergency('emergency_stop')}
                    className="w-full text-left px-3 py-2 text-sm text-warning hover:bg-warning-50 rounded transition-colors"
                  >
                    紧急停线
                  </button>
                </motion.div>
              )}
            </div>

            <div className="flex-1" />

            <button
              onClick={() => navigate(`/instructor/dashboard/${roomId}`)}
              className="btn-primary flex items-center gap-2"
            >
              <BarChart3 size={18} /> 数据大屏
            </button>
          </div>
        </div>

        <div>
          <div className="section-title mb-3">
            <Users size={20} />
            <span>玩家列表 ({players.length})</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {players.map((player) => (
              <motion.div
                key={player.playerId}
                layout
                className="card-industrial p-3 flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center">
                  {player.stationType ? (
                    <StationIcon type={player.stationType} size={20} />
                  ) : (
                    <Users size={20} className="text-industrial-muted" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-industrial-text truncate">
                    {player.nickname}
                  </p>
                  <p className="text-xs text-industrial-muted">
                    {player.stationType ? getStationLabel(player.stationType) : '未选择工位'}
                  </p>
                </div>
                <span className={player.isReady ? 'badge-success' : 'badge-primary'}>
                  {player.isReady ? '就绪' : '等待'}
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        <div>
          <div className="section-title mb-3">
            <Package size={20} />
            <span>生产线</span>
          </div>
          <ProductionLineViz stations={stations} compact />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="总产出" value={totalOutput} icon={Package} />
          <StatCard label="总次品" value={totalDefective} icon={AlertCircle} color="text-warning" trend={totalDefective > 0 ? 'up' : 'neutral'} />
          <StatCard label="交付周期" value={leadTime} icon={Clock} suffix="秒" />
          <StatCard label="在制品" value={totalWip} icon={BarChart3} trend={totalWip > 10 ? 'up' : 'neutral'} />
        </div>
      </div>

      {showQR && roomId && (
        <QRCodeModal
          roomId={roomId}
          code={roomCode ?? ''}
          onClose={() => setShowQR(false)}
        />
      )}
    </div>
  );
}
