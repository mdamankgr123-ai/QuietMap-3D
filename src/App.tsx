import { useEffect, useMemo, useState } from 'react';
import { INITIAL_CAMPUS_SPOTS } from './data/campusSpots';
import { CheckIn, ComputedSpotMetrics, CrowdLevel, FilterState, NoiseLevel, OutletStatus, StudySpot } from './types';
import { computeSpotMetrics } from './utils/scoring';
import { CampusScene3D } from './components/CampusScene3D';
import { SpotListSidebar } from './components/SpotListSidebar';
import { SpotDetailPanel } from './components/SpotDetailPanel';
import { CheckInModal } from './components/CheckInModal';
import {
  Award,
  Clock,
  Compass,
  Moon,
  Plug,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';

const SIM_STUDENTS = [
  { author: 'Ananya D.', initials: 'AD', note: 'Just grabbed a corner desk—still plenty of room.' },
  { author: 'Siddharth R.', initials: 'SR', note: 'Wi-Fi feels super snappy right now.' },
  { author: 'Priya K.', initials: 'PK', note: 'Getting slightly busier after the 4 PM lecture.' },
  { author: 'Dev M.', initials: 'DM', note: 'Super quiet atmosphere, outlets near wall are free.' },
];

export function App() {
  const [spots, setSpots] = useState<StudySpot[]>(INITIAL_CAMPUS_SPOTS);
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>('central-library-f3');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [theme, setTheme] = useState<'night' | 'day'>('night');
  const [scoutPoints, setScoutPoints] = useState(120);
  const [helpfulClickedIds, setHelpfulClickedIds] = useState<Set<string>>(() => new Set());
  const [liveSimActive, setLiveSimActive] = useState(false);
  const [cameraResetSignal, setCameraResetSignal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [filters, setFilters] = useState<FilterState>({
    search: '',
    onlyQuiet: false,
    needOutlets: false,
    fastWifi: false,
    open24x7: false,
    category: 'All',
  });

  // Periodic tick so time-decay freshness updates smoothly
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Auto-hide toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Compute live metrics for every spot
  const metricsById = useMemo(() => {
    const record: Record<string, ComputedSpotMetrics> = {};
    for (const s of spots) {
      record[s.id] = computeSpotMetrics(s, nowTick);
    }
    return record;
  }, [spots, nowTick]);

  // Filtered spots
  const filteredSpots = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return spots.filter((spot) => {
      const m = metricsById[spot.id];
      if (q) {
        const hay = `${spot.name} ${spot.category} ${spot.floor} ${spot.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.category !== 'All' && spot.category !== filters.category) return false;
      if (filters.onlyQuiet && m.status !== 'quiet') return false;
      if (filters.needOutlets && m.outlets === 'none') return false;
      if (filters.fastWifi && m.wifiMbps < 60) return false;
      if (filters.open24x7 && !spot.is24x7) return false;
      return true;
    });
  }, [spots, metricsById, filters]);

  const matchingIds = useMemo(() => new Set(filteredSpots.map((s) => s.id)), [filteredSpots]);

  const selectedSpot = useMemo(
    () => spots.find((s) => s.id === selectedSpotId) || null,
    [spots, selectedSpotId]
  );

  const quietCount = useMemo(
    () => spots.filter((s) => metricsById[s.id].status === 'quiet').length,
    [spots, metricsById]
  );

  // Trigger simulated live student check-in (great for college demo!)
  const triggerSimulatedCheckIn = () => {
    const target = spots[Math.floor(Math.random() * spots.length)];
    const student = SIM_STUDENTS[Math.floor(Math.random() * SIM_STUDENTS.length)];
    const crowd = ([1, 2, 3] as CrowdLevel[])[Math.floor(Math.random() * 3)];
    const noise = (crowd === 3 ? (Math.random() > 0.35 ? 3 : 2) : crowd === 1 ? 1 : 2) as NoiseLevel;
    const outlets: OutletStatus = crowd === 3 ? 'limited' : 'plenty';
    const wifiMbps = Math.max(35, Math.min(165, metricsById[target.id].wifiMbps + Math.round((Math.random() - 0.5) * 20)));

    const newCheckIn: CheckIn = {
      id: `sim-${Date.now()}`,
      author: student.author,
      initials: student.initials,
      crowd,
      noise,
      outlets,
      wifiMbps,
      note: student.note,
      createdAt: Date.now(),
      helpfulCount: 1,
    };

    setSpots((prev) =>
      prev.map((s) => (s.id === target.id ? { ...s, checkIns: [newCheckIn, ...s.checkIns] } : s))
    );
    setNowTick(Date.now());
    setToast(`Live Check-In: ${student.author} updated ${target.shortName}`);
  };

  useEffect(() => {
    if (!liveSimActive) return;
    const id = setInterval(triggerSimulatedCheckIn, 6000);
    return () => clearInterval(id);
  });

  const handleToggleLiveSim = () => {
    if (!liveSimActive) {
      setLiveSimActive(true);
      triggerSimulatedCheckIn();
    } else {
      setLiveSimActive(false);
      setToast('Live campus stream paused');
    }
  };

  const handleFindBestSpot = () => {
    const pool = filteredSpots.length > 0 ? filteredSpots : spots;
    const best = [...pool].sort(
      (a, b) => metricsById[b.id].quietScore - metricsById[a.id].quietScore
    )[0];
    if (best) {
      setSelectedSpotId(best.id);
      setToast(`Best match: ${best.shortName} (QuietScore ${metricsById[best.id].quietScore})`);
    }
  };

  const handleSubmitCheckIn = (payload: {
    crowd: CrowdLevel;
    noise: NoiseLevel;
    outlets: OutletStatus;
    wifiMbps: number;
    note: string;
  }) => {
    if (!selectedSpot) return;
    const newCheckIn: CheckIn = {
      id: `user-${Date.now()}`,
      author: 'You (Scout)',
      initials: 'YO',
      crowd: payload.crowd,
      noise: payload.noise,
      outlets: payload.outlets,
      wifiMbps: payload.wifiMbps,
      note: payload.note || undefined,
      createdAt: Date.now(),
      helpfulCount: 1,
    };

    setSpots((prev) =>
      prev.map((s) =>
        s.id === selectedSpot.id ? { ...s, checkIns: [newCheckIn, ...s.checkIns] } : s
      )
    );
    setNowTick(Date.now());
    setScoutPoints((p) => p + 10);
    setCheckInOpen(false);
    setToast(`Updated ${selectedSpot.shortName}! +10 Scout Points`);
  };

  const handleMarkHelpful = (spotId: string, checkInId: string) => {
    if (helpfulClickedIds.has(checkInId)) return;
    setHelpfulClickedIds((prev) => new Set(prev).add(checkInId));
    setSpots((prev) =>
      prev.map((s) =>
        s.id === spotId
          ? {
              ...s,
              checkIns: s.checkIns.map((ci) =>
                ci.id === checkInId ? { ...ci, helpfulCount: ci.helpfulCount + 1 } : ci
              ),
            }
          : s
      )
    );
  };

  const handleResetView = () => {
    setSelectedSpotId(null);
    setCameraResetSignal((n) => n + 1);
  };

  const isNight = theme === 'night';

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden select-none transition-colors duration-300 ${
        isNight ? 'bg-[#070B14] text-slate-100' : 'bg-[#dbeafe] text-slate-900'
      }`}
    >
      {/* Full-Bleed Interactive 3D Campus Map */}
      <div className="fixed inset-0 z-0">
        <CampusScene3D
          spots={spots}
          metricsById={metricsById}
          matchingIds={matchingIds}
          selectedSpotId={selectedSpotId}
          onSelectSpot={setSelectedSpotId}
          theme={theme}
          cameraResetSignal={cameraResetSignal}
        />
      </div>

      {/* Non-Overlapping Responsive Flex HUD Overlay */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 gap-3">
        {/* Top Floating Navigation & Filter HUD */}
        <header className="shrink-0 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Brand + Campus Live Status */}
            <div
              className={`pointer-events-auto flex items-center gap-3 px-3.5 py-2 rounded-2xl border backdrop-blur-xl shadow-xl ${
                isNight
                  ? 'bg-slate-950/80 border-white/15'
                  : 'bg-white/88 border-slate-200/90'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-950 shadow-md shadow-emerald-500/25">
                <Compass className="w-4.5 h-4.5 stroke-[2.4]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-bold tracking-tight font-display">QuietMap 3D</h1>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {quietCount} Quiet Now
                  </span>
                </div>
                <p className={`text-[11px] ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                  Northgate Campus • Real-Time Study Map
                </p>
              </div>
            </div>

            {/* Search Bar */}
            <div
              className={`pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-2xl border backdrop-blur-xl shadow-xl w-full sm:w-72 ${
                isNight
                  ? 'bg-slate-950/80 border-white/15'
                  : 'bg-white/88 border-slate-200/90'
              }`}
            >
              <Search className={`w-4 h-4 shrink-0 ${isNight ? 'text-slate-400' : 'text-slate-500'}`} />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                placeholder="Search library, cafe, lab..."
                className={`bg-transparent text-xs w-full outline-none ${
                  isNight
                    ? 'text-slate-100 placeholder:text-slate-400'
                    : 'text-slate-900 placeholder:text-slate-500'
                }`}
              />
              {filters.search && (
                <button
                  onClick={() => setFilters((f) => ({ ...f, search: '' }))}
                  className="opacity-60 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Right Utility Controls */}
            <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
              <button
                onClick={handleFindBestSpot}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs font-semibold shadow-lg shadow-emerald-500/20 transition-all active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Find Best Spot
              </button>

              <button
                onClick={handleToggleLiveSim}
                title="Simulate live student check-ins across campus"
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border backdrop-blur-xl text-xs font-semibold transition-all ${
                  liveSimActive
                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-300 shadow-lg shadow-rose-950/30'
                    : isNight
                      ? 'bg-slate-950/80 border-white/15 text-slate-200 hover:border-white/30'
                      : 'bg-white/88 border-slate-200 text-slate-800 hover:border-slate-300'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${liveSimActive ? 'animate-pulse text-rose-400' : ''}`} />
                {liveSimActive ? 'Live Sim ON' : 'Live Demo'}
              </button>

              <button
                onClick={handleResetView}
                title="Reset 3D Camera"
                className={`p-2 rounded-xl border backdrop-blur-xl transition-colors ${
                  isNight
                    ? 'bg-slate-950/80 border-white/15 text-slate-300 hover:bg-slate-900'
                    : 'bg-white/88 border-slate-200 text-slate-700 hover:bg-white'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={() => setTheme((t) => (t === 'night' ? 'day' : 'night'))}
                title="Toggle Day / Night Campus"
                className={`p-2 rounded-xl border backdrop-blur-xl transition-colors ${
                  isNight
                    ? 'bg-slate-950/80 border-white/15 text-amber-300 hover:bg-slate-900'
                    : 'bg-white/88 border-slate-200 text-indigo-600 hover:bg-white'
                }`}
              >
                {isNight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <div
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border backdrop-blur-xl text-xs font-semibold ${
                  isNight
                    ? 'bg-slate-950/80 border-amber-400/30 text-amber-300'
                    : 'bg-white/88 border-amber-400/50 text-amber-700'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                {scoutPoints} pts
              </div>
            </div>
          </div>

          {/* Smart Filter Pills Row */}
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            {[
              {
                key: 'onlyQuiet',
                label: 'Quiet Only',
                icon: VolumeX,
                active: filters.onlyQuiet,
                onClick: () => setFilters((f) => ({ ...f, onlyQuiet: !f.onlyQuiet })),
              },
              {
                key: 'needOutlets',
                label: 'Power Outlets',
                icon: Plug,
                active: filters.needOutlets,
                onClick: () => setFilters((f) => ({ ...f, needOutlets: !f.needOutlets })),
              },
              {
                key: 'fastWifi',
                label: 'Fast Wi-Fi (60+ Mbps)',
                icon: Wifi,
                active: filters.fastWifi,
                onClick: () => setFilters((f) => ({ ...f, fastWifi: !f.fastWifi })),
              },
              {
                key: 'open24x7',
                label: 'Open 24/7',
                icon: Clock,
                active: filters.open24x7,
                onClick: () => setFilters((f) => ({ ...f, open24x7: !f.open24x7 })),
              },
            ].map((pill) => {
              const Icon = pill.icon;
              return (
                <button
                  key={pill.key}
                  onClick={pill.onClick}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border backdrop-blur-md transition-all ${
                    pill.active
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300 shadow-md shadow-emerald-950/30'
                      : isNight
                        ? 'bg-slate-950/70 border-white/12 text-slate-300 hover:border-white/25'
                        : 'bg-white/80 border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {pill.label}
                </button>
              );
            })}

            {(['All', 'Library', 'Lab', 'Cafe', 'Lounge', 'Outdoor'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilters((f) => ({ ...f, category: cat }))}
                className={`px-2.5 py-1.5 rounded-full text-xs font-medium border backdrop-blur-md transition-all ${
                  filters.category === cat
                    ? isNight
                      ? 'bg-white text-slate-950 border-white'
                      : 'bg-slate-900 text-white border-slate-900'
                    : isNight
                      ? 'bg-slate-950/60 border-white/10 text-slate-400 hover:text-slate-200'
                      : 'bg-white/75 border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </header>

        {/* Middle Row: Left Ranked List + Right Spot Inspector (never overlaps header or footer) */}
        <div className="flex-1 min-h-0 flex items-start justify-between gap-3">
          <div className="h-full flex items-start">
            <SpotListSidebar
              spots={filteredSpots}
              metricsById={metricsById}
              selectedSpotId={selectedSpotId}
              onSelectSpot={(id) => setSelectedSpotId(id)}
              isOpen={sidebarOpen}
              onToggleOpen={() => setSidebarOpen((o) => !o)}
              theme={theme}
            />
          </div>

          {selectedSpot && (
            <div className="h-full flex items-start ml-auto">
              <SpotDetailPanel
                spot={selectedSpot}
                metrics={metricsById[selectedSpot.id]}
                onClose={() => setSelectedSpotId(null)}
                onOpenCheckIn={() => setCheckInOpen(true)}
                onMarkHelpful={handleMarkHelpful}
                helpfulClickedIds={helpfulClickedIds}
                theme={theme}
              />
            </div>
          )}
        </div>

        {/* Bottom Legend & Controls Hint */}
        <footer className="shrink-0 flex flex-wrap items-center justify-between gap-2">
          <div
            className={`pointer-events-auto flex items-center gap-3 px-3.5 py-2 rounded-xl border backdrop-blur-xl text-[11px] font-medium shadow-lg ${
              isNight
                ? 'bg-slate-950/78 border-white/12 text-slate-300'
                : 'bg-white/85 border-slate-200 text-slate-700'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Quiet
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" /> Moderate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-400" /> Packed
            </span>
            <span className="hidden sm:inline opacity-40">|</span>
            <span className="hidden sm:inline opacity-70">
              Drag to orbit • Scroll to zoom • Click any 3D building
            </span>
          </div>
        </footer>
      </div>

      {/* Live Toast Feedback */}
      {toast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-50">
          <div className="px-4 py-2 rounded-full bg-slate-900/95 border border-emerald-400/40 text-emerald-300 text-xs font-semibold shadow-2xl backdrop-blur-md">
            {toast}
          </div>
        </div>
      )}

      {/* Check-In Modal */}
      {checkInOpen && selectedSpot && (
        <CheckInModal
          spot={selectedSpot}
          currentWifi={metricsById[selectedSpot.id].wifiMbps}
          onClose={() => setCheckInOpen(false)}
          onSubmit={handleSubmitCheckIn}
          theme={theme}
        />
      )}
    </div>
  );
}

export default App;
