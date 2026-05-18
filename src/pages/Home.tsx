import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap, Users, ArrowRight, Plane, RefreshCw, Clock, Gamepad2, Search } from 'lucide-react';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.15 },
  },
};

const item = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

interface AvailableRoom {
  roomId: string;
  code: string;
  status: string;
  currentRound: number;
  totalRounds: number;
  playerCount: number;
  createdAt: number;
}

const statusLabel: Record<string, string> = {
  waiting: '等待中',
  playing: '进行中',
  paused: '已暂停',
};

const statusColor: Record<string, string> = {
  waiting: 'bg-green-100 text-green-700',
  playing: 'bg-blue-100 text-blue-700',
  paused: 'bg-yellow-100 text-yellow-700',
};

export default function Home() {
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState('');
  const [rooms, setRooms] = useState<AvailableRoom[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCodeInput, setShowCodeInput] = useState(false);

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rooms/available');
      const json = await res.json();
      if (json.success) {
        setRooms(json.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
    const interval = setInterval(fetchRooms, 5000);
    return () => clearInterval(interval);
  }, [fetchRooms]);

  const handleStudentJoin = async () => {
    if (!roomCode.trim()) return;
    try {
      const res = await fetch(`/api/rooms/lookup/${roomCode.trim().toUpperCase()}`);
      const json = await res.json();
      if (json.success && json.data) {
        navigate(`/student/join/${json.data.roomId}`);
      } else {
        alert('房间不存在，请检查房间号');
      }
    } catch {
      alert('连接失败，请重试');
    }
  };

  return (
    <div className="min-h-screen bg-industrial-bg flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="max-w-3xl w-full flex flex-col items-center"
        >
          <motion.div variants={item} className="mb-6">
            <div className="relative">
              <Plane
                size={64}
                className="text-primary animate-float"
                style={{ transform: 'rotate(-30deg)' }}
              />
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-2 bg-primary/10 rounded-full blur-sm" />
            </div>
          </motion.div>

          <motion.h1
            variants={item}
            className="text-4xl md:text-5xl font-bold text-primary text-center mb-4"
          >
            纸飞机精益生产模拟器
          </motion.h1>

          <motion.p
            variants={item}
            className="text-lg text-industrial-muted text-center mb-12 max-w-md"
          >
            体验推式与拉式生产的差异，发现精益的力量
          </motion.p>

          <motion.div
            variants={container}
            className="grid md:grid-cols-2 gap-6 w-full"
          >
            <motion.div variants={item}>
              <button
                onClick={() => navigate('/instructor/create')}
                className="w-full card-industrial p-8 flex flex-col items-center gap-4
                           hover:shadow-lg hover:border-primary/30 transition-all duration-200 group"
              >
                <div className="p-4 rounded-xl bg-primary-50 group-hover:bg-primary-100 transition-colors">
                  <GraduationCap size={40} className="text-primary" />
                </div>
                <h2 className="text-xl font-semibold text-primary">讲师入口</h2>
                <p className="text-sm text-industrial-muted text-center">
                  创建房间，管理模拟流程
                </p>
                <div className="flex items-center gap-1 text-accent font-medium text-sm">
                  <span>创建房间</span>
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            </motion.div>

            <motion.div variants={item}>
              <div className="w-full card-industrial p-6 flex flex-col items-center gap-4">
                <div className="p-4 rounded-xl bg-accent-50">
                  <Users size={40} className="text-accent" />
                </div>
                <h2 className="text-xl font-semibold text-accent">学员入口</h2>

                {rooms.length > 0 ? (
                  <div className="w-full space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-industrial-muted">可用房间</p>
                      <button
                        onClick={fetchRooms}
                        disabled={loading}
                        className="text-xs text-industrial-muted hover:text-primary transition-colors flex items-center gap-1"
                      >
                        <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                        刷新
                      </button>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {rooms.map((room) => (
                        <button
                          key={room.roomId}
                          onClick={() => navigate(`/student/join/${room.roomId}`)}
                          className="w-full flex items-center gap-3 p-3 rounded-lg border border-industrial-border
                                     hover:border-accent/40 hover:bg-accent-50/30 transition-all text-left group"
                        >
                          <div className="p-2 rounded-lg bg-accent-50">
                            <Gamepad2 size={18} className="text-accent" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-sm tracking-wider text-industrial-text">
                                {room.code}
                              </span>
                              <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${statusColor[room.status]}`}>
                                {statusLabel[room.status]}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 mt-0.5 text-xs text-industrial-muted">
                              <span className="flex items-center gap-1">
                                <Users size={10} />
                                {room.playerCount}人
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock size={10} />
                                第{room.currentRound}/{room.totalRounds}轮
                              </span>
                            </div>
                          </div>
                          <ArrowRight size={16} className="text-industrial-muted group-hover:text-accent transition-colors" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-industrial-muted text-center py-2">
                    暂无可用房间，请等待讲师创建
                  </p>
                )}

                <div className="w-full border-t border-industrial-border pt-3">
                  {showCodeInput ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={roomCode}
                        onChange={(e) => setRoomCode(e.target.value)}
                        placeholder="输入房间号"
                        className="input-industrial flex-1 text-center tracking-widest font-semibold uppercase text-sm"
                        maxLength={6}
                        onKeyDown={(e) => e.key === 'Enter' && handleStudentJoin()}
                        autoFocus
                      />
                      <button
                        onClick={handleStudentJoin}
                        disabled={!roomCode.trim()}
                        className="btn-accent px-3"
                      >
                        <ArrowRight size={18} />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowCodeInput(true)}
                      className="w-full text-sm text-industrial-muted hover:text-accent transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Search size={14} />
                      通过房间号加入
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      <footer className="py-4 text-center text-sm text-industrial-muted">
        纸飞机精益生产模拟器 · 精益学习工具
      </footer>
    </div>
  );
}
