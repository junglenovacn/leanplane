import { useState, useRef, useCallback, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, ArrowDown, Zap, CheckCircle, XCircle, Package } from 'lucide-react';
import { useGameStore, useCurrentStation } from '@/stores/gameStore';
import { useWebSocket } from '@/hooks/useWebSocket';
import StationIcon, { getStationLabel } from '@/components/StationIcon';
import type { StationType, ItemQuality } from '@shared/types';

export default function Station() {
  const { roomId } = useParams<{ roomId: string }>();
  const { send, connected } = useWebSocket(roomId ?? null);

  const roomStatus = useGameStore((s) => s.roomStatus);
  const playerId = useGameStore((s) => s.playerId);
  const stationId = useGameStore((s) => s.stationId);
  const currentStation = useCurrentStation();

  const productionMode = roomStatus?.productionMode ?? 'push';
  const pendingItems = currentStation?.pendingItems ?? 0;
  const processedItems = currentStation?.processedItems ?? 0;
  const completedItems = currentStation?.completedItems ?? 0;
  const stationType = currentStation?.stationType ?? 'marking';
  const orderIndex = currentStation?.orderIndex ?? 0;

  const [processing, setProcessing] = useState(false);
  const [quality, setQuality] = useState<ItemQuality | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const [swipeDir, setSwipeDir] = useState<'left' | 'right' | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdStartRef = useRef(0);

  const handleProcessComplete = useCallback((q: ItemQuality) => {
    if (!roomId || !stationId) return;
    setQuality(q);
    setProcessing(false);
    send({
      type: 'process_complete',
      roomId,
      stationId,
      itemId: `item-${Date.now()}`,
      quality: q,
    });
    setTimeout(() => setQuality(null), 1500);
  }, [roomId, stationId, send]);

  const handlePassItems = () => {
    if (!roomId || !stationId) return;
    send({
      type: 'pass_items',
      roomId,
      fromStation: stationId,
      count: productionMode === 'push' ? Math.min(processedItems, 5) : 1,
    });
  };

  const handleRequestItem = () => {
    if (!roomId || !stationId) return;
    send({ type: 'request_item', roomId, stationId });
  };

  const startHold = () => {
    setProcessing(true);
    setHoldProgress(0);
    holdStartRef.current = Date.now();
    holdTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - holdStartRef.current;
      const progress = Math.min(elapsed / 2000, 1);
      setHoldProgress(progress);
      if (progress >= 1) {
        if (holdTimerRef.current) clearInterval(holdTimerRef.current);
        handleProcessComplete('ok');
        setHoldProgress(0);
      }
    }, 50);
  };

  const endHold = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (processing && holdProgress < 1) {
      handleProcessComplete('defective');
      setHoldProgress(0);
    }
  };

  const startCharge = () => {
    setProcessing(true);
    setHoldProgress(0);
    holdStartRef.current = Date.now();
    holdTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - holdStartRef.current;
      const progress = Math.min(elapsed / 3000, 1);
      setHoldProgress(progress);
      if (progress >= 1) {
        if (holdTimerRef.current) clearInterval(holdTimerRef.current);
        handleProcessComplete(progress > 0.3 && progress < 0.9 ? 'ok' : 'defective');
        setHoldProgress(0);
      }
    }, 50);
  };

  const releaseCharge = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (processing) {
      const q: ItemQuality = holdProgress > 0.3 && holdProgress < 0.9 ? 'ok' : 'defective';
      handleProcessComplete(q);
      setHoldProgress(0);
    }
  };

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    };
  }, []);

  const renderOperation = () => {
    if (quality) {
      return (
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          className="flex flex-col items-center gap-2"
        >
          {quality === 'ok' ? (
            <>
              <CheckCircle size={64} className="text-green-500" />
              <span className="text-lg font-semibold text-green-600">合格</span>
            </>
          ) : (
            <>
              <XCircle size={64} className="text-warning" />
              <span className="text-lg font-semibold text-warning">次品</span>
            </>
          )}
        </motion.div>
      );
    }

    switch (stationType) {
      case 'marking':
        return <MarkingOperation onComplete={handleProcessComplete} processing={processing} setProcessing={setProcessing} />;
      case 'cutting':
        return <CuttingOperation onComplete={handleProcessComplete} processing={processing} setProcessing={setProcessing} />;
      case 'folding':
        return (
          <div className="flex flex-col items-center gap-6">
            <p className="text-industrial-muted">按住按钮完成折叠（2秒）</p>
            <div className="w-48 h-4 bg-gray-200 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-accent rounded-full"
                style={{ width: `${holdProgress * 100}%` }}
              />
            </div>
            <button
              onMouseDown={startHold}
              onMouseUp={endHold}
              onTouchStart={startHold}
              onTouchEnd={endHold}
              disabled={processing && holdProgress >= 1}
              className="btn-accent px-12 py-4 text-xl select-none"
            >
              折叠
            </button>
            <p className="text-xs text-industrial-muted">提前松开将产生次品</p>
          </div>
        );
      case 'labeling':
        return <LabelingOperation onComplete={handleProcessComplete} processing={processing} setProcessing={setProcessing} />;
      case 'testing':
        return (
          <div className="flex flex-col items-center gap-6">
            <p className="text-industrial-muted">按住蓄力，松开试飞</p>
            <div className="w-48 h-4 bg-gray-200 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-blue-500 rounded-full"
                style={{ width: `${holdProgress * 100}%` }}
              />
            </div>
            <button
              onMouseDown={startCharge}
              onMouseUp={releaseCharge}
              onTouchStart={startCharge}
              onTouchEnd={releaseCharge}
              disabled={processing && holdProgress >= 1}
              className="btn-primary px-12 py-4 text-xl select-none"
            >
              <Zap size={24} className="inline mr-2" />
              蓄力试飞
            </button>
            <p className="text-xs text-industrial-muted">蓄力30%-90%之间为合格</p>
          </div>
        );
      case 'inspection':
        return <InspectionOperation onComplete={handleProcessComplete} />;
      default:
        return null;
    }
  };

  const visiblePending = Math.min(pendingItems, 10);

  return (
    <div className="min-h-screen bg-industrial-bg flex flex-col">
      <div className="bg-primary text-white px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <StationIcon type={stationType} size={24} />
            <h1 className="text-lg font-semibold">{getStationLabel(stationType)}</h1>
            <span className="badge bg-white/20 text-white">
              {productionMode === 'push' ? '推式' : '拉式'}
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span>待处理: {pendingItems}</span>
            <span>已完成: {completedItems}</span>
            <div className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`} />
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        <div className="grid md:grid-cols-[200px_1fr] gap-6 h-full">
          <div className="card-industrial p-4">
            <h3 className="text-sm font-medium text-industrial-muted mb-3">待处理零件</h3>
            <div className="flex flex-col-reverse gap-1">
              {Array.from({ length: visiblePending }).map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="h-8 bg-primary-50 border border-primary-100 rounded flex items-center justify-center"
                >
                  <Package size={14} className="text-primary" />
                </motion.div>
              ))}
            </div>
            {pendingItems > 10 && (
              <p className="text-xs text-industrial-muted mt-2 text-center">
                +{pendingItems - 10} 更多
              </p>
            )}
          </div>

          <div className="card-industrial p-6 flex flex-col">
            <h3 className="section-title mb-6">操作区</h3>
            <div className="flex-1 flex items-center justify-center">
              <AnimatePresence mode="wait">
                {pendingItems > 0 || processing ? (
                  <motion.div
                    key="operation"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-full flex items-center justify-center"
                  >
                    {renderOperation()}
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center text-industrial-muted"
                  >
                    <Package size={48} className="mx-auto mb-3 opacity-30" />
                    <p>等待零件到达...</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border-t border-industrial-border px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-4">
          {productionMode === 'push' ? (
            <button
              onClick={handlePassItems}
              disabled={processedItems === 0}
              className="btn-accent flex items-center gap-2 px-8 py-3 text-lg"
            >
              <Send size={20} />
              传递 ({Math.min(processedItems, 5)})
            </button>
          ) : (
            <>
              {orderIndex > 0 && (
                <button
                  onClick={handleRequestItem}
                  className="btn-outline flex items-center gap-2 px-6 py-3"
                >
                  <ArrowDown size={20} />
                  请求零件
                </button>
              )}
              <button
                onClick={handlePassItems}
                disabled={processedItems === 0}
                className="btn-accent flex items-center gap-2 px-8 py-3 text-lg"
              >
                <Send size={20} />
                传递
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MarkingOperation({
  onComplete,
  processing,
  setProcessing,
}: {
  onComplete: (q: ItemQuality) => void;
  processing: boolean;
  setProcessing: (v: boolean) => void;
}) {
  const [drawing, setDrawing] = useState(false);
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]);
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (processing) return;
    setDrawing(true);
    setProcessing(true);
    setPoints([]);
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setPoints([{ x: clientX - rect.left, y: clientY - rect.top }]);
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawing) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setPoints((prev) => [...prev, { x: clientX - rect.left, y: clientY - rect.top }]);
  };

  const handleEnd = () => {
    if (!drawing) return;
    setDrawing(false);
    const q: ItemQuality = points.length > 20 ? 'ok' : 'defective';
    onComplete(q);
    setPoints([]);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-sm">
      <p className="text-industrial-muted">在纸上划出折线标记</p>
      <div
        ref={canvasRef}
        className="w-64 h-80 bg-white border-2 border-dashed border-industrial-border rounded-lg relative cursor-crosshair touch-none"
        onMouseDown={handleStart}
        onMouseMove={handleMove}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
        onTouchStart={handleStart}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
      >
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {points.length > 1 && (
            <polyline
              points={points.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#1E3A5F"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-industrial-muted/30 text-6xl pointer-events-none select-none">
          ✈
        </div>
      </div>
    </div>
  );
}

function CuttingOperation({
  onComplete,
  processing,
  setProcessing,
}: {
  onComplete: (q: ItemQuality) => void;
  processing: boolean;
  setProcessing: (v: boolean) => void;
}) {
  const [cutLines, setCutLines] = useState<number[]>([]);

  const handleCut = (index: number) => {
    if (processing) return;
    setProcessing(true);
    const newLines = [...cutLines, index];
    setCutLines(newLines);
    if (newLines.length >= 3) {
      const q: ItemQuality = newLines.length === 3 ? 'ok' : 'defective';
      setTimeout(() => {
        onComplete(q);
        setCutLines([]);
      }, 300);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-industrial-muted">沿虚线滑动裁剪</p>
      <div className="w-64 h-80 bg-white border-2 border-industrial-border rounded-lg relative overflow-hidden">
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            onClick={() => handleCut(i)}
            className={`absolute left-0 right-0 h-1 cursor-pointer transition-all ${
              cutLines.includes(i) ? 'bg-accent' : 'bg-dashed border-t-2 border-dashed border-gray-300'
            }`}
            style={{ top: `${(i + 1) * 25}%` }}
          >
            {!cutLines.includes(i) && (
              <div className="absolute inset-0 border-t-2 border-dashed border-gray-300" />
            )}
          </button>
        ))}
        <div className="absolute inset-0 flex items-center justify-center text-industrial-muted/30 text-6xl pointer-events-none select-none">
          ✈
        </div>
      </div>
      <p className="text-xs text-industrial-muted">点击虚线完成裁剪 ({cutLines.length}/3)</p>
    </div>
  );
}

function LabelingOperation({
  onComplete,
  processing,
  setProcessing,
}: {
  onComplete: (q: ItemQuality) => void;
  processing: boolean;
  setProcessing: (v: boolean) => void;
}) {
  const [placed, setPlaced] = useState(false);

  const handleDrop = () => {
    if (processing || placed) return;
    setProcessing(true);
    setPlaced(true);
    setTimeout(() => {
      onComplete('ok');
      setPlaced(false);
    }, 500);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-industrial-muted">将标签拖到目标位置</p>
      <div className="w-64 h-80 bg-white border-2 border-industrial-border rounded-lg relative">
        <div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 w-16 h-16 border-2 border-dashed border-accent rounded-lg flex items-center justify-center"
          onClick={handleDrop}
        >
          {placed ? (
            <CheckCircle size={24} className="text-accent" />
          ) : (
            <span className="text-xs text-accent">放置</span>
          )}
        </div>
        <motion.div
          drag
          dragConstraints={{ left: 0, right: 200, top: 0, bottom: 250 }}
          className="absolute top-4 left-4 w-14 h-10 bg-accent text-white rounded flex items-center justify-center text-xs font-bold cursor-grab active:cursor-grabbing shadow-md"
          whileDrag={{ scale: 1.1 }}
        >
          标签
        </motion.div>
        <div className="absolute inset-0 flex items-center justify-center text-industrial-muted/30 text-6xl pointer-events-none select-none">
          ✈
        </div>
      </div>
      <p className="text-xs text-industrial-muted">拖动标签到虚线框内，或点击虚线框放置</p>
    </div>
  );
}

function InspectionOperation({
  onComplete,
}: {
  onComplete: (q: ItemQuality) => void;
}) {
  const [currentQuality, setCurrentQuality] = useState<ItemQuality>('unknown');
  const [swiped, setSwiped] = useState(false);

  const handleSwipe = (direction: 'left' | 'right') => {
    if (swiped) return;
    setSwiped(true);
    const q: ItemQuality = direction === 'right' ? 'ok' : 'defective';
    setCurrentQuality(q);
    setTimeout(() => {
      onComplete(q);
      setSwiped(false);
      setCurrentQuality('unknown');
    }, 300);
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-industrial-muted">检查产品质量：右滑合格，左滑次品</p>
      <motion.div
        drag="x"
        dragConstraints={{ left: -100, right: 100 }}
        dragElastic={0.5}
        onDragEnd={(_, info) => {
          if (info.offset.x > 50) handleSwipe('right');
          else if (info.offset.x < -50) handleSwipe('left');
        }}
        className="w-48 h-64 bg-white border-2 border-industrial-border rounded-lg flex items-center justify-center cursor-grab active:cursor-grabbing shadow-lg select-none"
        whileDrag={{ scale: 1.05 }}
      >
        <div className="text-center">
          <div className="text-5xl mb-2">✈</div>
          <p className="text-sm text-industrial-muted">拖动判定</p>
        </div>
      </motion.div>
      <div className="flex gap-8">
        <button
          onClick={() => handleSwipe('left')}
          className="flex flex-col items-center gap-1 text-warning"
        >
          <XCircle size={32} />
          <span className="text-sm">次品</span>
        </button>
        <button
          onClick={() => handleSwipe('right')}
          className="flex flex-col items-center gap-1 text-green-600"
        >
          <CheckCircle size={32} />
          <span className="text-sm">合格</span>
        </button>
      </div>
    </div>
  );
}
