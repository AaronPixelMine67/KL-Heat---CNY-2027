import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Compass,
  Maximize2,
  Minimize2,
  Navigation,
  Settings,
  Signal,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CHINESE_KAMPUNG_POS,
  KARAK_HIGHWAY_PTS,
  RAUB_ROUNDABOUT_POS,
  RAUB_RURAL_ROAD_PTS,
  RAUB_TEMPLE_POS,
  RAUB_TOWN_BOUNDS,
} from '../game/cityLayout';
import type {
  GraphicsQuality,
  GraphicsSettings,
  HighwayTrafficOverride,
  HudSnapshot,
  RadarSnapshot,
  TrafficSettings,
} from '../game/types';

export interface GpsDestination {
  id: string;
  label: string;
  short: string;
  x: number;
  z: number;
  color: string;
}

export const GPS_DESTINATIONS: GpsDestination[] = [
  { id: 'klcc', label: 'Petronas KLCC', short: 'KLCC', x: 0, z: -130, color: '#38bdf8' },
  { id: 'gombak_toll', label: 'Gombak Toll Plaza', short: 'Gombak Toll', x: 720, z: 0, color: '#f87171' },
  { id: 'sempah_tunnel', label: 'Genting Sempah Tunnel', short: 'Tunnel', x: 1630, z: -38, color: '#facc15' },
  { id: 'sempah_rnr', label: 'Genting Sempah R&R', short: 'Sempah R&R', x: 1995, z: -14, color: '#fb923c' },
  { id: 'genting_turnoff', label: 'Genting / Bukit Tinggi', short: 'Genting/BT', x: 2420, z: -48, color: '#38bdf8' },
  { id: 'bentong_exit', label: 'Bentong / Karak Exit', short: 'Bentong', x: 3090, z: 0, color: '#4ade80' },
  { id: 'raub_town', label: 'Raub Town Centre', short: 'Raub Town', x: RAUB_ROUNDABOUT_POS.x, z: RAUB_ROUNDABOUT_POS.z, color: '#fbbf24' },
  { id: 'chinese_kampung', label: 'Raub CNY Kampung', short: 'CNY Kampung', x: CHINESE_KAMPUNG_POS.x, z: CHINESE_KAMPUNG_POS.z, color: '#ef4444' },
  { id: 'kampung_temple', label: 'Chinese Temple', short: 'Temple', x: RAUB_TEMPLE_POS.x, z: RAUB_TEMPLE_POS.z, color: '#f59e0b' },
];

type PhoneTab = 'nav' | 'traffic' | 'settings';

interface PhoneGpsWidgetProps {
  hud: HudSnapshot;
  radarRef: React.MutableRefObject<RadarSnapshot | null>;
  phoneOpen: boolean;
  dockedMinimized: boolean;
  onTogglePhoneOpen: () => void;
  onClosePhone: () => void;
  onSetDockedMinimized: (min: boolean) => void;
  onUpdateTraffic: (patch: Partial<TrafficSettings>) => void;
  onSetTimeHour: (h: number) => void;
  onSetMasterVolume: (vol: number) => void;
  onToggleMute: () => void;
  onSetGraphicsQuality: (q: GraphicsQuality) => void;
  onUpdateGraphics: (patch: Partial<GraphicsSettings>) => void;
  onTeleport?: (destId: string) => void;
  touchMode: 'auto' | 'on' | 'off';
  touchLookSensitivity: number;
  touchControlsActive: boolean;
  onSetTouchMode: (m: 'auto' | 'on' | 'off') => void;
  onSetTouchLookSensitivity: (v: number) => void;
}

const SEG_COLORS = {
  clear: '#22c55e',
  moderate: '#f59e0b',
  jam: '#dc2626',
};

function formatClock(hour: number): string {
  const hh = Math.floor(hour) % 24;
  const mm = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function buildRouteWaypoints(
  px: number,
  pz: number,
  dx: number,
  dz: number,
): Array<[number, number]> {
  // Build corridor-following polyline when crossing between KL and E8/Pahang
  const corridor: Array<[number, number]> = [
    ...KARAK_HIGHWAY_PTS,
    ...RAUB_RURAL_ROAD_PTS.slice(1),
  ];
  const minX = Math.min(px, dx);
  const maxX = Math.max(px, dx);
  const needsCorridor = maxX > 620 && minX < 3820;
  if (!needsCorridor) {
    return [
      [px, pz],
      [dx, dz],
    ];
  }
  const goingEast = dx >= px;
  const pts: Array<[number, number]> = [[px, pz]];
  const inside = corridor.filter(([cx]) => cx > minX + 35 && cx < maxX - 35);
  if (!goingEast) inside.reverse();
  for (const p of inside) pts.push(p);
  pts.push([dx, dz]);
  return pts;
}

export function PhoneGpsWidget({
  hud,
  radarRef,
  phoneOpen,
  dockedMinimized,
  onTogglePhoneOpen,
  onClosePhone,
  onSetDockedMinimized,
  onUpdateTraffic,
  onSetTimeHour,
  onSetMasterVolume,
  onToggleMute,
  onSetGraphicsQuality,
  onUpdateGraphics,
  onTeleport,
  touchMode,
  touchLookSensitivity,
  touchControlsActive,
  onSetTouchMode,
  onSetTouchLookSensitivity,
}: PhoneGpsWidgetProps) {
  const [tab, setTab] = useState<PhoneTab>('nav');
  const [destId, setDestId] = useState<string>('chinese_kampung');
  const [livePos, setLivePos] = useState({ x: 0, z: 0, yaw: 0 });

  // Poll smooth player coordinates & heading from radarRef at ~5Hz (lightweight, zero engine stalls)
  const shouldShow = phoneOpen || (hud.inVehicle && !dockedMinimized && !hud.birdsEye && !hud.transitRide);
  useEffect(() => {
    if (!shouldShow) return;
    const sync = () => {
      const r = radarRef.current;
      if (r) setLivePos({ x: r.playerX, z: r.playerZ, yaw: r.playerYaw });
    };
    sync();
    const id = window.setInterval(sync, 200);
    return () => window.clearInterval(id);
  }, [shouldShow, radarRef]);

  const dest = useMemo(
    () => GPS_DESTINATIONS.find((d) => d.id === destId) ?? GPS_DESTINATIONS[GPS_DESTINATIONS.length - 2],
    [destId],
  );

  const traffic = hud.highwayTraffic ?? radarRef.current?.highwayTraffic ?? null;

  // Map coordinate projection covering KL (-420) -> Raub (+4380)
  const mapW = 260;
  const mapH = phoneOpen ? 168 : 112;
  const minWX = -420;
  const maxWX = 4380;
  const spanX = maxWX - minWX;
  const toX = (wx: number) => ((wx - minWX) / spanX) * (mapW - 16) + 8;
  const toY = (wz: number) => {
    // Center z=0 vertically and gently amplify S-curve visibility for readable Waze-style view
    const scale = 0.088;
    return mapH * 0.5 + wz * scale;
  };

  // Compute remaining distance, active route line, jam delay ahead, and dynamic ETA!
  const navStats = useMemo(() => {
    const routePts = buildRouteWaypoints(livePos.x, livePos.z, dest.x, dest.z);
    let distM = 0;
    for (let i = 1; i < routePts.length; i++) {
      distM += Math.hypot(routePts[i][0] - routePts[i - 1][0], routePts[i][1] - routePts[i - 1][1]);
    }
    const distKm = distM / 1000;
    // Also scale road-trip feel slightly (1 world m ≈ 14 real-world m feel for ETA minutes display)
    const displayKm = distM * 0.015;
    const minX = Math.min(livePos.x, dest.x);
    const maxX = Math.max(livePos.x, dest.x);

    let delayAhead = 0;
    let worstAhead: string | null = null;
    let worstAheadDelay = 0;
    if (traffic) {
      for (const seg of traffic.segments) {
        const segMinX = Math.min(seg.x0, seg.x1);
        const segMaxX = Math.max(seg.x0, seg.x1);
        if (segMaxX >= minX && segMinX <= maxX) {
          delayAhead += seg.delayMin;
          if (seg.delayMin > worstAheadDelay) {
            worstAheadDelay = seg.delayMin;
            worstAhead = seg.label;
          }
        }
      }
    }

    // Factor in player's live speed (driving faster or weaving on shoulder visibly lowers live ETA!)
    const baseAvgKmh = 78;
    const effectiveSpeedKmh = hud.inVehicle && hud.speedKmh > 18
      ? Math.max(baseAvgKmh * 0.65, hud.speedKmh * 0.85)
      : baseAvgKmh;
    const baseMinutes = (displayKm / Math.max(25, effectiveSpeedKmh)) * 60;
    const totalMinutes = distM < 45 ? 0 : Math.max(1, Math.round(baseMinutes + delayAhead));
    const etaHour = (hud.timeHour + totalMinutes / 60) % 24;

    return {
      routePts,
      distM,
      distKm,
      displayKm,
      delayAhead,
      worstAhead,
      totalMinutes,
      etaClock: formatClock(etaHour),
      arrived: distM < 45,
    };
  }, [livePos.x, livePos.z, dest.x, dest.z, traffic, hud.inVehicle, hud.speedKmh, hud.timeHour]);

  // SVG polyline strings for color-coded highway segments
  const karakPoly = useMemo(
    () => KARAK_HIGHWAY_PTS.map(([x, z]) => `${toX(x).toFixed(1)},${toY(z).toFixed(1)}`).join(' '),
    [mapH],
  );
  const route8Poly = useMemo(
    () => RAUB_RURAL_ROAD_PTS.map(([x, z]) => `${toX(x).toFixed(1)},${toY(z).toFixed(1)}`).join(' '),
    [mapH],
  );
  const activeRoutePoly = useMemo(
    () => navStats.routePts.map(([x, z]) => `${toX(x).toFixed(1)},${toY(z).toFixed(1)}`).join(' '),
    [navStats.routePts, mapH],
  );

  // Colored overlay slices per Karak highway segment from live AI traffic data
  const segmentLines = useMemo(() => {
    if (!traffic) return [];
    const pts = KARAK_HIGHWAY_PTS;
    const n = pts.length - 1;
    return traffic.segments.map((seg) => {
      if (seg.id === 'route_8') {
        return {
          id: seg.id,
          color: SEG_COLORS[seg.level],
          pts: RAUB_RURAL_ROAD_PTS.map(([x, z]) => `${toX(x).toFixed(1)},${toY(z).toFixed(1)}`).join(' '),
        };
      }
      const i0 = Math.max(0, Math.floor(seg.u0 * n));
      const i1 = Math.min(n, Math.ceil(seg.u1 * n));
      const slice = pts.slice(i0, Math.max(i0 + 2, i1 + 1));
      return {
        id: seg.id,
        color: SEG_COLORS[seg.level],
        pts: slice.map(([x, z]) => `${toX(x).toFixed(1)},${toY(z).toFixed(1)}`).join(' '),
      };
    });
  }, [traffic, mapH]);

  const playerSvgX = toX(livePos.x);
  const playerSvgY = toY(livePos.z);
  const playerRotDeg = (livePos.yaw * 180) / Math.PI;
  const destSvgX = toX(dest.x);
  const destSvgY = toY(dest.z);

  const peakBadgeColor =
    !traffic || traffic.peakFactor < 0.45
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
      : traffic.peakFactor < 0.72
        ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
        : 'bg-red-600/30 text-red-200 border-red-400/50';

  // Minimized icon trigger button (when user closed docked GPS inside car)
  if (!shouldShow) {
    return (
      <button
        type="button"
        onClick={() => {
          onSetDockedMinimized(false);
          onTogglePhoneOpen();
        }}
        title="Open Smartphone GPS & Settings (P)"
        className="pointer-events-auto fixed top-16 right-5 z-20 flex items-center gap-2 px-3 py-2 border border-sky-400/45 bg-[#0b111b]/90 hover:bg-[#121c2c] text-sky-200 shadow-lg cursor-pointer transition-colors"
      >
        <Smartphone className="w-4 h-4 text-sky-300" />
        <span className="text-xs font-semibold">Phone</span>
        <span className="px-1 py-0.5 text-[10px] font-mono-num bg-white/10 text-slate-200">P</span>
      </button>
    );
  }

  // Tuck docked in-car GPS cleanly to top-right out of the way of right-thumb Gas/Brake pedals on mobile!
  const positionClass = phoneOpen
    ? touchControlsActive
      ? 'top-14 right-3 w-[276px] max-h-[82vh] overflow-y-auto'
      : 'bottom-5 right-4 w-[292px]'
    : touchControlsActive
      ? 'top-14 right-3 w-[228px]'
      : 'bottom-[178px] right-4 w-[276px]';

  return (
    <div
      className={`pointer-events-auto fixed z-20 ${positionClass} rounded-[22px] border-2 border-slate-500/60 bg-[#090d14]/96 shadow-[0_14px_38px_rgba(0,0,0,0.65)] overflow-hidden transition-all touch-lock`}
    >
      {/* Smartphone Top Status Bar */}
      <div className="flex items-center justify-between px-3.5 pt-2 pb-1.5 bg-black/50 border-b border-white/10 text-[10px] text-slate-200">
        <div className="flex items-center gap-1.5 font-mono-num font-semibold">
          <span>{formatClock(hud.timeHour)}</span>
          {!phoneOpen && (
            <span className="text-[9px] font-bold px-1 py-0.2 bg-sky-500/25 text-sky-300 border border-sky-400/40">
              GPS DOCK
            </span>
          )}
        </div>
        <div className="w-10 h-1.5 rounded-full bg-slate-700/90" />
        <div className="flex items-center gap-1">
          <Signal className="w-3 h-3 text-emerald-400" />
          <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
          <button
            type="button"
            onClick={() => (phoneOpen ? onClosePhone() : onSetDockedMinimized(true))}
            className="ml-1 p-0.5 text-slate-400 hover:text-white cursor-pointer"
            title={phoneOpen ? 'Close Phone (P)' : 'Minimize GPS'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Top Navigation Header / ETA Banner */}
      {tab === 'nav' && (
        <div className="px-3 py-2 bg-[#0f172a] border-b border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-emerald-400">
              <Navigation className="w-3.5 h-3.5 shrink-0 fill-emerald-400/20" />
              <span className="font-mono-num text-sm font-extrabold leading-none">
                {navStats.arrived ? 'Arrived!' : `${navStats.totalMinutes} min`}
              </span>
              {!navStats.arrived && (
                <span className="text-[10px] text-slate-300 font-mono-num">
                  · {navStats.displayKm.toFixed(1)} km
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-300 truncate mt-0.5">
              To <span className="font-semibold text-white">{dest.label}</span> · ETA {navStats.etaClock}
            </div>
          </div>
          <button
            type="button"
            onClick={onTogglePhoneOpen}
            className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer shrink-0"
            title={phoneOpen ? 'Dock compact GPS' : 'Expand Phone'}
          >
            {phoneOpen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      {/* Delay Alert Strip (Waze-style) */}
      {tab === 'nav' && navStats.delayAhead > 0 && (
        <div className="px-3 py-1 bg-red-950/90 border-b border-red-500/35 flex items-center gap-1.5 text-[10px] text-red-200">
          <AlertTriangle className="w-3 h-3 text-amber-300 shrink-0" />
          <span className="truncate font-medium">
            +{navStats.delayAhead} min delay{navStats.worstAhead ? ` near ${navStats.worstAhead}` : ''}
          </span>
        </div>
      )}

      {/* TAB 1: LIVE GPS MAP */}
      {tab === 'nav' && (
        <div className="bg-[#0b1320]">
          <svg
            viewBox={`0 0 ${mapW} ${mapH}`}
            className="w-full block"
            style={{ height: mapH, background: '#0b1422' }}
          >
            {/* Subtle highway terrain grid */}
            <rect x="0" y="0" width={mapW} height={mapH} fill="#0b1422" />
            <rect x={toX(600)} y="0" width={toX(3820) - toX(600)} height={mapH} fill="#10201a" opacity="0.55" />
            {/* KL City zone */}
            <rect x={toX(-320)} y={toY(-320)} width={toX(320) - toX(-320)} height={Math.max(24, toY(320) - toY(-320))} rx="3" fill="#1e293b" stroke="#334155" strokeWidth="1" />
            {/* Raub Town & Kampung zone */}
            <rect
              x={toX(RAUB_TOWN_BOUNDS.minX)}
              y={toY(RAUB_TOWN_BOUNDS.minZ)}
              width={Math.max(18, toX(RAUB_TOWN_BOUNDS.maxX) - toX(RAUB_TOWN_BOUNDS.minX))}
              height={Math.max(22, toY(RAUB_TOWN_BOUNDS.maxZ) - toY(RAUB_TOWN_BOUNDS.minZ))}
              rx="3"
              fill="#291d1c"
              stroke="#ef4444"
              strokeOpacity="0.65"
              strokeWidth="1"
            />

            {/* Base road silhouettes */}
            <polyline points={karakPoly} fill="none" stroke="#1e293b" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={route8Poly} fill="none" stroke="#1e293b" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />

            {/* Live traffic color-coded segments (Green / Amber / Dark Red!) */}
            {segmentLines.map((sl) => (
              <polyline
                key={sl.id}
                points={sl.pts}
                fill="none"
                stroke={sl.color}
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}

            {/* Active glowing cyan route line overlaid cleanly */}
            <polyline
              points={activeRoutePoly}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.6"
              strokeDasharray="4 3"
              strokeLinecap="round"
            />

            {/* Key region labels */}
            <text x={toX(0)} y={toY(-360)} fill="#94a3b8" fontSize="8" fontWeight="700" textAnchor="middle">KL</text>
            <text x={toX(1630)} y={toY(-160)} fill="#cbd5e1" fontSize="7" fontWeight="600" textAnchor="middle">E8 · Tunnel</text>
            <text x={toX(3090)} y={toY(-160)} fill="#86efac" fontSize="7" fontWeight="600" textAnchor="middle">Bentong</text>
            <text x={toX(4070)} y={toY(-240)} fill="#fca5a5" fontSize="8" fontWeight="700" textAnchor="middle">RAUB</text>

            {/* Destination pin */}
            <circle cx={destSvgX} cy={destSvgY} r="5.5" fill={dest.color} fillOpacity="0.3" />
            <circle cx={destSvgX} cy={destSvgY} r="2.8" fill={dest.color} stroke="#ffffff" strokeWidth="1" />

            {/* Player live directional chevron */}
            <g transform={`translate(${playerSvgX.toFixed(1)}, ${playerSvgY.toFixed(1)}) rotate(${(playerRotDeg - 90).toFixed(1)})`}>
              <circle r="6" fill="#0ea5e9" fillOpacity="0.28" />
              <polygon points="5,0 -3.5,-3 -1.5,0 -3.5,3" fill="#38bdf8" stroke="#ffffff" strokeWidth="0.9" />
            </g>
          </svg>

          {/* Compact legend strip */}
          <div className="px-3 py-1 flex items-center justify-between text-[9px] text-slate-300 border-t border-white/10 bg-black/40">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1"><span className="w-2 h-1 bg-[#22c55e] inline-block" />Clear</span>
              <span className="flex items-center gap-1"><span className="w-2 h-1 bg-[#f59e0b] inline-block" />Slow</span>
              <span className="flex items-center gap-1"><span className="w-2 h-1 bg-[#dc2626] inline-block" />Jam</span>
            </div>
            {hud.inVehicle && (
              <span className="font-mono-num text-amber-300 font-semibold">
                {hud.gear === 0 ? 'R' : `D${hud.gear}`} · {hud.speedKmh} km/h
              </span>
            )}
          </div>

          {/* Destination picker (shown when expanded) */}
          {phoneOpen && (
            <div className="p-2.5 border-t border-white/10">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Choose Destination
              </div>
              <div className="grid grid-cols-3 gap-1">
                {GPS_DESTINATIONS.map((d) => {
                  const active = d.id === destId;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDestId(d.id)}
                      className={`px-1.5 py-1.5 rounded text-[10px] font-medium truncate border cursor-pointer transition-colors ${
                        active
                          ? 'bg-sky-500/25 text-sky-200 border-sky-400'
                          : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/12'
                      }`}
                      title={d.label}
                    >
                      {d.short}
                    </button>
                  );
                })}
              </div>
              {onTeleport && (
                <button
                  type="button"
                  onClick={() => onTeleport(dest.id)}
                  className="mt-2 w-full py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                >
                  Quick Jump to {dest.short}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LIVE TRAFFIC REPORT & PEAK HOURS */}
      {tab === 'traffic' && (
        <div className="p-2.5 flex flex-col gap-2 max-h-[290px] overflow-y-auto">
          <div className={`px-2.5 py-2 rounded border text-[11px] ${peakBadgeColor}`}>
            <div className="font-bold">{traffic?.peakLabel ?? 'Off-Peak · Clear Highway'}</div>
            <div className="text-[10px] opacity-90 font-mono-num mt-0.5">
              {traffic ? `${traffic.activeCars}/${traffic.totalCars} cars · avg ${traffic.avgSpeedKmh} km/h · +${traffic.totalDelayMin}m` : 'Reading highway sensors...'}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {[
              { h: 8, label: '08:00 Rush' },
              { h: 13, label: '13:00 Clear' },
              { h: 18, label: '18:00 Rush' },
              { h: 21.5, label: '21:30 CNY' },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onSetTimeHour(p.h)}
                className="py-1.5 rounded text-[9px] font-semibold bg-white/8 hover:bg-white/15 border border-white/10 text-slate-100 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            {(traffic?.segments ?? []).map((seg) => (
              <div
                key={seg.id}
                className="px-2 py-1.5 rounded bg-white/4 border border-white/8 flex items-center justify-between gap-2 text-[10px]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: SEG_COLORS[seg.level] }}
                  />
                  <span className="truncate text-slate-100">{seg.label}</span>
                </div>
                <span className="font-mono-num text-slate-300 shrink-0">
                  {seg.avgSpeedKmh}km/h{seg.delayMin > 0 ? ` · +${seg.delayMin}m` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PHONE SETTINGS */}
      {tab === 'settings' && (
        <div className="p-2.5 flex flex-col gap-2.5 text-[11px]">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Highway Traffic Jam Mode
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(['auto', 'light', 'moderate', 'heavy'] as HighwayTrafficOverride[]).map((ov) => (
                <button
                  key={ov}
                  type="button"
                  onClick={() => onUpdateTraffic({ highwayOverride: ov })}
                  className={`py-1.5 rounded text-[10px] font-semibold capitalize border cursor-pointer ${
                    hud.trafficSettings.highwayOverride === ov
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-white/6 text-slate-200 border-white/10 hover:bg-white/14'
                  }`}
                >
                  {ov === 'moderate' ? 'Mod' : ov}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Engine &amp; SFX Volume
              </span>
              <button
                type="button"
                onClick={onToggleMute}
                className="flex items-center gap-1 text-[10px] text-amber-300 cursor-pointer"
              >
                {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span className="font-mono-num">{hud.muted ? 'Muted' : `${Math.round(hud.masterVolume * 100)}%`}</span>
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={hud.masterVolume}
              onChange={(e) => onSetMasterVolume(parseFloat(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Graphics Quality
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSetGraphicsQuality(q)}
                  className={`py-1.5 rounded text-[10px] font-semibold uppercase border cursor-pointer ${
                    hud.graphicsSettings.quality === q || (q === 'high' && hud.graphicsSettings.quality === 'ultra')
                      ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                      : 'bg-white/6 text-slate-200 border-white/10 hover:bg-white/14'
                  }`}
                >
                  {q === 'medium' ? 'Medium' : q}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onUpdateGraphics({ showFps: !hud.graphicsSettings.showFps })}
            className="w-full py-1.5 rounded bg-white/8 hover:bg-white/14 border border-white/10 text-[10px] font-semibold flex items-center justify-between px-2.5 cursor-pointer"
          >
            <span className="text-slate-200">Show FPS Counter</span>
            <span className={hud.graphicsSettings.showFps ? 'text-emerald-400' : 'text-slate-400'}>
              {hud.graphicsSettings.showFps ? 'ON' : 'OFF'}
            </span>
          </button>

          <div className="pt-2 border-t border-white/10">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Mobile Touch Controls
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['auto', 'on', 'off'] as const).map((tm) => (
                <button
                  key={tm}
                  type="button"
                  onClick={() => onSetTouchMode(tm)}
                  className={`py-1.5 rounded text-[10px] font-semibold uppercase border cursor-pointer ${
                    touchMode === tm
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-white/6 text-slate-200 border-white/10 hover:bg-white/14'
                  }`}
                >
                  {tm}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Look Sensitivity
              </span>
              <span className="font-mono-num text-[10px] text-sky-300">
                {touchLookSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={touchLookSensitivity}
              onChange={(e) => onSetTouchLookSensitivity(parseFloat(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* Bottom Smartphone Tab Bar */}
      <div className="grid grid-cols-3 border-t border-white/10 bg-black/60">
        {(
          [
            { id: 'nav', label: 'GPS', icon: Compass },
            { id: 'traffic', label: 'Traffic', icon: AlertTriangle },
            { id: 'settings', label: 'Settings', icon: Settings },
          ] as Array<{ id: PhoneTab; label: string; icon: typeof Compass }>
        ).map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                if (!phoneOpen) onTogglePhoneOpen();
              }}
              className={`py-2 flex flex-col items-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
                active ? 'text-sky-300 bg-sky-500/12' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
