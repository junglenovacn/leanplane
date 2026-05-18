import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Settings, Minus, Plus } from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';
import type { CreateRoomRequest, ProductType, Difficulty } from '@shared/types';

export default function CreateRoom() {
  const navigate = useNavigate();
  const setRoomInfo = useGameStore((s) => s.setRoomInfo);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<CreateRoomRequest>({
    rounds: 3,
    roundDuration: 120,
    productType: 'basic',
    difficulty: 'normal',
  });

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setRoomInfo(json.data.roomId, json.data.code);
        navigate(`/instructor/room/${json.data.roomId}`);
      } else {
        alert('创建房间失败: ' + (json.error || '未知错误'));
      }
    } catch {
      setLoading(false);
    }
  };

  const updateForm = <K extends keyof CreateRoomRequest>(key: K, value: CreateRoomRequest[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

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
          className="card-industrial p-6"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 rounded-lg bg-primary-50">
              <Settings size={24} className="text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-primary">创建房间</h1>
          </div>

          <div className="space-y-8">
            <div>
              <label className="block text-sm font-medium text-industrial-text mb-3">
                回合数: {form.rounds}
              </label>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => updateForm('rounds', Math.max(1, form.rounds - 1))}
                  className="p-2 rounded-lg border border-industrial-border hover:bg-gray-50 transition-colors"
                >
                  <Minus size={16} />
                </button>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={form.rounds}
                  onChange={(e) => updateForm('rounds', Number(e.target.value))}
                  className="flex-1 accent-primary"
                />
                <button
                  onClick={() => updateForm('rounds', Math.min(5, form.rounds + 1))}
                  className="p-2 rounded-lg border border-industrial-border hover:bg-gray-50 transition-colors"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-industrial-text mb-3">
                回合时长: {form.roundDuration}秒
              </label>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => updateForm('roundDuration', Math.max(60, form.roundDuration - 30))}
                  className="p-2 rounded-lg border border-industrial-border hover:bg-gray-50 transition-colors"
                >
                  <Minus size={16} />
                </button>
                <input
                  type="range"
                  min={60}
                  max={300}
                  step={30}
                  value={form.roundDuration}
                  onChange={(e) => updateForm('roundDuration', Number(e.target.value))}
                  className="flex-1 accent-primary"
                />
                <button
                  onClick={() => updateForm('roundDuration', Math.min(300, form.roundDuration + 30))}
                  className="p-2 rounded-lg border border-industrial-border hover:bg-gray-50 transition-colors"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-industrial-text mb-3">产品类型</label>
              <div className="grid grid-cols-2 gap-3">
                {(['basic', 'advanced'] as ProductType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => updateForm('productType', type)}
                    className={`p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                      form.productType === type
                        ? 'border-accent bg-accent-50 text-accent'
                        : 'border-industrial-border text-industrial-muted hover:border-gray-400'
                    }`}
                  >
                    {type === 'basic' ? '基础款' : '进阶款'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-industrial-text mb-3">难度</label>
              <div className="grid grid-cols-3 gap-3">
                {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => updateForm('difficulty', d)}
                    className={`p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                      form.difficulty === d
                        ? 'border-accent bg-accent-50 text-accent'
                        : 'border-industrial-border text-industrial-muted hover:border-gray-400'
                    }`}
                  >
                    {d === 'easy' ? '简单' : d === 'normal' ? '普通' : '困难'}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full btn-accent py-3 text-lg"
            >
              {loading ? '创建中...' : '创建房间'}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
