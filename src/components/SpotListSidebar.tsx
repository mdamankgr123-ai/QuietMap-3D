import React from 'react';
import { ComputedSpotMetrics, StudySpot } from '../types';
import { formatTimeAgo, getStatusColors } from '../utils/scoring';
import { ChevronLeft, ChevronRight, Plug, Sparkles, Wifi, Footprints } from 'lucide-react';

interface SpotListSidebarProps {
  spots: StudySpot[];
  metricsById: Record<string, ComputedSpotMetrics>;
  selectedSpotId: string | null;
  onSelectSpot: (id: string) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  theme: 'night' | 'day';
}

export const SpotListSidebar: React.FC<SpotListSidebarProps> = ({
  spots,
  metricsById,
  selectedSpotId,
  onSelectSpot,
  isOpen,
  onToggleOpen,
  theme,
}) => {
  const isNight = theme === 'night';

  const sortedSpots = [...spots].sort(
    (a, b) => metricsById[b.id].quietScore - metricsById[a.id].quietScore
  );

  if (!isOpen) {
    return (
      <button
        onClick={onToggleOpen}
        className={`pointer-events-auto flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border backdrop-blur-xl shadow-xl transition-all hover:scale-[1.02] ${
          isNight
            ? 'bg-slate-950/80 border-white/15 text-slate-100 hover:border-white/30'
            : 'bg-white/85 border-slate-200 text-slate-900 hover:border-slate-300'
        }`}
      >
        <Sparkles className="w-4 h-4 text-emerald-400" />
        <span className="text-xs font-semibold">Ranked Spots ({spots.length})</span>
        <ChevronRight className="w-4 h-4 opacity-60" />
      </button>
    );
  }

  return (
    <aside
      className={`pointer-events-auto w-72 sm:w-80 max-h-full flex flex-col rounded-2xl border backdrop-blur-xl shadow-2xl overflow-hidden transition-colors ${
        isNight
          ? 'bg-slate-950/78 border-white/12 text-slate-100'
          : 'bg-white/85 border-slate-200/90 text-slate-900'
      }`}
    >
      <div
        className={`flex items-center justify-between px-4 py-3 border-b ${
          isNight ? 'border-white/10' : 'border-slate-200/80'
        }`}
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-semibold tracking-tight font-display">
            Best Spots Right Now
          </h2>
          <span
            className={`text-[11px] px-1.5 py-0.5 rounded-md font-medium ${
              isNight ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {sortedSpots.length}
          </span>
        </div>
        <button
          onClick={onToggleOpen}
          title="Collapse list"
          className={`p-1 rounded-lg transition-colors ${
            isNight ? 'hover:bg-white/10 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-2.5 space-y-2">
        {sortedSpots.length === 0 ? (
          <div className="py-10 px-4 text-center">
            <p className={`text-sm font-medium ${isNight ? 'text-slate-300' : 'text-slate-700'}`}>
              No spots match those filters
            </p>
            <p className={`text-xs mt-1 ${isNight ? 'text-slate-500' : 'text-slate-500'}`}>
              Try clearing a filter pill above to see more campus spaces.
            </p>
          </div>
        ) : (
          sortedSpots.map((spot, index) => {
            const m = metricsById[spot.id];
            const colors = getStatusColors(m.status);
            const isSelected = selectedSpotId === spot.id;

            return (
              <button
                key={spot.id}
                onClick={() => onSelectSpot(spot.id)}
                className={`w-full text-left p-3 rounded-xl border transition-all duration-150 ${
                  isSelected
                    ? isNight
                      ? 'bg-emerald-500/12 border-emerald-400/50 shadow-lg shadow-emerald-950/40'
                      : 'bg-emerald-50 border-emerald-500/60 shadow-md'
                    : isNight
                      ? 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.07] hover:border-white/15'
                      : 'bg-slate-50/70 border-slate-200/70 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {index === 0 && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                          Top Pick
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-medium ${
                          isNight ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {spot.category}
                      </span>
                    </div>
                    <h3 className="text-[13px] font-semibold truncate mt-0.5">{spot.name}</h3>
                  </div>

                  <div
                    className={`shrink-0 flex flex-col items-end px-2 py-1 rounded-lg border ${colors.bg} ${colors.border}`}
                  >
                    <span className={`text-xs font-bold leading-none ${colors.text}`}>
                      {m.quietScore}
                    </span>
                    <span className="text-[9px] opacity-75 mt-0.5">Score</span>
                  </div>
                </div>

                <div
                  className={`flex items-center justify-between gap-2 mt-2.5 text-[11px] ${
                    isNight ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1">
                      <Footprints className="w-3 h-3 opacity-70" />
                      {spot.walkMinutes}m
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Wifi className="w-3 h-3 opacity-70" />
                      {m.wifiMbps} Mbps
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 ${
                        m.outlets === 'plenty'
                          ? 'text-emerald-400'
                          : m.outlets === 'limited'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                      }`}
                    >
                      <Plug className="w-3 h-3" />
                      {m.outlets === 'plenty' ? 'Outlets' : m.outlets === 'limited' ? 'Few' : 'None'}
                    </span>
                  </div>

                  <span className="text-[10px] opacity-70">{formatTimeAgo(m.lastUpdatedMinutes)}</span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
