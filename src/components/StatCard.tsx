import { useEffect, useRef } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
  suffix?: string;
}

function AnimatedNumber({ value }: { value: number }) {
  const spring = useSpring(0, { stiffness: 100, damping: 30 });
  const display = useTransform(spring, (v) => Math.round(v));
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useEffect(() => {
    const unsubscribe = display.on('change', (v) => {
      if (ref.current) {
        ref.current.textContent = v.toString();
      }
    });
    return unsubscribe;
  }, [display]);

  return <span ref={ref}>0</span>;
}

export default function StatCard({ label, value, icon: Icon, trend, color = 'text-primary', suffix = '' }: StatCardProps) {
  const trendColor = trend === 'up' ? 'text-warning' : trend === 'down' ? 'text-green-600' : 'text-industrial-muted';
  const trendSymbol = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="card-industrial p-4 flex items-center gap-4"
    >
      <div className={`p-3 rounded-lg bg-primary-50 ${color}`}>
        <Icon size={24} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-industrial-muted truncate">{label}</p>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold text-industrial-text animate-count-up">
            <AnimatedNumber value={value} />
          </span>
          {suffix && <span className="text-sm text-industrial-muted">{suffix}</span>}
          {trend && (
            <span className={`text-sm font-medium ${trendColor}`}>
              {trendSymbol}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
