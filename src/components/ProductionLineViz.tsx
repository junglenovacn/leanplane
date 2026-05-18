import { motion } from 'framer-motion';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import type { StationStatusResponse } from '@shared/types';
import StationIcon, { getStationLabel } from './StationIcon';

interface ProductionLineVizProps {
  stations: StationStatusResponse[];
  compact?: boolean;
}

export default function ProductionLineViz({ stations, compact = false }: ProductionLineVizProps) {
  const sorted = [...stations].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div className="w-full">
      <div className="hidden md:flex items-center justify-center gap-2 overflow-x-auto py-4">
        {sorted.map((station, idx) => (
          <div key={station.stationId} className="flex items-center gap-2">
            <StationNode station={station} compact={compact} />
            {idx < sorted.length - 1 && (
              <div className="flex flex-col items-center gap-1 min-w-[48px]">
                <ArrowRight size={20} className="text-industrial-muted" />
                <span className="text-xs text-industrial-muted font-medium">
                  {(station.pendingItems + station.processedItems) > 0 ? `${station.pendingItems + station.processedItems}` : ''}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex md:hidden flex-col items-center gap-2 py-4">
        {sorted.map((station, idx) => (
          <div key={station.stationId} className="flex flex-col items-center gap-2">
            <StationNode station={station} compact={compact} />
            {idx < sorted.length - 1 && (
              <div className="flex flex-col items-center gap-0.5">
                <div className="w-0.5 h-6 bg-industrial-border" />
                <span className="text-xs text-industrial-muted font-medium">
                  {(station.pendingItems + station.processedItems) > 0 ? `${station.pendingItems + station.processedItems}` : ''}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StationNode({ station, compact }: { station: StationStatusResponse; compact: boolean }) {
  const isBottleneck = station.isBottleneck;
  const size = compact ? 'w-24' : 'w-32';

  return (
    <motion.div
      layout
      className={`
        ${size} card-industrial p-3 flex flex-col items-center gap-1.5 relative
        ${isBottleneck ? 'border-warning animate-pulse-red' : ''}
      `}
    >
      {isBottleneck && (
        <div className="absolute -top-2 -right-2">
          <AlertTriangle size={16} className="text-warning" />
        </div>
      )}
      <StationIcon type={station.stationType} size={compact ? 20 : 28} showBg />
      <span className="text-xs font-semibold text-industrial-text truncate w-full text-center">
        {getStationLabel(station.stationType)}
      </span>
      {!compact && station.playerName && (
        <span className="text-xs text-industrial-muted truncate w-full text-center">
          {station.playerName}
        </span>
      )}
      <div className="flex gap-2 text-xs">
        <span className="text-amber-600 font-medium">
          待{station.pendingItems}
        </span>
        <span className="text-green-600 font-medium">
          完{station.completedItems}
        </span>
      </div>
      {station.defectiveItems > 0 && (
        <span className="text-xs text-warning font-medium">
          次{station.defectiveItems}
        </span>
      )}
    </motion.div>
  );
}
