import { useParams } from 'react-router-dom';
import ReactECharts from 'echarts-for-react';
import { Package, AlertCircle, Clock, BarChart3 } from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';
import { useWebSocket } from '@/hooks/useWebSocket';
import ProductionLineViz from '@/components/ProductionLineViz';
import StatCard from '@/components/StatCard';

export default function Dashboard() {
  const { roomId } = useParams<{ roomId }>();
  const { connected } = useWebSocket(roomId ?? null);

  const roomStatus = useGameStore((s) => s.roomStatus);
  const wipHistory = useGameStore((s) => s.wipHistory);
  const roundResults = useGameStore((s) => s.roundResults);

  const stations = roomStatus?.stations ?? [];
  const totalOutput = stations.reduce((sum, s) => sum + s.completedItems, 0);
  const totalDefective = stations.reduce((sum, s) => sum + s.defectiveItems, 0);
  const totalWip = stations.reduce((sum, s) => sum + s.pendingItems, 0);
  const leadTime = roundResults.length > 0 ? roundResults[roundResults.length - 1].leadTime : 0;

  const wipChartOption = {
    backgroundColor: 'transparent',
    grid: { left: 50, right: 20, top: 30, bottom: 40 },
    xAxis: {
      type: 'category' as const,
      data: wipHistory.map((_, i) => i),
      axisLabel: { color: '#9CA3AF', fontSize: 11 },
      axisLine: { lineStyle: { color: '#374151' } },
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { color: '#9CA3AF', fontSize: 11 },
      splitLine: { lineStyle: { color: '#1F2937' } },
    },
    series: [{
      data: wipHistory.map((h) => h.wip),
      type: 'line' as const,
      smooth: true,
      symbol: 'none',
      lineStyle: { color: '#FF6B35', width: 3 },
      areaStyle: {
        color: {
          type: 'linear' as const,
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(255,107,53,0.3)' },
            { offset: 1, color: 'rgba(255,107,53,0.05)' },
          ],
        },
      },
    }],
    tooltip: { trigger: 'axis' as const },
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">数据大屏</h1>
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`} />
            <span className="text-sm text-gray-400">{connected ? '已连接' : '未连接'}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-800 rounded-lg p-5 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-blue-900/50 text-blue-400">
              <Package size={28} />
            </div>
            <div>
              <p className="text-sm text-gray-400">总产出</p>
              <p className="text-3xl font-bold">{totalOutput}</p>
            </div>
          </div>
          <div className="bg-gray-800 rounded-lg p-5 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-red-900/50 text-red-400">
              <AlertCircle size={28} />
            </div>
            <div>
              <p className="text-sm text-gray-400">总次品</p>
              <p className="text-3xl font-bold">{totalDefective}</p>
            </div>
          </div>
          <div className="bg-gray-800 rounded-lg p-5 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-purple-900/50 text-purple-400">
              <Clock size={28} />
            </div>
            <div>
              <p className="text-sm text-gray-400">交付周期</p>
              <p className="text-3xl font-bold">{leadTime}<span className="text-sm text-gray-400 ml-1">秒</span></p>
            </div>
          </div>
          <div className="bg-gray-800 rounded-lg p-5 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-amber-900/50 text-amber-400">
              <BarChart3 size={28} />
            </div>
            <div>
              <p className="text-sm text-gray-400">在制品</p>
              <p className="text-3xl font-bold">{totalWip}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">生产线状态</h2>
          <ProductionLineViz stations={stations} />
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">在制品趋势</h2>
          <ReactECharts
            option={wipChartOption}
            style={{ height: '300px' }}
            opts={{ renderer: 'canvas' }}
          />
        </div>
      </div>
    </div>
  );
}
