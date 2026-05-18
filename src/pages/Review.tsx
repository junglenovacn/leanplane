import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import ReactECharts from 'echarts-for-react';
import { ArrowLeft, Package, AlertCircle, Clock, BarChart3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { RoundResult } from '@shared/types';
import { STATION_CONFIGS } from '@shared/types';

export default function Review() {
  const { roomId } = useParams<{ roomId }>();
  const navigate = useNavigate();
  const [results, setResults] = useState<RoundResult[]>([]);
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!roomId) return;
    fetch(`/api/rooms/${roomId}/results`)
      .then((res) => res.json())
      .then((json) => {
        setResults(json.success ? json.data : json);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [roomId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-industrial-bg flex items-center justify-center">
        <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="min-h-screen bg-industrial-bg flex flex-col items-center justify-center gap-4">
        <p className="text-industrial-muted text-lg">暂无回合数据</p>
        <button onClick={() => navigate('/')} className="btn-outline">
          返回首页
        </button>
      </div>
    );
  }

  const current = results[activeTab];

  const modeLabel: Record<string, string> = {
    push: '推式生产',
    pull: '拉式生产',
    improvement: '持续改善',
  };

  const leadTimeChartOption = {
    tooltip: { trigger: 'axis' as const },
    grid: { left: 50, right: 20, top: 30, bottom: 40 },
    xAxis: {
      type: 'category' as const,
      data: results.map((r) => `第${r.roundNumber}轮`),
      axisLabel: { color: '#6B7280' },
    },
    yAxis: {
      type: 'value' as const,
      name: '秒',
      axisLabel: { color: '#6B7280' },
    },
    series: [{
      type: 'bar' as const,
      data: results.map((r) => r.leadTime),
      itemStyle: {
        color: (params: { dataIndex: number }) => {
          const colors = ['#1E3A5F', '#FF6B35', '#5975AB', '#FF945A', '#2E4F7B'];
          return colors[params.dataIndex % colors.length];
        },
        borderRadius: [4, 4, 0, 0],
      },
      barWidth: '40%',
    }],
  };

  const throughputChartOption = {
    tooltip: { trigger: 'axis' as const },
    grid: { left: 60, right: 20, top: 30, bottom: 60 },
    xAxis: {
      type: 'category' as const,
      data: current.stationMetrics.map((m) => {
        const config = STATION_CONFIGS.find((c) => c.type === m.stationType);
        return config?.label ?? m.stationType;
      }),
      axisLabel: { color: '#6B7280', rotate: 30 },
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { color: '#6B7280' },
    },
    series: [{
      type: 'bar' as const,
      data: current.stationMetrics.map((m, i) => ({
        value: m.throughput,
        itemStyle: {
          color: current.stationMetrics.reduce((min, s) => s.throughput < min.throughput ? s : min).stationId === m.stationId
            ? '#E53E3E'
            : '#1E3A5F',
          borderRadius: [4, 4, 0, 0],
        },
      })),
      barWidth: '50%',
    }],
  };

  const defectPieOption = {
    tooltip: { trigger: 'item' as const },
    series: [{
      type: 'pie' as const,
      radius: ['40%', '70%'],
      data: [
        { value: current.totalOutput - current.totalDefective, name: '合格', itemStyle: { color: '#1E3A5F' } },
        { value: current.totalDefective, name: '次品', itemStyle: { color: '#E53E3E' } },
      ],
      label: { color: '#2D2D2D' },
    }],
  };

  const wipChartOption = {
    tooltip: { trigger: 'axis' as const },
    grid: { left: 50, right: 20, top: 30, bottom: 40 },
    xAxis: {
      type: 'category' as const,
      data: ['开始', '25%', '50%', '75%', '结束'],
      axisLabel: { color: '#6B7280' },
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { color: '#6B7280' },
    },
    series: [{
      type: 'line' as const,
      data: [0, current.avgWip * 0.6, current.avgWip, current.maxWip * 0.8, current.avgWip * 0.4],
      smooth: true,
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
  };

  return (
    <div className="min-h-screen bg-industrial-bg py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-industrial-muted hover:text-primary transition-colors mb-6"
        >
          <ArrowLeft size={20} />
          <span>返回首页</span>
        </button>

        <h1 className="text-2xl font-bold text-primary mb-6">回合复盘</h1>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {results.map((r, i) => (
            <button
              key={r.roundNumber}
              onClick={() => setActiveTab(i)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                activeTab === i
                  ? 'bg-primary text-white'
                  : 'bg-white border border-industrial-border text-industrial-muted hover:bg-gray-50'
              }`}
            >
              第{r.roundNumber}轮 · {modeLabel[r.productionMode]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="card-industrial p-4">
            <div className="flex items-center gap-2 text-industrial-muted text-sm mb-1">
              <Package size={16} /> 总产出
            </div>
            <p className="text-2xl font-bold text-primary">{current.totalOutput}</p>
          </div>
          <div className="card-industrial p-4">
            <div className="flex items-center gap-2 text-industrial-muted text-sm mb-1">
              <AlertCircle size={16} /> 次品数
            </div>
            <p className="text-2xl font-bold text-warning">{current.totalDefective}</p>
          </div>
          <div className="card-industrial p-4">
            <div className="flex items-center gap-2 text-industrial-muted text-sm mb-1">
              <Clock size={16} /> 交付周期
            </div>
            <p className="text-2xl font-bold text-primary">{current.leadTime}<span className="text-sm text-industrial-muted ml-1">秒</span></p>
          </div>
          <div className="card-industrial p-4">
            <div className="flex items-center gap-2 text-industrial-muted text-sm mb-1">
              <BarChart3 size={16} /> 平均在制品
            </div>
            <p className="text-2xl font-bold text-accent">{current.avgWip}</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <div className="card-industrial p-6">
            <h3 className="text-base font-semibold text-primary mb-4">交付周期对比</h3>
            <ReactECharts option={leadTimeChartOption} style={{ height: '250px' }} />
          </div>
          <div className="card-industrial p-6">
            <h3 className="text-base font-semibold text-primary mb-4">在制品趋势</h3>
            <ReactECharts option={wipChartOption} style={{ height: '250px' }} />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <div className="card-industrial p-6">
            <h3 className="text-base font-semibold text-primary mb-4">工位产出 <span className="text-xs text-warning font-normal">（红色为瓶颈）</span></h3>
            <ReactECharts option={throughputChartOption} style={{ height: '250px' }} />
          </div>
          <div className="card-industrial p-6">
            <h3 className="text-base font-semibold text-primary mb-4">质量分布</h3>
            <ReactECharts option={defectPieOption} style={{ height: '250px' }} />
          </div>
        </div>

        {results.length > 1 && (
          <div className="card-industrial p-6">
            <h3 className="text-base font-semibold text-primary mb-4">各回合对比</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-industrial-border">
                    <th className="text-left py-2 px-3 text-industrial-muted">回合</th>
                    <th className="text-left py-2 px-3 text-industrial-muted">模式</th>
                    <th className="text-right py-2 px-3 text-industrial-muted">产出</th>
                    <th className="text-right py-2 px-3 text-industrial-muted">次品</th>
                    <th className="text-right py-2 px-3 text-industrial-muted">交付周期</th>
                    <th className="text-right py-2 px-3 text-industrial-muted">平均WIP</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.roundNumber} className="border-b border-industrial-border/50">
                      <td className="py-2 px-3 font-medium">第{r.roundNumber}轮</td>
                      <td className="py-2 px-3">{modeLabel[r.productionMode]}</td>
                      <td className="py-2 px-3 text-right font-mono">{r.totalOutput}</td>
                      <td className="py-2 px-3 text-right font-mono text-warning">{r.totalDefective}</td>
                      <td className="py-2 px-3 text-right font-mono">{r.leadTime}秒</td>
                      <td className="py-2 px-3 text-right font-mono text-accent">{r.avgWip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
