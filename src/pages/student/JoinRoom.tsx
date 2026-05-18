import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, User, CheckCircle } from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';
import { useWebSocket } from '@/hooks/useWebSocket';
import StationIcon, { getStationLabel } from '@/components/StationIcon';
import type { StationType } from '@shared/types';

export default function JoinRoom() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { send, connected } = useWebSocket(roomId ?? null);

  const [nickname, setNickname] = useState('');
  const [selectedStationType, setSelectedStationType] = useState<StationType | null>(null);
  const [joined, setJoined] = useState(false);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);

  const roomStatus = useGameStore((s) => s.roomStatus);
  const playerId = useGameStore((s) => s.playerId);
  const setPlayerInfo = useGameStore((s) => s.setPlayerInfo);

  const stations = roomStatus?.stations ?? [];
  const occupiedStations = new Set(
    roomStatus?.players.filter((p) => p.stationId).map((p) => p.stationId!) ?? []
  );

  const selectedStation = selectedStationType
    ? stations.find((s) => s.stationType === selectedStationType)?.stationId ?? null
    : null;

  useEffect(() => {
    if (roomStatus?.status === 'playing' && playerId) {
      navigate(`/student/station/${roomId}`);
    }
  }, [roomStatus?.status, playerId, navigate, roomId]);

  const handleJoin = async () => {
    if (!roomId || !nickname.trim() || !selectedStationType || !selectedStation) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/rooms/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId, nickname: nickname.trim() }),
      });
      const json = await res.json();

      if (!json.success || !json.data) {
        alert('加入房间失败: ' + (json.error || '未知错误'));
        setLoading(false);
        return;
      }

      const newPlayerId = json.data.playerId;
      setPlayerInfo(newPlayerId, nickname.trim(), selectedStation);

      send({
        type: 'join_room',
        roomId,
        playerId: newPlayerId,
        nickname: nickname.trim(),
      });

      setTimeout(() => {
        send({
          type: 'select_station',
          roomId,
          playerId: newPlayerId,
          stationId: selectedStation,
        });
      }, 300);

      setJoined(true);
    } catch {
      alert('连接失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleReady = () => {
    if (!roomId || !playerId) return;
    send({
      type: 'player_ready',
      roomId,
      playerId,
    });
    setReady(true);
  };

  const stationTypes: StationType[] = ['marking', 'cutting', 'folding', 'labeling', 'testing', 'inspection'];

  return (
    <div className="min-h-screen bg-industrial-bg py-8 px-4">
      <div className="max-w-lg mx-auto">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-industrial-muted hover:text-primary transition-colors mb-8"
        >
          <ArrowLeft size={20} />
          <span>返回首页</span>
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="card-industrial p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-accent-50">
                <User size={24} className="text-accent" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-primary">加入房间</h1>
                <p className="text-sm text-industrial-muted">
                  房间号: {roomStatus?.code || roomId}
                  {connected ? (
                    <span className="text-green-600 ml-2">● 已连接</span>
                  ) : (
                    <span className="text-warning ml-2">● 连接中</span>
                  )}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-industrial-text mb-1.5">
                  昵称
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="输入你的昵称"
                  className="input-industrial"
                  maxLength={12}
                  disabled={joined}
                />
              </div>
            </div>
          </div>

          <div className="card-industrial p-6">
            <h2 className="section-title mb-4">选择工位</h2>
            <div className="grid grid-cols-3 gap-3">
              {stationTypes.map((type) => {
                const station = stations.find((s) => s.stationType === type);
                const stationId = station?.stationId ?? type;
                const isOccupied = occupiedStations.has(stationId);
                const isSelected = selectedStationType === type;

                return (
                  <button
                    key={type}
                    onClick={() => !isOccupied && !joined && setSelectedStationType(type)}
                    disabled={isOccupied || joined}
                    className={
                      isSelected
                        ? 'station-card-selected'
                        : isOccupied
                        ? 'station-card-disabled'
                        : 'station-card'
                    }
                  >
                    <StationIcon type={type} size={28} showBg />
                    <span className="text-sm font-medium">{getStationLabel(type)}</span>
                    {isOccupied && (
                      <span className="text-xs text-industrial-muted">已占用</span>
                    )}
                    {isSelected && (
                      <CheckCircle size={16} className="text-accent" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            {!joined ? (
              <button
                onClick={handleJoin}
                disabled={!nickname.trim() || !selectedStationType || !selectedStation || !connected || loading}
                className="w-full btn-accent py-3 text-lg"
              >
                {loading ? '加入中...' : '加入房间'}
              </button>
            ) : !ready ? (
              <button
                onClick={handleReady}
                className="w-full btn-primary py-3 text-lg"
              >
                准备就绪
              </button>
            ) : (
              <div className="card-industrial p-4 flex items-center justify-center gap-2 text-green-600">
                <CheckCircle size={20} />
                <span className="font-medium">已准备，等待开始...</span>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
