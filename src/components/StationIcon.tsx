import { PencilLine, Scissors, FoldVertical, Tag, Plane, CheckCircle } from 'lucide-react';
import type { StationType } from '@shared/types';
import { STATION_CONFIGS } from '@shared/types';

const iconMap: Record<StationType, React.ElementType> = {
  marking: PencilLine,
  cutting: Scissors,
  folding: FoldVertical,
  labeling: Tag,
  testing: Plane,
  inspection: CheckCircle,
};

const colorMap: Record<StationType, string> = {
  marking: 'text-blue-600',
  cutting: 'text-amber-600',
  folding: 'text-purple-600',
  labeling: 'text-teal-600',
  testing: 'text-accent',
  inspection: 'text-green-600',
};

const bgMap: Record<StationType, string> = {
  marking: 'bg-blue-50',
  cutting: 'bg-amber-50',
  folding: 'bg-purple-50',
  labeling: 'bg-teal-50',
  testing: 'bg-accent-50',
  inspection: 'bg-green-50',
};

interface StationIconProps {
  type: StationType;
  size?: number;
  className?: string;
  showBg?: boolean;
}

export default function StationIcon({ type, size = 24, className = '', showBg = false }: StationIconProps) {
  const Icon = iconMap[type];
  const config = STATION_CONFIGS.find((c) => c.type === type);
  const colorClass = colorMap[type];
  const bgClass = bgMap[type];

  if (showBg) {
    return (
      <div className={`inline-flex items-center justify-center rounded-lg ${bgClass} ${className}`}
           style={{ width: size + 16, height: size + 16 }}>
        <Icon size={size} className={colorClass} />
      </div>
    );
  }

  return <Icon size={size} className={`${colorClass} ${className}`} />;
}

export { iconMap, colorMap, bgMap };

export function getStationLabel(type: StationType): string {
  const config = STATION_CONFIGS.find((c) => c.type === type);
  return config?.label ?? type;
}
