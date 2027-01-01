import { useState } from 'react';
import {
  Car,
  CheckCircle2,
  Cloud,
  DoorOpen,
  Eye,
  Flag,
  Home,
  Map as MapIcon,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Sparkles,
  TrainFront,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { ENTERABLE_PORTALS, LANDMARK_DESTINATIONS, MISSIONS_LIST, TRANSIT_LINES } from '../game/cityLayout';
import type {
  GraphicsQuality,
  GraphicsSettings,
  HudSnapshot,
  InteriorId,
  TrafficMode,
  TrafficSettings,
  TransitLineId,
  VehicleType,
  WeatherType,
} from '../game/types';

export type SettingsTab = 'graphics' | 'traffic' | 'missions' | 'districts' | 'transit' | 'world';

interface SettingsModalProps {
  hud: HudSnapshot;
  initialTab?: SettingsTab;
  onClose: () => void;
  onSetGraphicsQuality: (q: GraphicsQuality) => void;
  onUpdateGraphics: (patch: Partial<GraphicsSettings>) => void;
  onSetTrafficMode: (mode: TrafficMode) => void;
  onUpdateTraffic: (patch: Partial<TrafficSettings>) => void;
  onSpawnVehicle: (type: VehicleType) => void;
  onStartMission: (id: string) => void;
  onCancelMission: () => void;
  onTeleport: (landmarkId: string) => void;
  onEnterInterior: (id: InteriorId) => void;
  onExitInterior: () => void;
  onBoardTransit: (lineId: TransitLineId, stationId?: string) => void;
  onEnterStation: (stationId: string) => void;
  onExitTransit: () => void;
  onSetWeather: (w: WeatherType) => void;
  onToggleTimelapse: () => void;
  onSetTimelapseSpeed: (spd: number) => void;
  onSetTimeHour: (h: number) => void;
  onToggleFireworks: () => void;
  onLaunchMidnightFireworks: () => void;
  onToggleBirdsEye: () => void;
  onOpenMap: () => void;
  onOpenGarage: () => void;
  onOpenPropertyPlot: () => void;
  onOpenRaceTrack: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onMaxWanted: () => void;
  onClearWanted: () => void;
  onResetWorld: () => void;
}

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof Sliders }> = [
  { id: 'graphics', label: 'Graphics', icon: Sliders },
  { id: 'traffic', label: 'Traffic', icon: Car },
  { id: 'missions', label: 'Missions', icon: Flag },
  { id: 'districts', label: 'Districts', icon: MapPin },
  { id: 'transit', label: 'Transit', icon: TrainFront },
  { id: 'world', label: 'World', icon: Cloud },
];

function ToggleRow({
  label,
  hint,
  enabled,
  onToggle,
}: {
  label: string;
  hint: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-white/8 last:border-b-0">
      <div>
        <div className="text-xs font-medium text-white">{label}</div>
        <div className="text-[11px] text-slate-400">{hint}</div>
      </div>
      <button
        type="button"
        onClick={onToggle}
        className={`w-14 py-1 text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
          enabled
            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
            : 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
        }`}
      >
        {enabled ? 'ON' : 'OFF'}
      </button>
    </div>
  );
}

export function SettingsModal({
  hud,
  initialTab = 'graphics',
  onClose,
  onSetGraphicsQuality,
  onUpdateGraphics,
  onSetTrafficMode,
  onUpdateTraffic,
  onSpawnVehicle,
  onStartMission,
  onCancelMission,
  onTeleport,
  onEnterInterior,
  onExitInterior,
  onBoardTransit,
  onEnterStation,
  onExitTransit,
  onSetWeather,
  onToggleTimelapse,
  onSetTimelapseSpeed,
  onSetTimeHour,
  onToggleFireworks,
  onLaunchMidnightFireworks,
  onToggleBirdsEye,
  onOpenMap,
  onOpenGarage,
  onOpenPropertyPlot,
  onOpenRaceTrack,
  onTogglePause,
  onToggleMute,
  onMaxWanted,
  onClearWanted,
  onResetWorld,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const g = hud.graphicsSettings;
  const tr = hud.trafficSettings;

  const hh = Math.floor(hud.timeHour) % 24;
  const mm = Math.floor((hud.timeHour - Math.floor(hud.timeHour)) * 60);
  const clockLabel = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  const landmarks = LANDMARK_DESTINATIONS.filter((d) => d.group === 'landmark' || !d.group);
  const tamans = LANDMARK_DESTINATIONS.filter((d) => d.group === 'taman');
  const highways = LANDMARK_DESTINATIONS.filter((d) => d.group === 'highway');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 9, 14, 0.72)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl max-h-[84vh] flex flex-col border border-amber-400/25 shadow-2xl overflow-hidden"
        style={{ backgroundColor: 'rgba(11, 15, 22, 0.98)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-display text-xl font-bold tracking-wide text-white">Game Settings</h2>
            <span className="text-[11px] font-medium text-red-400">KL Heat · CNY 2027</span>
            <span className="font-mono-num text-[11px] text-emerald-400 ml-2">{hud.fps} FPS</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close Settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Left Tab Rail + Content */}
        <div className="flex flex-col sm:flex-row flex-1 min-h-0">
          {/* Tabs */}
          <nav className="flex sm:flex-col sm:w-44 shrink-0 border-b sm:border-b-0 sm:border-r border-white/10 overflow-x-auto sm:overflow-visible bg-black/25">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 sm:py-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 text-left border-b-2 sm:border-b-0 sm:border-l-2 ${
                    active
                      ? 'bg-red-600/20 text-amber-300 border-amber-400 font-semibold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Content Panel */}
          <div className="flex-1 overflow-y-auto p-5 min-h-[340px]">
            {/* === GRAPHICS === */}
            {tab === 'graphics' && (
              <div className="flex flex-col gap-4">
                <div className="p-3 bg-black/40 border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Live Performance Profiler
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 border ${
                        hud.perfStats.isSoftwareGl
                          ? 'text-red-300 border-red-400/40 bg-red-500/15'
                          : 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10'
                      }`}
                    >
                      {hud.perfStats.isSoftwareGl ? 'Software WebGL (Slow)' : 'Hardware GPU'}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2 text-center">
                    <div>
                      <div className="font-mono-num text-sm font-bold text-emerald-400">{hud.perfStats.fps}</div>
                      <div className="text-[10px] text-slate-400">FPS</div>
                    </div>
                    <div>
                      <div className="font-mono-num text-sm font-bold text-sky-300">{hud.perfStats.frameMs}ms</div>
                      <div className="text-[10px] text-slate-400">Render</div>
                    </div>
                    <div>
                      <div className="font-mono-num text-sm font-bold text-amber-300">{hud.perfStats.drawCalls}</div>
                      <div className="text-[10px] text-slate-400">Draw Calls</div>
                    </div>
                    <div>
                      <div className="font-mono-num text-sm font-bold text-slate-100">
                        {(hud.perfStats.triangles / 1000).toFixed(0)}k
                      </div>
                      <div className="text-[10px] text-slate-400">Tris</div>
                    </div>
                    <div>
                      <div className="font-mono-num text-sm font-bold text-slate-100">
                        {hud.perfStats.renderedVehicles}
                      </div>
                      <div className="text-[10px] text-slate-400">Cars</div>
                    </div>
                  </div>
                  {hud.perfStats.isSoftwareGl && (
                    <p className="text-[11px] text-red-300/90 mt-2 leading-snug">
                      Hardware acceleration appears disabled in this browser, causing slow software rendering. Enable GPU acceleration in browser settings for smooth 60 FPS.
                    </p>
                  )}
                </div>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Quality Preset
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onSetGraphicsQuality(q)}
                        className={`py-2 text-xs font-semibold uppercase border transition-colors cursor-pointer ${
                          g.quality === q
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-white/5 text-slate-200 border-white/12 hover:bg-white/10'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-white">Resolution Scale</span>
                    <span className="font-mono-num text-xs text-amber-300">{Math.round(g.pixelRatio * 100)}%</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[0.75, 1.0, 1.25, 1.5, 2.0].map((dpr) => (
                      <button
                        key={dpr}
                        type="button"
                        onClick={() => onUpdateGraphics({ pixelRatio: dpr })}
                        className={`py-1.5 text-[11px] font-mono-num font-semibold border cursor-pointer ${
                          Math.abs(g.pixelRatio - dpr) < 0.05
                            ? 'bg-sky-400 text-slate-950 border-sky-300'
                            : 'bg-white/5 text-slate-200 border-white/12 hover:bg-white/10'
                        }`}
                      >
                        {dpr}x
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-white">Draw Distance</span>
                    <span className="font-mono-num text-xs text-amber-300">{Math.round(g.viewDistance)}m</span>
                  </div>
                  <input
                    type="range"
                    min={450}
                    max={1450}
                    step={50}
                    value={g.viewDistance}
                    onChange={(e) => onUpdateGraphics({ viewDistance: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div className="border-t border-white/10 pt-2">
                  <ToggleRow
                    label="Real-Time Shadows"
                    hint="Turn off for a big FPS boost on laptops and integrated GPUs"
                    enabled={g.shadows}
                    onToggle={() => onUpdateGraphics({ shadows: !g.shadows })}
                  />
                  <ToggleRow
                    label="CNY Building & Street Lanterns"
                    hint="Toggle glowing red lanterns across KL buildings and roads"
                    enabled={g.lanternsVisible}
                    onToggle={() => onUpdateGraphics({ lanternsVisible: !g.lanternsVisible })}
                  />
                  <ToggleRow
                    label="Rain Streak Particles"
                    hint="Show falling rain during wet weather and thunderstorms"
                    enabled={g.rainVisible}
                    onToggle={() => onUpdateGraphics({ rainVisible: !g.rainVisible })}
                  />
                  <ToggleRow
                    label="Show FPS Counter"
                    hint="Display live frame rate in the top-left corner while playing"
                    enabled={g.showFps}
                    onToggle={() => onUpdateGraphics({ showFps: !g.showFps })}
                  />
                </div>
              </div>
            )}

            {/* === TRAFFIC === */}
            {tab === 'traffic' && (
              <div className="flex flex-col gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      KL Traffic Flow
                    </span>
                    <span className="font-mono-num text-[11px] text-emerald-400">
                      {hud.activeVehicleCount}/{hud.vehicleCount} active · {hud.npcCount} NPCs
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['jam', 'Rush Hour Jam'],
                        ['normal', 'Normal Flow'],
                        ['light', 'Light Cruise'],
                      ] as Array<[TrafficMode, string]>
                    ).map(([mode, lbl]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onSetTrafficMode(mode)}
                        className={`py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                          hud.trafficMode === mode
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-white/5 text-slate-200 border-white/12 hover:bg-white/10'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Karak Highway (E8) Peak Jam
                    </span>
                    <span className="font-mono-num text-[11px] text-amber-300">
                      {hud.highwayTraffic?.peakLabel ?? 'Auto'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        ['auto', 'Auto (Clock)'],
                        ['light', 'Light Flow'],
                        ['moderate', 'Moderate'],
                        ['heavy', 'Massive Jam'],
                      ] as const
                    ).map(([ov, lbl]) => (
                      <button
                        key={ov}
                        type="button"
                        onClick={() => onUpdateTraffic({ highwayOverride: ov })}
                        className={`py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                          tr.highwayOverride === ov
                            ? 'bg-red-600 text-amber-100 border-amber-400'
                            : 'bg-white/5 text-slate-200 border-white/12 hover:bg-white/10'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-white">Vehicle Density</span>
                    <span className="font-mono-num text-xs text-amber-300">{Math.round(tr.density * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={tr.density}
                    onChange={(e) => onUpdateTraffic({ density: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-white">Traffic Speed</span>
                    <span className="font-mono-num text-xs text-amber-300">{tr.speedMultiplier.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.8}
                    step={0.1}
                    value={tr.speedMultiplier}
                    onChange={(e) => onUpdateTraffic({ speedMultiplier: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-white">Pedestrian Density</span>
                    <span className="font-mono-num text-xs text-amber-300">
                      {Math.round(tr.pedestrianDensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={tr.pedestrianDensity}
                    onChange={(e) => onUpdateTraffic({ pedestrianDensity: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div className="border-t border-white/10 pt-1">
                  <ToggleRow
                    label="PDRM Police Chases"
                    hint="Enable police cruisers and officers spawning when wanted"
                    enabled={tr.policeEnabled}
                    onToggle={() => onUpdateTraffic({ policeEnabled: !tr.policeEnabled })}
                  />
                  <ToggleRow
                    label="Underground Parking Cars"
                    hint="Show vehicles visibly driving down into and out of B1 mall ramps"
                    enabled={tr.undergroundParkingTraffic}
                    onToggle={() =>
                      onUpdateTraffic({ undergroundParkingTraffic: !tr.undergroundParkingTraffic })
                    }
                  />
                </div>

                <div className="border-t border-white/10 pt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Deliver Vehicle Beside You
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {(
                      [
                        ['coupe', 'Porsche 911 GT3'],
                        ['myvi', 'Perodua Myvi RS'],
                        ['sedan', 'Proton S70 / Civic'],
                        ['grab', 'GrabCar (Bezza)'],
                        ['taxi', 'Malaysian Teksi KL'],
                        ['police', 'PDRM Civic Type R'],
                        ['bus', 'Rapid KL Bus (B101)'],
                        ['coach', 'Express Coach (KL–PG)'],
                        ['semi', 'Heavy-Duty Semi Truck'],
                      ] as Array<[VehicleType, string]>
                    ).map(([type, label]) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          onSpawnVehicle(type);
                          onClose();
                        }}
                        className="px-2.5 py-2 text-left text-xs text-slate-100 bg-white/5 hover:bg-white/12 border border-white/10 cursor-pointer"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* === MISSIONS === */}
            {tab === 'missions' && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400 pb-2 border-b border-white/10">
                  <span>KL Contracts</span>
                  <span className="font-mono-num text-emerald-400">
                    {hud.completedMissions.length}/{MISSIONS_LIST.length} completed
                  </span>
                </div>
                {MISSIONS_LIST.map((m) => {
                  const done = hud.completedMissions.includes(m.id);
                  const active = hud.activeMission?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onStartMission(m.id);
                        onClose();
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-start justify-between gap-3 text-left border transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500/15 border-amber-400/50'
                          : 'bg-white/4 hover:bg-white/10 border-white/8'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          <span className={active ? 'text-amber-300' : ''}>{m.title}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{m.shortDesc}</div>
                      </div>
                      <span className="font-mono-num text-xs font-semibold text-emerald-400 whitespace-nowrap shrink-0">
                        RM {m.reward.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
                {hud.activeMission && (
                  <button
                    type="button"
                    onClick={() => {
                      onCancelMission();
                      onClose();
                    }}
                    className="mt-2 py-2 text-xs font-semibold text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 cursor-pointer"
                  >
                    Cancel Active Mission
                  </button>
                )}
              </div>
            )}

            {/* === DISTRICTS === */}
            {tab === 'districts' && (
              <div className="flex flex-col gap-4">
                {hud.insideInterior && (
                  <button
                    type="button"
                    onClick={() => {
                      onExitInterior();
                      onClose();
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center justify-center gap-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 cursor-pointer"
                  >
                    <DoorOpen className="w-4 h-4" />
                    <span>Exit {hud.interiorLabel}</span>
                  </button>
                )}

                {/* Featured KL CNY Circuit Race Track */}
                <button
                  type="button"
                  onClick={() => {
                    onOpenRaceTrack();
                    onClose();
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-left bg-red-600/20 hover:bg-red-600/30 border border-red-400/50 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Flag className="w-4 h-4 text-red-300 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-red-100">KL CNY Circuit 2029 · Prototype Race Track</div>
                      <div className="text-[11px] text-red-100/75">
                        Praton SerTrak 2029 · Perotiga DaBest 2029 · Bafovi Genetik 2030 (AI / Solo)
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-white bg-red-600 px-2 py-1 shrink-0">
                    Race
                  </span>
                </button>

                {/* Featured Custom Property Plot Builder */}
                <button
                  type="button"
                  onClick={() => {
                    onTeleport('my_plot');
                    onOpenPropertyPlot();
                    onClose();
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-left bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Home className="w-4 h-4 text-amber-300 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-amber-200">My Property Plot · Build &amp; Enter Houses</div>
                      <div className="text-[11px] text-amber-100/80">
                        Spawn Double Storey, Grand Bungalow, Condo w/ Pool, or Tower w/ Car Park
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-950 bg-amber-400 px-2 py-1 shrink-0">
                    Open
                  </span>
                </button>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Enterable Malls &amp; Skydeck
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {ENTERABLE_PORTALS.filter((p) => !p.id.startsWith('property_')).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onEnterInterior(p.id);
                          onClose();
                        }}
                        className="px-3 py-2 flex items-center justify-between text-left bg-white/5 hover:bg-white/12 border border-white/10 cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-semibold text-white">{p.name}</div>
                          <div className="text-[11px] text-slate-400">{p.subtitle}</div>
                        </div>
                        <span className="text-[10px] font-semibold text-amber-300">Enter</span>
                      </button>
                    ))}
                  </div>
                </div>

                {[
                  ['City Landmarks', landmarks],
                  ['Taman-Taman Perumahan', tamans],
                  ['Expressways', highways],
                ].map(([heading, list]) => (
                  <div key={heading as string}>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      {heading as string}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {(list as typeof landmarks).map((dest) => (
                        <button
                          key={dest.id}
                          type="button"
                          onClick={() => {
                            onTeleport(dest.id);
                            onClose();
                          }}
                          className="px-3 py-2 flex items-center justify-between text-left bg-white/4 hover:bg-white/10 border border-white/8 cursor-pointer"
                        >
                          <div>
                            <div className="text-xs font-medium text-white">{dest.name}</div>
                            <div className="text-[11px] text-slate-400">{dest.district}</div>
                          </div>
                          <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: dest.color }} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* === TRANSIT === */}
            {tab === 'transit' && (
              <div className="flex flex-col gap-3">
                {(hud.transitRide || hud.insideStationName) && (
                  <button
                    type="button"
                    onClick={() => {
                      onExitTransit();
                      onClose();
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center justify-center gap-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 cursor-pointer"
                  >
                    <DoorOpen className="w-4 h-4" />
                    <span>
                      {hud.transitRide ? `Exit ${hud.transitRide.lineName}` : `Exit ${hud.insideStationName}`}
                    </span>
                  </button>
                )}

                {TRANSIT_LINES.map((line) => (
                  <div key={line.id} className="p-3 bg-white/4 border border-white/10">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-3 h-3 shrink-0" style={{ backgroundColor: line.color }} />
                        <span className="text-xs font-semibold text-white truncate">{line.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onBoardTransit(line.id);
                          onClose();
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:opacity-90 cursor-pointer shrink-0"
                        style={{ backgroundColor: line.color }}
                      >
                        Ride
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {line.stations.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            if (st.underground) onEnterStation(st.id);
                            else onBoardTransit(line.id, st.id);
                            onClose();
                          }}
                          className="px-2 py-1 text-[11px] text-slate-200 bg-white/6 hover:bg-white/15 border border-white/10 cursor-pointer"
                        >
                          {st.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* === WORLD === */}
            {tab === 'world' && (
              <div className="flex flex-col gap-4">
                {/* Weather & Timelapse */}
                <div className="p-3.5 bg-white/4 border border-white/10 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-white">KL Live Sky Timelapse</div>
                      <div className="font-mono-num text-[11px] text-amber-300">{clockLabel} MYT</div>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleTimelapse}
                      className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold cursor-pointer ${
                        hud.timelapseRunning
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      {hud.timelapseRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{hud.timelapseRunning ? 'Live' : 'Paused'}</span>
                    </button>
                  </div>

                  <div>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={0.1}
                      value={hud.timeHour}
                      onChange={(e) => onSetTimeHour(parseFloat(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono-num mt-0.5">
                      <span>00:00</span>
                      <span>06:00</span>
                      <span>12:00</span>
                      <span>18:00</span>
                      <span>24:00</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      [1, '1x'],
                      [12, '12x'],
                      [60, '60x'],
                    ].map(([spd, lbl]) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => onSetTimelapseSpeed(Number(spd))}
                        className={`py-1.5 text-xs font-mono-num font-semibold border cursor-pointer ${
                          hud.timelapseSpeed === spd
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        ['clear', 'Clear'],
                        ['cloudy', 'Cloudy'],
                        ['rain', 'Rain'],
                        ['storm', 'Storm'],
                      ] as Array<[WeatherType, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSetWeather(id)}
                        className={`py-1.5 text-xs font-medium border cursor-pointer ${
                          hud.weather === id
                            ? 'bg-sky-400 text-slate-950 border-sky-300 font-semibold'
                            : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
                    <ToggleRow
                      label="CNY & All-Mall Fireworks"
                      hint="Auto-launches rooftop aerial shells at every KL mall, Petronas Twin Towers & Merdeka 118 (18:00–05:00)"
                      enabled={hud.fireworksEnabled}
                      onToggle={onToggleFireworks}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onLaunchMidnightFireworks();
                        onClose();
                      }}
                      className="w-full py-2 px-3 flex items-center justify-center gap-2 text-xs font-semibold bg-red-600/85 hover:bg-red-500 text-amber-200 border border-amber-400/50 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Launch All-Mall Midnight Fireworks (00:00)</span>
                    </button>
                  </div>
                </div>

                {/* Quick Tools */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleBirdsEye();
                      onClose();
                    }}
                    className={`py-2.5 px-2 flex items-center justify-center gap-1.5 text-xs font-semibold border cursor-pointer ${
                      hud.birdsEye
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-white/5 text-slate-100 border-white/12 hover:bg-white/10'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Bird&apos;s Eye</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMap();
                    }}
                    className="py-2.5 px-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-100 bg-white/5 border border-white/12 hover:bg-white/10 cursor-pointer"
                  >
                    <MapIcon className="w-3.5 h-3.5" />
                    <span>City Map</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenGarage();
                    }}
                    className="py-2.5 px-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-300 bg-white/5 border border-white/12 hover:bg-white/10 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Garage</span>
                  </button>
                </div>

                {/* Game & Wanted Actions */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={onTogglePause}
                    className="py-2 px-3 flex items-center justify-center gap-1.5 text-xs text-slate-100 bg-white/5 border border-white/10 hover:bg-white/10 cursor-pointer"
                  >
                    {hud.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{hud.paused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className="py-2 px-3 flex items-center justify-center gap-1.5 text-xs text-slate-100 bg-white/5 border border-white/10 hover:bg-white/10 cursor-pointer"
                  >
                    {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{hud.muted ? 'Unmute' : 'Mute Audio'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearWanted();
                      onClose();
                    }}
                    className="py-2 px-3 text-xs text-slate-100 bg-white/5 border border-white/10 hover:bg-white/10 cursor-pointer"
                  >
                    Clear Wanted
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMaxWanted();
                      onClose();
                    }}
                    className="py-2 px-3 flex items-center justify-center gap-1.5 text-xs text-red-400 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>5-Star Chase</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetWorld();
                      onClose();
                    }}
                    className="py-2 px-3 flex items-center justify-center gap-1.5 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Rebuild City</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
