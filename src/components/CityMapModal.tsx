import { Eye, TrainFront, X } from 'lucide-react';
import {
  ALL_TRANSIT_STATIONS,
  CHINESE_KAMPUNG_BOUNDS,
  CHINESE_KAMPUNG_POS,
  ENTERABLE_PORTALS,
  HIGHWAY_SEGMENTS,
  KLCC_LAKE_BOUNDS,
  KLCC_PARK_BOUNDS,
  KL_FIELD_BOUNDS,
  KL_RIVER_GOMBAK_HALF_W,
  KL_RIVER_GOMBAK_Z,
  KL_RIVER_KLANG_HALF_W,
  KL_RIVER_KLANG_X,
  KL_RIVER_SOUTH_HALF_W,
  KL_RIVER_SOUTH_Z,
  KUEN_CHENG_POS,
  LANDMARK_DESTINATIONS,
  MASJID_JAMEK_POS,
  OUTBOUND_ROAD_END,
  RING_ROAD_COORD,
  ROAD_COORDS_X,
  ROAD_COORDS_Z,
  ROAD_WIDTH,
  TAMAN_SUBURBS,
  TRANSIT_LINES,
  WORLD_HALF_SIZE,
  getTransitLoopPoint,
} from '../game/cityLayout';
import type { RadarSnapshot, TransitLineId } from '../game/types';

interface CityMapModalProps {
  radar: RadarSnapshot | null;
  onTeleport: (landmarkId: string) => void;
  onBoardTransit: (lineId: TransitLineId, stationId?: string) => void;
  onEnterStation: (stationId: string) => void;
  onToggleBirdsEye: () => void;
  onClose: () => void;
}

export function CityMapModal({
  radar,
  onTeleport,
  onBoardTransit,
  onEnterStation,
  onToggleBirdsEye,
  onClose,
}: CityMapModalProps) {
  const size = 500;
  const scale = size / (WORLD_HALF_SIZE * 2);
  const toMapX = (wx: number) => (wx + WORLD_HALF_SIZE) * scale;
  const toMapY = (wz: number) => (wz + WORLD_HALF_SIZE) * scale;

  // Streetlamp positions matching engine.ts boulevard & cross-avenues
  const streetLamps: Array<[number, number]> = [];
  for (let z = -50; z <= 108; z += 24) {
    const offset = ROAD_WIDTH * 0.5 + 2.2;
    streetLamps.push([-offset, z], [offset, z]);
  }
  for (let x = -110; x <= 110; x += 28) {
    if (Math.abs(x) < 12) continue;
    streetLamps.push([x, 60 - 6.2], [x, 60 + 6.2], [x, -6.2], [x, 6.2]);
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-6 pointer-events-auto"
      style={{ backgroundColor: 'rgba(6, 10, 16, 0.84)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[820px] max-h-[90vh] border border-white/15 flex flex-col md:flex-row overflow-hidden"
        style={{ backgroundColor: 'rgba(13, 18, 26, 0.97)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Interactive SVG Greater KL Map */}
        <div className="relative bg-[#0f141d] shrink-0">
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block max-w-full h-auto">
            <defs>
              <radialGradient id="mapLampGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fde68a" stopOpacity="0.85" />
                <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="mapHeadlightCone" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.85" />
                <stop offset="55%" stopColor="#fde047" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="mapVehicleBeam" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Background basin */}
            <rect width={size} height={size} fill="#141a24" />

            {/* Taman-Taman Perumahan residential zones */}
            {TAMAN_SUBURBS.map((t) => (
              <g key={t.id}>
                <rect
                  x={toMapX(t.centerX - t.width * 0.5)}
                  y={toMapY(t.centerZ - t.depth * 0.5)}
                  width={t.width * scale}
                  height={t.depth * scale}
                  fill="#1f472e"
                  stroke="#34d399"
                  strokeWidth={1}
                  strokeOpacity={0.55}
                />
                <text
                  x={toMapX(t.centerX)}
                  y={toMapY(t.centerZ - t.depth * 0.5) - 4}
                  fontSize="8"
                  fontWeight="700"
                  textAnchor="middle"
                  fill="#6ee7b7"
                  style={{ paintOrder: 'stroke', stroke: '#0b0e14', strokeWidth: 2.5 }}
                >
                  {t.id.toUpperCase()}
                </text>
              </g>
            ))}

            {/* KLCC Park & Lake */}
            <rect
              x={toMapX(KLCC_PARK_BOUNDS.minX)}
              y={toMapY(KLCC_PARK_BOUNDS.minZ)}
              width={(KLCC_PARK_BOUNDS.maxX - KLCC_PARK_BOUNDS.minX) * scale}
              height={(KLCC_PARK_BOUNDS.maxZ - KLCC_PARK_BOUNDS.minZ) * scale}
              fill="#234d2c"
            />
            <rect
              x={toMapX(KLCC_LAKE_BOUNDS.minX)}
              y={toMapY(KLCC_LAKE_BOUNDS.minZ)}
              width={(KLCC_LAKE_BOUNDS.maxX - KLCC_LAKE_BOUNDS.minX) * scale}
              height={(KLCC_LAKE_BOUNDS.maxZ - KLCC_LAKE_BOUNDS.minZ) * scale}
              fill="#196b80"
            />

            {/* River of Life Confluence: Sungai Klang, Sungai Gombak, South Riverwalk & Masjid Jamek */}
            <rect
              x={toMapX(KL_RIVER_KLANG_X - KL_RIVER_KLANG_HALF_W)}
              y={toMapY(-WORLD_HALF_SIZE)}
              width={KL_RIVER_KLANG_HALF_W * 2 * scale}
              height={WORLD_HALF_SIZE * 2 * scale}
              fill="#0284c7"
              opacity={0.85}
            />
            <rect
              x={toMapX(-WORLD_HALF_SIZE)}
              y={toMapY(KL_RIVER_GOMBAK_Z - KL_RIVER_GOMBAK_HALF_W)}
              width={(KL_RIVER_KLANG_X + WORLD_HALF_SIZE) * scale}
              height={KL_RIVER_GOMBAK_HALF_W * 2 * scale}
              fill="#0284c7"
              opacity={0.85}
            />
            <rect
              x={toMapX(KL_RIVER_KLANG_X)}
              y={toMapY(KL_RIVER_SOUTH_Z - KL_RIVER_SOUTH_HALF_W)}
              width={(WORLD_HALF_SIZE - KL_RIVER_KLANG_X) * scale}
              height={KL_RIVER_SOUTH_HALF_W * 2 * scale}
              fill="#0284c7"
              opacity={0.85}
            />
            <rect
              x={toMapX(MASJID_JAMEK_POS.x - 26)}
              y={toMapY(MASJID_JAMEK_POS.z - 26)}
              width={52 * scale}
              height={52 * scale}
              fill="#0ea5e9"
              opacity={0.8}
            />
            <rect
              x={toMapX(MASJID_JAMEK_POS.x - 14)}
              y={toMapY(MASJID_JAMEK_POS.z - 14)}
              width={28 * scale}
              height={28 * scale}
              fill="#fef3c7"
              stroke="#b45309"
              strokeWidth={1.2}
            />

            {/* KL Football Field (NYE 2027 Countdown Venue opposite My Property Plot!) */}
            <rect
              x={toMapX(KL_FIELD_BOUNDS.minX)}
              y={toMapY(KL_FIELD_BOUNDS.minZ)}
              width={(KL_FIELD_BOUNDS.maxX - KL_FIELD_BOUNDS.minX) * scale}
              height={(KL_FIELD_BOUNDS.maxZ - KL_FIELD_BOUNDS.minZ) * scale}
              fill="#15803d"
              stroke="#fde047"
              strokeWidth={1.4}
            />

            {/* Kuen Cheng High School (吉隆坡坤成中学) campus footprint */}
            <rect
              x={toMapX(KUEN_CHENG_POS.x - 23)}
              y={toMapY(KUEN_CHENG_POS.z - 23)}
              width={46 * scale}
              height={46 * scale}
              fill="#1e3a8a"
              stroke="#ef4444"
              strokeWidth={1.3}
            />

            {/* Arterial Road Grid ending flush into outer Ring Road (±600) */}
            {ROAD_COORDS_X.map((rx) => (
              <rect
                key={`rx_${rx}`}
                x={toMapX(rx - ROAD_WIDTH * 0.5)}
                y={toMapY(-RING_ROAD_COORD)}
                width={ROAD_WIDTH * scale}
                height={RING_ROAD_COORD * 2 * scale}
                fill="#2b3340"
              />
            ))}
            {ROAD_COORDS_Z.map((rz) => (
              <rect
                key={`rz_${rz}`}
                x={toMapX(-RING_ROAD_COORD)}
                y={toMapY(rz - ROAD_WIDTH * 0.5)}
                width={RING_ROAD_COORD * 2 * scale}
                height={ROAD_WIDTH * scale}
                fill="#2b3340"
              />
            ))}
            {/* Completed Outer Perimeter Ring Road (±600) */}
            <rect
              x={toMapX(-RING_ROAD_COORD - ROAD_WIDTH * 0.5)}
              y={toMapY(-RING_ROAD_COORD - ROAD_WIDTH * 0.5)}
              width={(RING_ROAD_COORD * 2 + ROAD_WIDTH) * scale}
              height={(RING_ROAD_COORD * 2 + ROAD_WIDTH) * scale}
              fill="none"
              stroke="#3b4452"
              strokeWidth={Math.max(3, ROAD_WIDTH * scale)}
            />
            {/* Outbound Open-World Arterial Extensions */}
            <rect x={toMapX(RING_ROAD_COORD)} y={toMapY(-ROAD_WIDTH * 0.5)} width={(OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale} height={ROAD_WIDTH * scale} fill="#334155" />
            <rect x={toMapX(-OUTBOUND_ROAD_END)} y={toMapY(-ROAD_WIDTH * 0.5)} width={(OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale} height={ROAD_WIDTH * scale} fill="#334155" />
            <rect x={toMapX(-ROAD_WIDTH * 0.5)} y={toMapY(RING_ROAD_COORD)} width={ROAD_WIDTH * scale} height={(OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale} fill="#334155" />
            <rect x={toMapX(-300 - ROAD_WIDTH * 0.5)} y={toMapY(-OUTBOUND_ROAD_END)} width={ROAD_WIDTH * scale} height={(OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale} fill="#334155" />

            {/* Chinese Kampung (CNY Edition) village overlay on top of split roads */}
            <g>
              <rect
                x={toMapX(CHINESE_KAMPUNG_BOUNDS.minX)}
                y={toMapY(CHINESE_KAMPUNG_BOUNDS.minZ)}
                width={(CHINESE_KAMPUNG_BOUNDS.maxX - CHINESE_KAMPUNG_BOUNDS.minX) * scale}
                height={(CHINESE_KAMPUNG_BOUNDS.maxZ - CHINESE_KAMPUNG_BOUNDS.minZ) * scale}
                fill="#7f1d1d"
                stroke="#fbbf24"
                strokeWidth={1.5}
              />
              <line
                x1={toMapX(CHINESE_KAMPUNG_BOUNDS.minX)}
                y1={toMapY(CHINESE_KAMPUNG_POS.z)}
                x2={toMapX(CHINESE_KAMPUNG_BOUNDS.maxX)}
                y2={toMapY(CHINESE_KAMPUNG_POS.z)}
                stroke="#383b40"
                strokeWidth={3.5}
              />
              <line
                x1={toMapX(CHINESE_KAMPUNG_POS.x)}
                y1={toMapY(CHINESE_KAMPUNG_BOUNDS.minZ)}
                x2={toMapX(CHINESE_KAMPUNG_POS.x)}
                y2={toMapY(CHINESE_KAMPUNG_BOUNDS.maxZ)}
                stroke="#383b40"
                strokeWidth={2.5}
              />
              <text
                x={toMapX(CHINESE_KAMPUNG_POS.x)}
                y={toMapY(CHINESE_KAMPUNG_BOUNDS.minZ) - 4}
                fontSize="8"
                fontWeight="700"
                textAnchor="middle"
                fill="#fde047"
                style={{ paintOrder: 'stroke', stroke: '#0b0e14', strokeWidth: 2.5 }}
              >
                CNY KAMPUNG
              </text>
            </g>

            {/* Streetlamp warm glow pools along central boulevard & main avenues */}
            {streetLamps.map(([lx, lz], i) => (
              <g key={`lamp_${i}`}>
                <circle cx={toMapX(lx)} cy={toMapY(lz)} r={6.5} fill="url(#mapLampGlow)" />
                <circle cx={toMapX(lx)} cy={toMapY(lz)} r={1.2} fill="#fef3c7" opacity={0.95} />
              </g>
            ))}

            {/* Elevated Highways (gold-amber ribbons) */}
            {HIGHWAY_SEGMENTS.map((h) => (
              <rect
                key={h.id}
                x={h.axis === 'x' ? toMapX(h.min) : toMapX(h.coord - h.width * 0.5)}
                y={h.axis === 'x' ? toMapY(h.coord - h.width * 0.5) : toMapY(h.min)}
                width={h.axis === 'x' ? (h.max - h.min) * scale : h.width * scale}
                height={h.axis === 'x' ? h.width * scale : (h.max - h.min) * scale}
                fill="#ca8a04"
                opacity="0.72"
              />
            ))}

            {/* Elevated Transit Loops: Monorail KL (inner) & LRT KL 6-Car (outer Greater KL) */}
            {TRANSIT_LINES.map((line) => {
              const samples = 240;
              const pts = Array.from({ length: samples }, (_, i) => {
                const p = getTransitLoopPoint(line.id, i / samples);
                return `${toMapX(p.x).toFixed(1)},${toMapY(p.z).toFixed(1)}`;
              }).join(' ');
              return (
                <polygon
                  key={line.id}
                  points={pts}
                  fill="none"
                  stroke={line.color}
                  strokeWidth={line.id === 'lrt_kl' ? 3.2 : 2.8}
                  strokeLinejoin="round"
                  opacity={0.95}
                />
              );
            })}

            {/* Buildings (crisp footprints with outlines so drivers can orient easily) */}
            {radar?.buildings.map((b, i) => (
              <rect
                key={i}
                x={toMapX(b.x - b.w * 0.5)}
                y={toMapY(b.z - b.d * 0.5)}
                width={Math.max(2.8, b.w * scale)}
                height={Math.max(2.8, b.d * scale)}
                fill={
                  b.state === 'destroyed'
                    ? '#991b1b'
                    : b.state === 'damaged'
                      ? '#d97706'
                      : b.landmark
                        ? '#3b526b'
                        : '#64748b'
                }
                stroke={
                  b.state === 'destroyed'
                    ? '#fca5a5'
                    : b.state === 'damaged'
                      ? '#fcd34d'
                      : b.landmark
                        ? '#7dd3fc'
                        : '#94a3b8'
                }
                strokeWidth={b.landmark ? 0.9 : 0.65}
                opacity="0.92"
              />
            ))}

            {/* Live vehicles & police with forward headlight beam wedges */}
            {radar?.blips.map((bl, i) => {
              if (bl.kind === 'npc' || bl.kind === 'officer') return null;
              const bx = toMapX(bl.x);
              const by = toMapY(bl.z);
              const deg = (-bl.heading * 180) / Math.PI;
              const isPolice = bl.kind === 'police';
              return (
                <g key={i} transform={`translate(${bx.toFixed(1)}, ${by.toFixed(1)}) rotate(${deg.toFixed(1)})`}>
                  <polygon points="-2,1.5 2,1.5 5.5,12.5 -5.5,12.5" fill="url(#mapVehicleBeam)" />
                  <rect
                    x={isPolice ? -2.2 : -1.7}
                    y={isPolice ? -3.2 : -2.6}
                    width={isPolice ? 4.4 : 3.4}
                    height={isPolice ? 6.4 : 5.2}
                    rx={0.8}
                    fill={isPolice ? '#ef4444' : '#e2e8f0'}
                    stroke="#0b0e14"
                    strokeWidth={0.7}
                  />
                  <circle cx={-1} cy={2.4} r={0.7} fill="#fef9c3" />
                  <circle cx={1} cy={2.4} r={0.7} fill="#fef9c3" />
                </g>
              );
            })}

            {/* Enterable Mall & Skydeck markers */}
            {ENTERABLE_PORTALS.map((p) => (
              <rect
                key={p.id}
                x={toMapX(p.doorX) - 3.5}
                y={toMapY(p.doorZ) - 3.5}
                width={7}
                height={7}
                fill={p.accent}
                stroke="#ffffff"
                strokeWidth={1}
              />
            ))}

            {/* Clickable Monorail KL Station Dots */}
            {ALL_TRANSIT_STATIONS.map((st) => {
              const line = TRANSIT_LINES.find((l) => l.id === st.lineId);
              if (!line) return null;
              return (
                <g
                  key={st.id}
                  onClick={() => {
                    if (st.underground) {
                      onEnterStation(st.id);
                    } else {
                      onBoardTransit(st.lineId, st.id);
                    }
                    onClose();
                  }}
                  className="cursor-pointer"
                >
                  <title>{st.name} ({line.shortName}) · Elevated Loop</title>
                  <circle
                    cx={toMapX(st.x)}
                    cy={toMapY(st.z)}
                    r={3.9}
                    fill={line.color}
                    stroke="#0b0e14"
                    strokeWidth={1.4}
                  />
                </g>
              );
            })}

            {/* Clickable Landmark Pins */}
            {LANDMARK_DESTINATIONS.filter((d) => d.group !== 'taman').map((d) => (
              <g
                key={d.id}
                onClick={() => {
                  onTeleport(d.id);
                  onClose();
                }}
                className="cursor-pointer"
              >
                <circle cx={toMapX(d.x)} cy={toMapY(d.z)} r={5.5} fill={d.color} stroke="#0b0e14" strokeWidth={1.8} />
                <text
                  x={toMapX(d.x) + 8}
                  y={toMapY(d.z) + 3}
                  fontSize="9"
                  fontWeight="700"
                  fill="#f8fafc"
                  style={{ paintOrder: 'stroke', stroke: '#0b0e14', strokeWidth: 2.8 }}
                >
                  {d.name}
                </text>
              </g>
            ))}

            {/* Mission Target Diamond */}
            {radar?.missionTarget && (
              <g>
                <polygon
                  points={`${toMapX(radar.missionTarget.x)},${toMapY(radar.missionTarget.z) - 9} ${toMapX(radar.missionTarget.x) + 9},${toMapY(radar.missionTarget.z)} ${toMapX(radar.missionTarget.x)},${toMapY(radar.missionTarget.z) + 9} ${toMapX(radar.missionTarget.x) - 9},${toMapY(radar.missionTarget.z)}`}
                  fill="#fbbf24"
                  stroke="#0b0e14"
                  strokeWidth={2}
                />
              </g>
            )}

            {/* Player directional marker + bright forward headlight beam cone */}
            {radar && (() => {
              const px = toMapX(radar.playerX);
              const py = toMapY(radar.playerZ);
              const deg = (-radar.playerYaw * 180) / Math.PI;
              return (
                <g transform={`translate(${px.toFixed(1)}, ${py.toFixed(1)}) rotate(${deg.toFixed(1)})`}>
                  <polygon points="-2.5,2 2.5,2 13,26 -13,26" fill="url(#mapHeadlightCone)" />
                  <polygon
                    points="0,6.5 -4.6,-4.6 0,-2.2 4.6,-4.6"
                    fill="#ffffff"
                    stroke="#0ea5e9"
                    strokeWidth={1.6}
                  />
                </g>
              );
            })()}
          </svg>
        </div>

        {/* Landmark & Suburb Sidebar */}
        <div className="flex-1 p-5 flex flex-col justify-between min-w-[260px] overflow-y-auto">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-white leading-none">
                  Greater KL
                </h2>
                <div className="text-xs text-slate-400 mt-1">Click any district to travel</div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 hover:bg-white/10 text-slate-300 cursor-pointer"
                aria-label="Close map"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onToggleBirdsEye();
              }}
              className="mt-3 w-full py-2 px-3 flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Switch to Live 3D Bird&apos;s Eye</span>
            </button>

            <div className="mt-3 flex flex-col divide-y divide-white/5">
              {LANDMARK_DESTINATIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    onTeleport(d.id);
                    onClose();
                  }}
                  className="py-2 px-1 flex items-center justify-between text-left hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">{d.name}</div>
                    <div className="text-[10px] text-slate-400">{d.district}</div>
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <TrainFront className="w-3 h-3" />
              <span>KL Transit Loops (Monorail &amp; LRT)</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {TRANSIT_LINES.map((line) => (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => {
                    onBoardTransit(line.id);
                    onClose();
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-200 bg-white/5 hover:bg-white/15 border border-white/10 cursor-pointer"
                >
                  <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: line.color }} />
                  <span className="truncate">
                    {line.name} · {line.id === 'lrt_kl' ? '4 Trains (6-Car)' : '6 Trains (2-Car)'}
                  </span>
                </button>
              ))}
            </div>
            <div className="text-[10px] text-slate-400 leading-relaxed">
              Click any green Monorail or blue LRT station dot to board immediately. Green zones mark Taman-Taman Perumahan; amber lines show highways.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
