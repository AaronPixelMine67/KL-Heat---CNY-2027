import { useRef, useState } from 'react';
import { Eye, TrainFront, X } from 'lucide-react';
import {
  ALL_TRANSIT_STATIONS,
  CHINESE_KAMPUNG_BOUNDS,
  CHINESE_KAMPUNG_POS,
  ENTERABLE_PORTALS,
  HIGHWAY_SEGMENTS,
  KARAK_HIGHWAY_PTS,
  KARAK_LANDMARKS,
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
  RAUB_ROUNDABOUT_POS,
  RAUB_RURAL_ROAD_PTS,
  RAUB_TEMPLE_POS,
  RAUB_TOWN_BOUNDS,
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
  const mapW = 720;
  const mapH = 380;
  const worldMinX = -700;
  const worldMaxX = 4420;
  const worldMinZ = -700;
  const worldMaxZ = 700;
  const baseScale = mapW / (worldMaxX - worldMinX);
  const scale = baseScale;
  const toMapX = (wx: number) => (wx - worldMinX) * scale;
  const toMapY = (wz: number) => (wz - worldMinZ) * scale + 100;

  // Focus initial map view slightly zoomed-in on the player's active region (KL / Karak E8 / Bandar Raub)
  const getInitialRegionView = () => {
    const px = radar?.playerX ?? 0;
    if (px > 3680) {
      const z = 2.55;
      return {
        zoom: z,
        pan: {
          x: (mapW * 0.5 - toMapX(4040)) * z,
          y: (mapH * 0.5 - toMapY(0)) * z,
        },
      };
    }
    if (px > 608) {
      const z = 1.78;
      const focusX = Math.max(1320, Math.min(2880, px));
      return {
        zoom: z,
        pan: {
          x: (mapW * 0.5 - toMapX(focusX)) * z,
          y: (mapH * 0.5 - toMapY(-10)) * z,
        },
      };
    }
    const z = 2.4;
    return {
      zoom: z,
      pan: {
        x: (mapW * 0.5 - toMapX(0)) * z,
        y: (mapH * 0.5 - toMapY(0)) * z,
      },
    };
  };
  const initialViewRef = useRef<{ zoom: number; pan: { x: number; y: number } } | null>(null);
  if (!initialViewRef.current) initialViewRef.current = getInitialRegionView();
  const [zoom, setZoom] = useState(initialViewRef.current.zoom);
  const [pan, setPan] = useState(initialViewRef.current.pan);
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; px: number; py: number }>({
    active: false,
    sx: 0,
    sy: 0,
    px: 0,
    py: 0,
  });

  const applyZoom = (nextZoom: number) => {
    const clamped = Math.max(1, Math.min(5, nextZoom));
    if (clamped <= 1.02) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const prevZoom = zoom;
    setZoom(clamped);
    setPan((prev) => {
      if (clamped < prevZoom && prevZoom > 1.02) {
        const k = (clamped - 1) / (prevZoom - 1);
        return { x: prev.x * k, y: prev.y * k };
      }
      const ratio = clamped / prevZoom;
      return { x: prev.x * ratio, y: prev.y * ratio };
    });
  };

  const showDetailLabels = zoom >= 1.9;
  const vbW = mapW / zoom;
  const vbH = mapH / zoom;
  const vbX = (mapW - vbW) * 0.5 - pan.x / zoom;
  const vbY = (mapH - vbH) * 0.5 - pan.y / zoom;
  const size = mapH;

  // Deterministic subtle topographic contour ridges & jungle shading filling Pahang hills (avoiding E8 corridor clutter)
  const topoRidges = [
    // Titiwangsa / Genting Sempah ridge (north)
    { wx: 1480, wz: -395, rx: 410, rz: 195, rot: -10, rings: 5, label: '680m', peak: true },
    // Sempah south flank
    { wx: 1260, wz: 390, rx: 320, rz: 175, rot: 12, rings: 4, label: '', peak: false },
    // Genting Highlands main peak (north, tallest)
    { wx: 2290, wz: -430, rx: 470, rz: 225, rot: -6, rings: 6, label: '1,865m', peak: true },
    // Bukit Tinggi ridge (south-east of Genting turnoff)
    { wx: 2470, wz: 375, rx: 390, rz: 195, rot: -14, rings: 5, label: '420m', peak: true },
    // Karak / Bentong foothills (north)
    { wx: 2980, wz: -430, rx: 360, rz: 185, rot: 9, rings: 4, label: '', peak: false },
    // Bentong south knoll
    { wx: 3060, wz: 440, rx: 330, rz: 170, rot: -8, rings: 4, label: '', peak: false },
    // Federal Route 8 rolling hills (oil palm estates)
    { wx: 3520, wz: -380, rx: 280, rz: 150, rot: 14, rings: 3, label: '', peak: false },
    { wx: 3560, wz: 415, rx: 300, rz: 155, rot: -11, rings: 3, label: '', peak: false },
    // Foothills east of Titiwangsa border
    { wx: 890, wz: -420, rx: 240, rz: 145, rot: -18, rings: 3, label: '', peak: false },
    { wx: 860, wz: 425, rx: 230, rz: 135, rot: 16, rings: 3, label: '', peak: false },
  ];
  const makeOrganicContour = (cx: number, cy: number, rx: number, rz: number, seed: number) => {
    const segs = 28;
    let d = '';
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wobble = 1 + 0.08 * Math.sin(a * 3 + seed) + 0.05 * Math.cos(a * 5 - seed * 1.4);
      const px = cx + Math.cos(a) * rx * wobble;
      const py = cy + Math.sin(a) * rz * wobble;
      d += i === 0 ? `M${px.toFixed(1)},${py.toFixed(1)}` : `L${px.toFixed(1)},${py.toFixed(1)}`;
    }
    return `${d}Z`;
  };
  const canopyPatches: Array<{ cx: number; cy: number; r: number; o: number }> = [
    [760, -240, 14], [1040, -260, 18], [1160, 260, 16], [1560, 270, 20],
    [1760, -220, 15], [1920, 260, 17], [2130, -220, 16], [2680, -340, 19],
    [2760, 290, 17], [3260, -250, 14], [3360, 270, 15], [3720, -270, 12],
    [3760, 260, 13], [4280, -350, 18], [4290, 360, 17], [960, 280, 13],
  ].map(([wx, wz, r], idx) => ({
    cx: toMapX(wx),
    cy: toMapY(wz),
    r,
    o: idx % 2 === 0 ? 0.14 : 0.1,
  }));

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
      className="fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-auto"
      style={{ backgroundColor: 'rgba(6, 10, 16, 0.84)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[1060px] max-h-[92vh] border border-white/15 flex flex-col lg:flex-row overflow-hidden"
        style={{ backgroundColor: 'rgba(13, 18, 26, 0.97)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Interactive Pan & Zoom Regional SVG Map: KL City (left) -> E8 Karak Highway -> Route 8 -> Full Raub Town & CNY Kampung (right) */}
        <div
          className="relative bg-[#0f141d] shrink-0 flex items-center justify-center overflow-hidden select-none cursor-grab active:cursor-grabbing"
          onWheel={(e) => {
            e.preventDefault();
            applyZoom(zoom * (e.deltaY < 0 ? 1.25 : 0.8));
          }}
          onPointerDown={(e) => {
            dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            setPan({
              x: dragRef.current.px + (e.clientX - dragRef.current.sx),
              y: dragRef.current.py + (e.clientY - dragRef.current.sy),
            });
          }}
          onPointerUp={() => { dragRef.current.active = false; }}
          onPointerLeave={() => { dragRef.current.active = false; }}
        >
          <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); applyZoom(zoom * 1.35); }}
              className="px-2 py-1 text-xs font-bold bg-slate-900/90 hover:bg-slate-800 border border-white/20 text-white cursor-pointer"
            >
              +
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); applyZoom(zoom / 1.35); }}
              className="px-2 py-1 text-xs font-bold bg-slate-900/90 hover:bg-slate-800 border border-white/20 text-white cursor-pointer"
            >
              −
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setZoom(1); setPan({ x: 0, y: 0 }); }}
              className="px-2 py-1 text-[10px] font-semibold bg-slate-900/90 hover:bg-slate-800 border border-white/20 text-slate-200 cursor-pointer"
            >
              Fit
            </button>
          </div>
          <svg
            width={mapW}
            height={mapH}
            viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
            className="block max-w-full h-auto"
          >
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
              <radialGradient id="pahangHillShade" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#2f5d44" stopOpacity="0.34" />
                <stop offset="55%" stopColor="#1e402e" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#122119" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Regional background: KL basin left, Pahang jungle hills & Route 8 right (oversized for seamless panning) */}
            <rect x={-600} y={-400} width={mapW + 1200} height={mapH + 800} fill="#141a24" />
            <rect x={toMapX(608)} y={-400} width={1400} height={mapH + 800} fill="#112018" />

            {/* Subtle faint jungle canopy shading in Pahang valleys */}
            {canopyPatches.map((cp, i) => (
              <circle
                key={`canopy_${i}`}
                cx={cp.cx}
                cy={cp.cy}
                r={cp.r}
                fill="#2d5b41"
                opacity={cp.o}
              />
            ))}

            {/* Low-contrast topographic hill contour lines & soft elevation shading along the E8 corridor */}
            <g pointerEvents="none">
              {topoRidges.map((ridge, idx) => {
                const cx = toMapX(ridge.wx);
                const cy = toMapY(ridge.wz);
                const rxBase = ridge.rx * scale;
                const rzBase = ridge.rz * scale;
                return (
                  <g key={`topo_${idx}`} transform={`rotate(${ridge.rot} ${cx.toFixed(1)} ${cy.toFixed(1)})`}>
                    <ellipse cx={cx} cy={cy} rx={rxBase * 1.15} ry={rzBase * 1.15} fill="url(#pahangHillShade)" />
                    {Array.from({ length: ridge.rings }, (_, rIdx) => {
                      const frac = 1 - (rIdx / ridge.rings) * 0.78;
                      const isIndex = rIdx % 2 === 0;
                      return (
                        <path
                          key={`ring_${rIdx}`}
                          d={makeOrganicContour(cx, cy, rxBase * frac, rzBase * frac, idx * 2.1 + rIdx * 0.7)}
                          fill={rIdx === ridge.rings - 1 ? '#234733' : 'none'}
                          fillOpacity={rIdx === ridge.rings - 1 ? 0.2 : 0}
                          stroke={isIndex ? '#4b8665' : '#35664b'}
                          strokeWidth={isIndex ? 0.78 : 0.55}
                          strokeOpacity={0.18 + (rIdx / ridge.rings) * 0.14}
                          strokeDasharray={isIndex ? undefined : '2.5 2.5'}
                        />
                      );
                    })}
                    {ridge.peak && (
                      <g opacity={0.42}>
                        <polygon
                          points={`${cx.toFixed(1)},${(cy - 2.4).toFixed(1)} ${(cx - 2.2).toFixed(1)},${(cy + 1.5).toFixed(1)} ${(cx + 2.2).toFixed(1)},${(cy + 1.5).toFixed(1)}`}
                          fill="#6ee7b7"
                        />
                        <text
                          x={cx}
                          y={cy + 8.5}
                          fontSize="5.4"
                          fontWeight="600"
                          textAnchor="middle"
                          fill="#86efac"
                          letterSpacing="0.03em"
                        >
                          {ridge.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>

            {/* Selangor / Pahang State Border dashed line + neat rotated label */}
            <line
              x1={toMapX(608)}
              y1={14}
              x2={toMapX(608)}
              y2={mapH - 14}
              stroke="#4ade80"
              strokeWidth={1.05}
              strokeDasharray="4 4"
              strokeOpacity={0.5}
            />
            <text
              x={toMapX(608) + 8.5}
              y={292}
              transform={`rotate(-90 ${(toMapX(608) + 8.5).toFixed(1)} 292)`}
              fontSize="6.4"
              fontWeight="700"
              letterSpacing="0.09em"
              textAnchor="middle"
              fill="#86efac"
              opacity={0.78}
              style={{ paintOrder: 'stroke', stroke: '#0c1812', strokeWidth: 2.2 }}
            >
              SELANGOR / PAHANG BORDER
            </text>
            <text
              x={toMapX(-10)}
              y={46}
              fontSize="10"
              fontWeight="800"
              textAnchor="middle"
              fill="#e2e8f0"
              opacity={0.85}
            >
              KL CITY
            </text>
            <text
              x={toMapX(1980)}
              y={46}
              fontSize="10"
              fontWeight="800"
              textAnchor="middle"
              fill="#4ade80"
              opacity={0.9}
            >
              KARAK HIGHWAY (E8) · 3× SCALE
            </text>
            <text
              x={toMapX(3500)}
              y={46}
              fontSize="9"
              fontWeight="800"
              textAnchor="middle"
              fill="#a3e635"
              opacity={0.9}
            >
              ROUTE 8
            </text>
            <text
              x={toMapX(4070)}
              y={46}
              fontSize="10"
              fontWeight="800"
              textAnchor="middle"
              fill="#fde047"
              opacity={0.95}
            >
              BANDAR RAUB
            </text>
            {/* Reference unused size cleanly */}
            {void size}
            {void worldMaxZ}

            {/* Taman-Taman Perumahan residential zones (labels hidden when zoomed out to prevent overlap!) */}
            {TAMAN_SUBURBS.map((t) => (
              <g key={t.id}>
                <rect
                  x={toMapX(t.centerX - t.width * 0.5)}
                  y={toMapY(t.centerZ - t.depth * 0.5)}
                  width={t.width * scale}
                  height={t.depth * scale}
                  fill="#1f472e"
                  stroke="#34d399"
                  strokeWidth={0.7}
                  strokeOpacity={0.55}
                />
                {showDetailLabels && (
                  <text
                    x={toMapX(t.centerX)}
                    y={toMapY(t.centerZ - t.depth * 0.5) - 3}
                    fontSize="4.2"
                    fontWeight="700"
                    textAnchor="middle"
                    fill="#6ee7b7"
                    style={{ paintOrder: 'stroke', stroke: '#0b0e14', strokeWidth: 1.4 }}
                  >
                    {t.id.toUpperCase()}
                  </text>
                )}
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
            {/* Outbound Open-World Arterial Extensions (West/South/North — East is now E8 Karak Highway!) */}
            <rect x={toMapX(-OUTBOUND_ROAD_END)} y={toMapY(-ROAD_WIDTH * 0.5)} width={(OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale} height={ROAD_WIDTH * scale} fill="#334155" />
            <rect x={toMapX(-ROAD_WIDTH * 0.5)} y={toMapY(RING_ROAD_COORD)} width={ROAD_WIDTH * scale} height={(OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale} fill="#334155" />
            <rect x={toMapX(-300 - ROAD_WIDTH * 0.5)} y={toMapY(-OUTBOUND_ROAD_END)} width={ROAD_WIDTH * scale} height={(OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale} fill="#334155" />

            {/* Long-Distance E8 Karak Highway -> Bentong -> Rural Road -> Raub (CNY Kampung) in Pahang */}
            <g>
              {/* Soft green mountain corridor halo */}
              <polyline
                points={KARAK_HIGHWAY_PTS.map(([hx, hz]) => `${toMapX(hx).toFixed(1)},${toMapY(hz).toFixed(1)}`).join(' ')}
                fill="none"
                stroke="#15803d"
                strokeWidth={18}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.35}
              />
              <polyline
                points={KARAK_HIGHWAY_PTS.map(([hx, hz]) => `${toMapX(hx).toFixed(1)},${toMapY(hz).toFixed(1)}`).join(' ')}
                fill="none"
                stroke="#16a34a"
                strokeWidth={6.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={KARAK_HIGHWAY_PTS.map(([hx, hz]) => `${toMapX(hx).toFixed(1)},${toMapY(hz).toFixed(1)}`).join(' ')}
                fill="none"
                stroke="#374151"
                strokeWidth={3.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Rural two-lane connecting road (Bentong Exit -> Raub CNY Kampung) */}
              <polyline
                points={RAUB_RURAL_ROAD_PTS.map(([rx, rz]) => `${toMapX(rx).toFixed(1)},${toMapY(rz).toFixed(1)}`).join(' ')}
                fill="none"
                stroke="#94a3b8"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeDasharray="3 2"
              />
              {/* Multi-block Bandar Raub Town Centre + CNY Kampung Baru + Elevated Temple */}
              <rect
                x={toMapX(RAUB_TOWN_BOUNDS.minX)}
                y={toMapY(RAUB_TOWN_BOUNDS.minZ)}
                width={(RAUB_TOWN_BOUNDS.maxX - RAUB_TOWN_BOUNDS.minX) * scale}
                height={(RAUB_TOWN_BOUNDS.maxZ - RAUB_TOWN_BOUNDS.minZ) * scale}
                fill="#1e293b"
                stroke="#f59e0b"
                strokeWidth={1.3}
              />
              {/* Raub Main Street, North/South ring streets & Cross Avenues */}
              <line x1={toMapX(RAUB_TOWN_BOUNDS.minX)} y1={toMapY(0)} x2={toMapX(4142)} y2={toMapY(0)} stroke="#64748b" strokeWidth={1.8} />
              <line x1={toMapX(RAUB_TOWN_BOUNDS.minX + 10)} y1={toMapY(-84)} x2={toMapX(RAUB_TOWN_BOUNDS.maxX - 10)} y2={toMapY(-84)} stroke="#475569" strokeWidth={1.1} />
              <line x1={toMapX(RAUB_TOWN_BOUNDS.minX + 10)} y1={toMapY(84)} x2={toMapX(RAUB_TOWN_BOUNDS.maxX - 10)} y2={toMapY(84)} stroke="#475569" strokeWidth={1.1} />
              {[3855, 3938, 4025, 4128].map((rx) => (
                <line key={rx} x1={toMapX(rx)} y1={toMapY(-162)} x2={toMapX(rx)} y2={toMapY(162)} stroke="#475569" strokeWidth={1.0} />
              ))}
              {/* Clock Tower roundabout */}
              <circle cx={toMapX(RAUB_ROUNDABOUT_POS.x)} cy={toMapY(RAUB_ROUNDABOUT_POS.z)} r={2.6} fill="#f59e0b" stroke="#0b0e14" strokeWidth={0.7} />
              {/* CNY Kampung Baru 20-house residential block */}
              <rect
                x={toMapX(CHINESE_KAMPUNG_BOUNDS.minX)}
                y={toMapY(CHINESE_KAMPUNG_BOUNDS.minZ)}
                width={(CHINESE_KAMPUNG_BOUNDS.maxX - CHINESE_KAMPUNG_BOUNDS.minX) * scale}
                height={(CHINESE_KAMPUNG_BOUNDS.maxZ - CHINESE_KAMPUNG_BOUNDS.minZ) * scale}
                fill="#7f1d1d"
                stroke="#fbbf24"
                strokeWidth={1.1}
              />
              {/* Elevated corner plot Chinese Temple */}
              <rect
                x={toMapX(RAUB_TEMPLE_POS.x - 20)}
                y={toMapY(RAUB_TEMPLE_POS.z - 16)}
                width={40 * scale}
                height={32 * scale}
                fill="#b45309"
                stroke="#fde047"
                strokeWidth={0.85}
              />
              <text
                x={toMapX(CHINESE_KAMPUNG_POS.x)}
                y={toMapY(CHINESE_KAMPUNG_BOUNDS.minZ) - 5}
                fontSize="6.0"
                fontWeight="800"
                textAnchor="middle"
                fill="#fca5a5"
                style={{ paintOrder: 'stroke', stroke: '#0b0e14', strokeWidth: 1.8 }}
              >
                CNY KAMPUNG
              </text>
              {/* Ordered E8 -> Route 8 -> Raub Landmark Dots */}
              {KARAK_LANDMARKS.filter((lm) => lm.id !== 'raub_kampung').map((lm, idx) => (
                <g key={lm.id}>
                  <circle
                    cx={toMapX(lm.x)}
                    cy={toMapY(lm.z)}
                    r={3.5}
                    fill={lm.color}
                    stroke="#0b0e14"
                    strokeWidth={1.0}
                  />
                  <text
                    x={toMapX(lm.x)}
                    y={toMapY(lm.z) + (idx % 2 === 0 ? -10 : 14)}
                    fontSize="6.8"
                    fontWeight="700"
                    textAnchor="middle"
                    fill="#f8fafc"
                    style={{ paintOrder: 'stroke', stroke: '#0b0e14', strokeWidth: 2.0 }}
                  >
                    {lm.short}
                  </text>
                </g>
              ))}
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

            {/* Clickable Landmark Pins (auto-hide dense KL text labels when zoomed out so zero text overlaps!) */}
            {LANDMARK_DESTINATIONS.filter((d) => d.group !== 'taman').map((d) => {
              const isKarakPin = ['gombak_toll', 'sempah_rnr', 'sempah_tunnel', 'genting_turnoff', 'bentong_exit', 'route_8', 'raub_town', 'chinese_kampung', 'kampung_temple'].includes(d.id);
              return (
                <g
                  key={d.id}
                  onClick={() => {
                    onTeleport(d.id);
                    onClose();
                  }}
                  className="cursor-pointer"
                >
                  <title>{d.name} · {d.district}</title>
                  <circle cx={toMapX(d.x)} cy={toMapY(d.z)} r={isKarakPin ? 3.8 : showDetailLabels ? 2.6 : 2.1} fill={d.color} stroke="#0b0e14" strokeWidth={0.9} />
                  {!isKarakPin && showDetailLabels && (
                    <text
                      x={toMapX(d.x) + 4}
                      y={toMapY(d.z) + 1.5}
                      fontSize="4.1"
                      fontWeight="700"
                      fill="#f8fafc"
                      style={{ paintOrder: 'stroke', stroke: '#0b0e14', strokeWidth: 1.3 }}
                    >
                      {d.name}
                    </text>
                  )}
                </g>
              );
            })}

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
                  KL → Pahang
                </h2>
                <div className="text-xs text-slate-400 mt-1">Click any city, E8 stop, or Raub spot</div>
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
