import React from 'react';
import { ComputedSpotMetrics, StudySpot } from '../types';
import { formatTimeAgo, getStatusColors } from '../utils/scoring';
import {
  CheckCircle2,
  Clock,
  Footprints,
  Plug,
  Snowflake,
  ThumbsUp,
  Users,
  Utensils,
  Volume2,
  Wifi,
  X,
  Zap,
} from 'lucide-react';

interface SpotDetailPanelProps {
  spot: StudySpot;
  metrics: ComputedSpotMetrics;
  onClose: () => void;
  onOpenCheckIn: () => void;
  onMarkHelpful: (spotId: string, checkInId: string) => void;
  helpfulClickedIds: Set<string>;
  theme: 'night' | 'day';
}

export const SpotDetailPanel: React.FC<SpotDetailPanelProps> = ({
  spot,
  metrics,
  onClose,
  onOpenCheckIn,
  onMarkHelpful,
  helpfulClickedIds,
  theme,
}) => {
  const isNight = theme === 'night';
  const colors = getStatusColors(metrics.status);
  const currentHour = new Date().getHours();
  const currentProfileIdx = Math.min(17, Math.max(0, currentHour - 6));

  const formatHour = (idx: number) => {
    const h = idx + 6;
    if (h === 12) return '12p';
    return h > 12 ? `${h - 12}p` : `${h}a`;
  };

  return (
    <aside
      className={`pointer-events-auto w-80 sm:w-[23.5rem] max-w-[calc(100vw-2rem)] max-h-full flex flex-col rounded-2xl border backdrop-blur-xl shadow-2xl overflow-hidden ${
        isNight
          ? 'bg-slate-950/84 border-white/15 text-slate-100'
          : 'bg-white/90 border-slate-200 text-slate-900'
      }`}
    >
      {/* Header */}
      <div
        className={`p-4 border-b ${isNight ? 'border-white/10' : 'border-slate-200/80'}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${colors.bg} ${colors.border} ${colors.text}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${colors.dot}`} />
                {colors.label}
              </span>
              <span
                className={`text-[11px] font-medium ${
                  isNight ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {spot.floor}
              </span>
            </div>

            <h2 className="text-lg font-bold tracking-tight font-display mt-1.5 leading-snug">
              {spot.name}
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="Close details"
            className={`p-1.5 rounded-xl transition-colors ${
              isNight ? 'hover:bg-white/10 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className={`text-xs mt-1.5 leading-relaxed ${isNight ? 'text-slate-400' : 'text-slate-600'}`}>
          {spot.description}
        </p>

        {/* Quick Metadata Pills */}
        <div className="flex flex-wrap items-center gap-1.5 mt-3">
          <span
            className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-lg ${
              isNight ? 'bg-white/[0.06] text-slate-300' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Footprints className="w-3 h-3 text-sky-400" />
            {spot.walkMinutes} min walk
          </span>
          <span
            className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-lg ${
              isNight ? 'bg-white/[0.06] text-slate-300' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Clock className="w-3 h-3 text-indigo-400" />
            {spot.is24x7 ? '24/7 Access' : spot.openHours}
          </span>
          {spot.hasAC && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-lg ${
                isNight ? 'bg-white/[0.06] text-slate-300' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Snowflake className="w-3 h-3 text-cyan-400" />
              AC
            </span>
          )}
          {spot.foodAllowed && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-lg ${
                isNight ? 'bg-white/[0.06] text-slate-300' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Utensils className="w-3 h-3 text-amber-400" />
              Food OK
            </span>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
        {/* Live Metrics Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <div
            className={`p-3 rounded-xl border ${
              isNight ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200/80'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] opacity-75">
              <span>Occupancy</span>
              <Users className="w-3.5 h-3.5 text-sky-400" />
            </div>
            <div className="text-lg font-bold font-display mt-1">{metrics.occupancyPercent}%</div>
            <div className="text-[11px] opacity-75">{metrics.crowdLabel}</div>
          </div>

          <div
            className={`p-3 rounded-xl border ${
              isNight ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200/80'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] opacity-75">
              <span>Noise Level</span>
              <Volume2 className="w-3.5 h-3.5 text-violet-400" />
            </div>
            <div className="text-lg font-bold font-display mt-1">{metrics.noiseDb} dB</div>
            <div className="text-[11px] opacity-75">{metrics.noiseLabel}</div>
          </div>

          <div
            className={`p-3 rounded-xl border ${
              isNight ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200/80'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] opacity-75">
              <span>Live Wi-Fi</span>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-lg font-bold font-display mt-1">{metrics.wifiMbps} Mbps</div>
            <div className="text-[11px] opacity-75">Speed verified</div>
          </div>

          <div
            className={`p-3 rounded-xl border ${
              isNight ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200/80'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] opacity-75">
              <span>Power Outlets</span>
              <Plug className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-lg font-bold font-display mt-1 capitalize">
              {metrics.outlets === 'plenty'
                ? 'Plenty'
                : metrics.outlets === 'limited'
                  ? 'Few Left'
                  : 'Full'}
            </div>
            <div className="text-[11px] opacity-75">{spot.seatsTotal} total seats</div>
          </div>
        </div>

        {/* Time-Decay Freshness Bar */}
        <div
          className={`p-3 rounded-xl border ${
            isNight ? 'bg-white/[0.025] border-white/10' : 'bg-slate-50 border-slate-200/80'
          }`}
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              Time-Decay Freshness
            </span>
            <span className="font-semibold text-emerald-400">
              {metrics.confidencePercent}% • {formatTimeAgo(metrics.lastUpdatedMinutes)}
            </span>
          </div>
          <div
            className={`h-1.5 w-full rounded-full mt-2 overflow-hidden ${
              isNight ? 'bg-white/10' : 'bg-slate-200'
            }`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${metrics.confidencePercent}%` }}
            />
          </div>
        </div>

        {/* Best Time to Visit Chart */}
        <div
          className={`p-3 rounded-xl border ${
            isNight ? 'bg-white/[0.025] border-white/10' : 'bg-slate-50 border-slate-200/80'
          }`}
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold">Typical Crowd by Hour</span>
            <span className="text-[10px] opacity-65">6 AM – 11 PM</span>
          </div>
          <div className="flex items-end gap-1 h-16">
            {spot.hourlyProfile.map((val, idx) => {
              const isNow = idx === currentProfileIdx;
              const barColor = isNow
                ? 'bg-cyan-400'
                : val < 45
                  ? 'bg-emerald-500/65'
                  : val < 72
                    ? 'bg-amber-500/65'
                    : 'bg-rose-500/65';
              return (
                <div
                  key={idx}
                  title={`${formatHour(idx)}: ~${val}% busy`}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                >
                  <div
                    className={`w-full rounded-t-sm transition-all duration-300 ${barColor} ${
                      isNow ? 'ring-2 ring-cyan-300/60' : 'group-hover:opacity-100 opacity-85'
                    }`}
                    style={{ height: `${Math.max(12, val)}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[9px] opacity-55 mt-1.5">
            <span>6a</span>
            <span>10a</span>
            <span>2p</span>
            <span>6p</span>
            <span>11p</span>
          </div>
        </div>

        {/* Recent Student Check-Ins */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider opacity-70">
              Recent Student Updates ({spot.checkIns.length})
            </h3>
          </div>
          <div className="space-y-2">
            {spot.checkIns.slice(0, 4).map((ci) => {
              const helpfulUsed = helpfulClickedIds.has(ci.id);
              return (
                <div
                  key={ci.id}
                  className={`p-2.5 rounded-xl border ${
                    isNight ? 'bg-white/[0.03] border-white/8' : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 text-[10px] font-bold flex items-center justify-center">
                        {ci.initials}
                      </div>
                      <span className="text-xs font-medium">{ci.author}</span>
                    </div>
                    <span className="text-[10px] opacity-60">
                      {formatTimeAgo(Math.max(1, Math.round((Date.now() - ci.createdAt) / 60000)))}
                    </span>
                  </div>
                  {ci.note && (
                    <p
                      className={`text-xs mt-1.5 leading-relaxed ${
                        isNight ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      “{ci.note}”
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-2 text-[10px] opacity-75">
                    <span>Wi-Fi {ci.wifiMbps} Mbps</span>
                    <button
                      onClick={() => onMarkHelpful(spot.id, ci.id)}
                      disabled={helpfulUsed}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md transition-colors ${
                        helpfulUsed
                          ? 'text-emerald-400 bg-emerald-500/15'
                          : isNight
                            ? 'hover:bg-white/10'
                            : 'hover:bg-slate-200'
                      }`}
                    >
                      <ThumbsUp className="w-2.5 h-2.5" />
                      {ci.helpfulCount}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Primary Action Footer */}
      <div
        className={`p-3.5 border-t ${isNight ? 'border-white/10 bg-slate-950/60' : 'border-slate-200 bg-white/70'}`}
      >
        <button
          onClick={onOpenCheckIn}
          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-semibold text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
        >
          <CheckCircle2 className="w-4 h-4" />
          Check In Here (+10 Scout Pts)
        </button>
      </div>
    </aside>
  );
};
