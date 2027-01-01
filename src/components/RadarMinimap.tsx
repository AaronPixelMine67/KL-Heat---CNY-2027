import { useEffect, useRef } from 'react';
import {
  CHINESE_KAMPUNG_BOUNDS,
  ENTERABLE_PORTALS,
  EXCHANGE_106_POS,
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
  KL_TOWER_POS,
  KUEN_CHENG_POS,
  LOT_10_POS,
  MASJID_JAMEK_POS,
  MERDEKA_118_POS,
  PAVILION_KL_POS,
  PETRONAS_POS,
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
import type { RadarSnapshot } from '../game/types';

interface RadarMinimapProps {
  radarRef: React.MutableRefObject<RadarSnapshot | null>;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  district: string;
  hpBarRef?: React.RefObject<HTMLDivElement | null>;
  armorBarRef?: React.RefObject<HTMLDivElement | null>;
  posRef?: React.RefObject<HTMLSpanElement | null>;
}

export function RadarMinimap({
  radarRef,
  health,
  maxHealth,
  armor,
  maxArmor,
  district,
  hpBarRef,
  armorBarRef,
  posRef,
}: RadarMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let lastDraw = 0;
    const size = 156;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - lastDraw < 66) return;
      lastDraw = now;
      const canvas = canvasRef.current;
      const data = radarRef.current;
      if (canvas && data) {
        if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
          canvas.width = size * dpr;
          canvas.height = size * dpr;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          const cx = size / 2;
          const cy = size / 2;
          const r = size / 2 - 4;
          const scale = 0.42; // zoomed out for expanded Greater KL grid + Taman suburbs

          ctx.clearRect(0, 0, size, size);

          // Circular radar clip
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fillStyle = data.wantedLevel > 0 && Math.floor(performance.now() / 360) % 2 === 0
            ? 'rgba(26, 18, 28, 0.9)'
            : 'rgba(14, 18, 24, 0.88)';
          ctx.fill();
          ctx.clip();

          // Rotate map so player camera forward points UP on radar
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(data.cameraYaw - Math.PI);
          ctx.translate(-data.playerX * scale, -data.playerZ * scale);

          // Taman-Taman Perumahan residential zones
          TAMAN_SUBURBS.forEach((t) => {
            ctx.fillStyle = 'rgba(34, 84, 52, 0.72)';
            ctx.fillRect(
              (t.centerX - t.width * 0.5) * scale,
              (t.centerZ - t.depth * 0.5) * scale,
              t.width * scale,
              t.depth * scale,
            );
            ctx.strokeStyle = 'rgba(134, 239, 172, 0.4)';
            ctx.lineWidth = 0.8;
            ctx.strokeRect(
              (t.centerX - t.width * 0.5) * scale,
              (t.centerZ - t.depth * 0.5) * scale,
              t.width * scale,
              t.depth * scale,
            );
          });

          // KLCC Park grass patch
          ctx.fillStyle = '#264d2b';
          ctx.fillRect(
            KLCC_PARK_BOUNDS.minX * scale,
            KLCC_PARK_BOUNDS.minZ * scale,
            (KLCC_PARK_BOUNDS.maxX - KLCC_PARK_BOUNDS.minX) * scale,
            (KLCC_PARK_BOUNDS.maxZ - KLCC_PARK_BOUNDS.minZ) * scale,
          );

          // KLCC Lake
          ctx.fillStyle = '#1b6e82';
          ctx.fillRect(
            KLCC_LAKE_BOUNDS.minX * scale,
            KLCC_LAKE_BOUNDS.minZ * scale,
            (KLCC_LAKE_BOUNDS.maxX - KLCC_LAKE_BOUNDS.minX) * scale,
            (KLCC_LAKE_BOUNDS.maxZ - KLCC_LAKE_BOUNDS.minZ) * scale,
          );

          // River of Life Confluence: Sungai Klang, Sungai Gombak, South Riverwalk & Masjid Jamek
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(
            (KL_RIVER_KLANG_X - KL_RIVER_KLANG_HALF_W) * scale,
            -WORLD_HALF_SIZE * scale,
            KL_RIVER_KLANG_HALF_W * 2 * scale,
            WORLD_HALF_SIZE * 2 * scale,
          );
          ctx.fillRect(
            -WORLD_HALF_SIZE * scale,
            (KL_RIVER_GOMBAK_Z - KL_RIVER_GOMBAK_HALF_W) * scale,
            (KL_RIVER_KLANG_X + WORLD_HALF_SIZE) * scale,
            KL_RIVER_GOMBAK_HALF_W * 2 * scale,
          );
          ctx.fillRect(
            KL_RIVER_KLANG_X * scale,
            (KL_RIVER_SOUTH_Z - KL_RIVER_SOUTH_HALF_W) * scale,
            (WORLD_HALF_SIZE - KL_RIVER_KLANG_X) * scale,
            KL_RIVER_SOUTH_HALF_W * 2 * scale,
          );
          ctx.fillStyle = '#0ea5e9';
          ctx.fillRect((MASJID_JAMEK_POS.x - 26) * scale, (MASJID_JAMEK_POS.z - 26) * scale, 52 * scale, 52 * scale);
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect((MASJID_JAMEK_POS.x - 14) * scale, (MASJID_JAMEK_POS.z - 14) * scale, 28 * scale, 28 * scale);

          // KL Football Field (NYE 2027 Countdown)
          ctx.fillStyle = '#15803d';
          ctx.fillRect(
            KL_FIELD_BOUNDS.minX * scale,
            KL_FIELD_BOUNDS.minZ * scale,
            (KL_FIELD_BOUNDS.maxX - KL_FIELD_BOUNDS.minX) * scale,
            (KL_FIELD_BOUNDS.maxZ - KL_FIELD_BOUNDS.minZ) * scale,
          );
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 0.9;
          ctx.strokeRect(
            KL_FIELD_BOUNDS.minX * scale,
            KL_FIELD_BOUNDS.minZ * scale,
            (KL_FIELD_BOUNDS.maxX - KL_FIELD_BOUNDS.minX) * scale,
            (KL_FIELD_BOUNDS.maxZ - KL_FIELD_BOUNDS.minZ) * scale,
          );

          // Kuen Cheng High School (吉隆坡坤成中学) campus footprint
          ctx.fillStyle = '#1e3a8a';
          ctx.fillRect((KUEN_CHENG_POS.x - 23) * scale, (KUEN_CHENG_POS.z - 23) * scale, 46 * scale, 46 * scale);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 0.9;
          ctx.strokeRect((KUEN_CHENG_POS.x - 23) * scale, (KUEN_CHENG_POS.z - 23) * scale, 46 * scale, 46 * scale);

          // Road network ending flush into completed outer Ring Road (±600)
          ctx.fillStyle = '#3b424c';
          ROAD_COORDS_X.forEach((rx) => {
            ctx.fillRect((rx - ROAD_WIDTH * 0.5) * scale, -RING_ROAD_COORD * scale, ROAD_WIDTH * scale, RING_ROAD_COORD * 2 * scale);
          });
          ROAD_COORDS_Z.forEach((rz) => {
            ctx.fillRect(-RING_ROAD_COORD * scale, (rz - ROAD_WIDTH * 0.5) * scale, RING_ROAD_COORD * 2 * scale, ROAD_WIDTH * scale);
          });
          ctx.strokeStyle = '#4b5563';
          ctx.lineWidth = ROAD_WIDTH * scale;
          ctx.strokeRect(-RING_ROAD_COORD * scale, -RING_ROAD_COORD * scale, RING_ROAD_COORD * 2 * scale, RING_ROAD_COORD * 2 * scale);
          ctx.fillRect(RING_ROAD_COORD * scale, -ROAD_WIDTH * 0.5 * scale, (OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale, ROAD_WIDTH * scale);
          ctx.fillRect(-OUTBOUND_ROAD_END * scale, -ROAD_WIDTH * 0.5 * scale, (OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale, ROAD_WIDTH * scale);
          ctx.fillRect(-ROAD_WIDTH * 0.5 * scale, RING_ROAD_COORD * scale, ROAD_WIDTH * scale, (OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale);
          ctx.fillRect((-300 - ROAD_WIDTH * 0.5) * scale, -OUTBOUND_ROAD_END * scale, ROAD_WIDTH * scale, (OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale);

          // Chinese Kampung (CNY Edition) village footprint drawn over split roads
          ctx.fillStyle = 'rgba(153, 27, 27, 0.88)';
          ctx.fillRect(
            CHINESE_KAMPUNG_BOUNDS.minX * scale,
            CHINESE_KAMPUNG_BOUNDS.minZ * scale,
            (CHINESE_KAMPUNG_BOUNDS.maxX - CHINESE_KAMPUNG_BOUNDS.minX) * scale,
            (CHINESE_KAMPUNG_BOUNDS.maxZ - CHINESE_KAMPUNG_BOUNDS.minZ) * scale,
          );
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.0;
          ctx.strokeRect(
            CHINESE_KAMPUNG_BOUNDS.minX * scale,
            CHINESE_KAMPUNG_BOUNDS.minZ * scale,
            (CHINESE_KAMPUNG_BOUNDS.maxX - CHINESE_KAMPUNG_BOUNDS.minX) * scale,
            (CHINESE_KAMPUNG_BOUNDS.maxZ - CHINESE_KAMPUNG_BOUNDS.minZ) * scale,
          );
          // Narrow village cross lanes
          ctx.fillStyle = '#383b40';
          ctx.fillRect(
            CHINESE_KAMPUNG_BOUNDS.minX * scale,
            (120 - 3.4) * scale,
            (CHINESE_KAMPUNG_BOUNDS.maxX - CHINESE_KAMPUNG_BOUNDS.minX) * scale,
            6.8 * scale,
          );
          ctx.fillRect(
            (480 - 2.8) * scale,
            CHINESE_KAMPUNG_BOUNDS.minZ * scale,
            5.6 * scale,
            (CHINESE_KAMPUNG_BOUNDS.maxZ - CHINESE_KAMPUNG_BOUNDS.minZ) * scale,
          );

          // Warm amber streetlamp pools along central boulevard & cross avenues (lightweight, culled)
          const drawLampDot = (lx: number, lz: number) => {
            if (Math.abs(lx - data.playerX) > 250 || Math.abs(lz - data.playerZ) > 250) return;
            const px = lx * scale;
            const pz = lz * scale;
            ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
            ctx.beginPath();
            ctx.arc(px, pz, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef3c7';
            ctx.beginPath();
            ctx.arc(px, pz, 0.9, 0, Math.PI * 2);
            ctx.fill();
          };
          const lampOffset = ROAD_WIDTH * 0.5 + 2.2;
          for (let z = -50; z <= 108; z += 24) {
            drawLampDot(-lampOffset, z);
            drawLampDot(lampOffset, z);
          }
          for (let x = -110; x <= 110; x += 28) {
            if (Math.abs(x) < 12) continue;
            drawLampDot(x, 60 - 6.2);
            drawLampDot(x, 60 + 6.2);
            drawLampDot(x, -6.2);
            drawLampDot(x, 6.2);
          }

          // Elevated Highways (gold-amber lines)
          ctx.fillStyle = 'rgba(202, 138, 4, 0.78)';
          HIGHWAY_SEGMENTS.forEach((h) => {
            if (h.axis === 'x') {
              ctx.fillRect(h.min * scale, (h.coord - h.width * 0.45) * scale, (h.max - h.min) * scale, h.width * 0.9 * scale);
            } else {
              ctx.fillRect((h.coord - h.width * 0.45) * scale, h.min * scale, h.width * 0.9 * scale, (h.max - h.min) * scale);
            }
          });

          // Elevated Transit Loops: Monorail KL (lime) & LRT KL 6-Car Outer Loop (blue)
          TRANSIT_LINES.forEach((line) => {
            ctx.save();
            ctx.strokeStyle = line.color;
            ctx.lineWidth = line.id === 'lrt_kl' ? 2.2 : 1.9;
            ctx.beginPath();
            const samples = 110;
            for (let i = 0; i <= samples; i++) {
              const p = getTransitLoopPoint(line.id, i / samples);
              if (i === 0) ctx.moveTo(p.x * scale, p.z * scale);
              else ctx.lineTo(p.x * scale, p.z * scale);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();

            line.stations.forEach((st) => {
              const sx = st.x * scale;
              const sz = st.z * scale;
              ctx.fillStyle = line.color;
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.arc(sx, sz, 2.3, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            });
          });

          // Buildings (distance-culled to radar viewport so 550+ city blocks stay silky smooth)
          const bCull = 275;
          for (let bi = 0; bi < data.buildings.length; bi++) {
            const b = data.buildings[bi];
            const dxB = Math.abs(b.x - data.playerX);
            const dzB = Math.abs(b.z - data.playerZ);
            if (dxB > bCull + b.w * 0.5 || dzB > bCull + b.d * 0.5) continue;
            if (b.state === 'destroyed') {
              ctx.fillStyle = 'rgba(153, 27, 27, 0.75)';
              ctx.strokeStyle = 'rgba(252, 165, 165, 0.65)';
            } else if (b.state === 'damaged') {
              ctx.fillStyle = 'rgba(217, 119, 6, 0.85)';
              ctx.strokeStyle = 'rgba(252, 211, 77, 0.7)';
            } else if (b.landmark) {
              ctx.fillStyle = 'rgba(59, 82, 107, 0.82)';
              ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
            } else {
              ctx.fillStyle = 'rgba(100, 116, 139, 0.78)';
              ctx.strokeStyle = 'rgba(203, 213, 225, 0.52)';
            }
            const bx = (b.x - b.w * 0.5) * scale;
            const bz = (b.z - b.d * 0.5) * scale;
            const bw = b.w * scale;
            const bd = b.d * scale;
            ctx.fillRect(bx, bz, bw, bd);
            if (b.landmark || b.state !== 'intact' || (dxB < 175 && dzB < 175)) {
              ctx.lineWidth = b.landmark ? 0.9 : 0.55;
              ctx.strokeRect(bx, bz, bw, bd);
            }
          }

          // Enterable Malls & Skydeck doorway markers
          ENTERABLE_PORTALS.forEach((p) => {
            ctx.fillStyle = p.accent;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.rect(p.doorX * scale - 2.6, p.doorZ * scale - 2.6, 5.2, 5.2);
            ctx.fill();
            ctx.stroke();
          });

          // Iconic Landmark Dots
          const drawDot = (lx: number, lz: number, color: string, rad = 3.2) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(lx * scale, lz * scale, rad, 0, Math.PI * 2);
            ctx.fill();
          };
          drawDot(PETRONAS_POS.x - 10, PETRONAS_POS.z, '#38bdf8', 3.0);
          drawDot(PETRONAS_POS.x + 10, PETRONAS_POS.z, '#38bdf8', 3.0);
          drawDot(KL_TOWER_POS.x, KL_TOWER_POS.z, '#fbbf24', 3.2);
          drawDot(MERDEKA_118_POS.x, MERDEKA_118_POS.z, '#a78bfa', 3.4);
          drawDot(EXCHANGE_106_POS.x, EXCHANGE_106_POS.z, '#60a5fa', 3.3);
          drawDot(PAVILION_KL_POS.x, PAVILION_KL_POS.z, '#f59e0b', 2.8);
          drawDot(LOT_10_POS.x, LOT_10_POS.z, '#22c55e', 2.7);

          // Entity blips (vehicles include soft forward headlight beam cones)
          const flashPolice = Math.floor(performance.now() / 190) % 2 === 0;
          data.blips.forEach((blip) => {
            const bx = blip.x * scale;
            const bz = blip.z * scale;
            if (blip.kind === 'police' || blip.kind === 'car') {
              ctx.save();
              ctx.translate(bx, bz);
              ctx.rotate(-blip.heading);
              const beamGrad = ctx.createLinearGradient(0, 1, 0, 9.5);
              beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.58)');
              beamGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
              ctx.fillStyle = beamGrad;
              ctx.beginPath();
              ctx.moveTo(-1.3, 1.5);
              ctx.lineTo(1.3, 1.5);
              ctx.lineTo(4.2, 9.5);
              ctx.lineTo(-4.2, 9.5);
              ctx.closePath();
              ctx.fill();
              if (blip.kind === 'police') {
                ctx.fillStyle = flashPolice ? '#ef4444' : '#3b82f6';
                ctx.fillRect(-1.9, -2.8, 3.8, 5.6);
              } else {
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(-1.4, -2.1, 2.8, 4.2);
              }
              ctx.restore();
            } else if (blip.kind === 'officer') {
              ctx.fillStyle = flashPolice ? '#f87171' : '#60a5fa';
              ctx.fillRect(bx - 2.0, bz - 2.0, 4.0, 4.0);
            } else {
              ctx.fillStyle = 'rgba(226, 232, 240, 0.5)';
              ctx.beginPath();
              ctx.arc(bx, bz, 1.2, 0, Math.PI * 2);
              ctx.fill();
            }
          });

          // Pulsing Golden Mission Target Diamond
          if (data.missionTarget) {
            const mx = data.missionTarget.x * scale;
            const mz = data.missionTarget.z * scale;
            const pulse = 5.5 + Math.sin(performance.now() * 0.008) * 1.6;
            ctx.fillStyle = '#fbbf24';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(mx, mz - pulse);
            ctx.lineTo(mx + pulse, mz);
            ctx.lineTo(mx, mz + pulse);
            ctx.lineTo(mx - pulse, mz);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          // Player headlight beam cone & directional arrow drawn in world space so heading stays true!
          ctx.save();
          ctx.translate(data.playerX * scale, data.playerZ * scale);
          ctx.rotate(-data.playerYaw);
          const pBeam = ctx.createLinearGradient(0, 2, 0, 28);
          pBeam.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
          pBeam.addColorStop(0.55, 'rgba(253, 224, 71, 0.28)');
          pBeam.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = pBeam;
          ctx.beginPath();
          ctx.moveTo(-2.4, 2);
          ctx.lineTo(2.4, 2);
          ctx.lineTo(13, 28);
          ctx.lineTo(-13, 28);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, 6.5);
          ctx.lineTo(-5, -5.5);
          ctx.lineTo(0, -2.8);
          ctx.lineTo(5, -5.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.restore();

          // Outer radar bezel ring
          ctx.restore();
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.lineWidth = data.wantedLevel > 0 ? 2.5 : 2;
          ctx.strokeStyle = data.wantedLevel > 0
            ? (Math.floor(performance.now() / 320) % 2 === 0 ? 'rgba(239, 68, 68, 0.85)' : 'rgba(59, 130, 246, 0.85)')
            : 'rgba(255, 255, 255, 0.25)';
          ctx.stroke();
          ctx.restore();
        }
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [radarRef]);

  const hpPct = Math.max(0, Math.min(100, (health / maxHealth) * 100));
  const armorPct = Math.max(0, Math.min(100, (armor / maxArmor) * 100));

  return (
    <div className="flex flex-col items-start gap-2 pointer-events-none">
      <div className="relative">
        <canvas ref={canvasRef} style={{ width: 156, height: 156 }} className="block" />
        <div
          className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] font-medium tracking-wide text-slate-200 whitespace-nowrap px-2 py-0.5 rounded max-w-[144px] truncate"
          style={{ backgroundColor: 'rgba(10, 14, 20, 0.85)' }}
        >
          {district}
        </div>
      </div>

      {/* Health & Armor bars (updated directly via DOM refs) */}
      <div className="w-[156px] flex flex-col gap-1">
        <div className="h-[6px] w-full overflow-hidden rounded-[2px]" style={{ backgroundColor: 'rgba(10, 14, 20, 0.8)' }}>
          <div
            ref={hpBarRef}
            className="h-full"
            style={{
              width: `${hpPct}%`,
              backgroundColor: hpPct > 30 ? '#22c55e' : '#ef4444',
            }}
          />
        </div>
        <div className="h-[4px] w-full overflow-hidden rounded-[2px]" style={{ backgroundColor: 'rgba(10, 14, 20, 0.8)' }}>
          <div
            ref={armorBarRef}
            className="h-full"
            style={{ width: `${armorPct}%`, backgroundColor: '#38bdf8' }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-300/80 px-0.5">
          <span>POS</span>
          <span ref={posRef}>0, 18</span>
        </div>
      </div>
    </div>
  );
}
