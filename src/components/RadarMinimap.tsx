import { useEffect, useRef, useState } from 'react';
import {
  CHINESE_KAMPUNG_BOUNDS,
  CHINESE_KAMPUNG_POS,
  ENTERABLE_PORTALS,
  EXCHANGE_106_POS,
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
  KL_TOWER_POS,
  KUEN_CHENG_POS,
  LOT_10_POS,
  MASJID_JAMEK_POS,
  MERDEKA_118_POS,
  PAVILION_KL_POS,
  PETRONAS_POS,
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
  const [zoomIdx, setZoomIdx] = useState(0); // 0=Street, 1=District, 2=Corridor, 3=Full KL->Raub
  const ZOOM_SCALES = [0.42, 0.19, 0.085, 0.0285];
  const regionView = zoomIdx === 3;

  useEffect(() => {
    let raf = 0;
    let lastDraw = 0;
    const size = 156;
    const dpr = 1;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - lastDraw < 88) return;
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
          const scale = ZOOM_SCALES[zoomIdx];

          ctx.clearRect(0, 0, size, size);

          // Circular radar clip
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fillStyle = data.wantedLevel > 0 && Math.floor(performance.now() / 360) % 2 === 0
            ? 'rgba(26, 18, 28, 0.9)'
            : 'rgba(14, 18, 24, 0.88)';
          ctx.fill();
          ctx.clip();

          // Regional Full-Route Overview (KL left -> E8 Karak Highway -> Route 8 -> Full Bandar Raub & CNY Kampung right)
          ctx.save();
          if (regionView) {
            const wScale = (size - 14) / 5120; // x: -720..4400
            ctx.translate(cx, cy);
            ctx.translate(-1840 * wScale, 0);
            ctx.fillStyle = 'rgba(20, 48, 34, 0.62)';
            ctx.fillRect(608 * wScale, -1600 * wScale, 3900 * wScale, 3200 * wScale);
            // Subtle topographic hill contours along the E8 mountain ridge
            ctx.save();
            ctx.strokeStyle = 'rgba(110, 231, 183, 0.14)';
            ctx.lineWidth = 0.7;
            for (const [hx, hz, rx, rz] of [
              [1480, -390, 380, 180],
              [2290, -420, 430, 200],
              [2470, 375, 360, 175],
              [2980, -420, 310, 155],
            ]) {
              for (const k of [1, 0.62]) {
                ctx.beginPath();
                ctx.ellipse(hx * wScale, hz * wScale, rx * k * wScale, rz * k * wScale, 0, 0, Math.PI * 2);
                ctx.stroke();
              }
            }
            // Selangor / Pahang dashed border
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = 'rgba(74, 222, 128, 0.45)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(608 * wScale, -1400 * wScale);
            ctx.lineTo(608 * wScale, 1400 * wScale);
            ctx.stroke();
            ctx.restore();
            ctx.fillStyle = 'rgba(51, 65, 85, 0.88)';
            ctx.fillRect(-600 * wScale, -600 * wScale, 1200 * wScale, 1200 * wScale);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.0;
            ctx.strokeRect(-600 * wScale, -600 * wScale, 1200 * wScale, 1200 * wScale);

            // E8 Karak Highway sweeping S-curve ribbon
            ctx.beginPath();
            KARAK_HIGHWAY_PTS.forEach(([px, pz], idx) => {
              if (idx === 0) ctx.moveTo(px * wScale, pz * wScale);
              else ctx.lineTo(px * wScale, pz * wScale);
            });
            ctx.strokeStyle = '#16a34a';
            ctx.lineWidth = 3.8;
            ctx.stroke();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1.1;
            ctx.stroke();

            // Federal Route 8 trunk road
            ctx.beginPath();
            RAUB_RURAL_ROAD_PTS.forEach(([px, pz], idx) => {
              if (idx === 0) ctx.moveTo(px * wScale, pz * wScale);
              else ctx.lineTo(px * wScale, pz * wScale);
            });
            ctx.strokeStyle = '#a3e635';
            ctx.lineWidth = 1.8;
            ctx.stroke();

            // Expanded multi-block Bandar Raub Town grid (not a single tiny square!)
            ctx.fillStyle = '#334155';
            ctx.fillRect(
              RAUB_TOWN_BOUNDS.minX * wScale,
              RAUB_TOWN_BOUNDS.minZ * wScale,
              (RAUB_TOWN_BOUNDS.maxX - RAUB_TOWN_BOUNDS.minX) * wScale,
              (RAUB_TOWN_BOUNDS.maxZ - RAUB_TOWN_BOUNDS.minZ) * wScale,
            );
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 0.85;
            ctx.strokeRect(
              RAUB_TOWN_BOUNDS.minX * wScale,
              RAUB_TOWN_BOUNDS.minZ * wScale,
              (RAUB_TOWN_BOUNDS.maxX - RAUB_TOWN_BOUNDS.minX) * wScale,
              (RAUB_TOWN_BOUNDS.maxZ - RAUB_TOWN_BOUNDS.minZ) * wScale,
            );
            // CNY Kampung Baru east residential zone
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(
              CHINESE_KAMPUNG_BOUNDS.minX * wScale,
              CHINESE_KAMPUNG_BOUNDS.minZ * wScale,
              (CHINESE_KAMPUNG_BOUNDS.maxX - CHINESE_KAMPUNG_BOUNDS.minX) * wScale,
              (CHINESE_KAMPUNG_BOUNDS.maxZ - CHINESE_KAMPUNG_BOUNDS.minZ) * wScale,
            );
            // Landmark dots along E8 -> Route 8 -> Raub
            KARAK_LANDMARKS.forEach((lm) => {
              ctx.fillStyle = lm.color;
              ctx.beginPath();
              ctx.arc(lm.x * wScale, lm.z * wScale, 2.0, 0, Math.PI * 2);
              ctx.fill();
            });
            // Clean non-overlapping zone labels
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 7.5px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('KL', 0, -760 * wScale);
            ctx.fillStyle = '#4ade80';
            ctx.fillText('E8 KARAK', 1900 * wScale, -520 * wScale);
            ctx.fillStyle = '#a3e635';
            ctx.fillText('FT8', 3500 * wScale, 520 * wScale);
            ctx.fillStyle = '#fde047';
            ctx.fillText('RAUB', 4070 * wScale, -520 * wScale);

            // Player dot in corridor view
            ctx.fillStyle = '#38bdf8';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(data.playerX * wScale, data.playerZ * wScale, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            ctx.restore();
            ctx.save();
            ctx.scale(dpr, dpr);
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
            ctx.stroke();
            ctx.restore();
            return;
          }

          // Rotate map so player camera forward points UP on radar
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
          ctx.fillRect(-OUTBOUND_ROAD_END * scale, -ROAD_WIDTH * 0.5 * scale, (OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale, ROAD_WIDTH * scale);
          ctx.fillRect(-ROAD_WIDTH * 0.5 * scale, RING_ROAD_COORD * scale, ROAD_WIDTH * scale, (OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale);
          ctx.fillRect((-300 - ROAD_WIDTH * 0.5) * scale, -OUTBOUND_ROAD_END * scale, ROAD_WIDTH * scale, (OUTBOUND_ROAD_END - RING_ROAD_COORD) * scale);

          // E8 Karak Highway -> Bentong -> Rural Road -> Raub (CNY Kampung) in Pahang (separate east zone!)
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          KARAK_HIGHWAY_PTS.forEach(([px, pz], idx) => {
            if (idx === 0) ctx.moveTo(px * scale, pz * scale);
            else ctx.lineTo(px * scale, pz * scale);
          });
          ctx.strokeStyle = '#16a34a';
          ctx.lineWidth = 20 * scale;
          ctx.stroke();
          ctx.strokeStyle = '#374151';
          ctx.lineWidth = 14 * scale;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.lineWidth = 1 * scale;
          ctx.setLineDash([4 * scale, 4 * scale]);
          ctx.stroke();
          ctx.setLineDash([]);
          // Rural two-lane road into Raub
          ctx.beginPath();
          RAUB_RURAL_ROAD_PTS.forEach(([px, pz], idx) => {
            if (idx === 0) ctx.moveTo(px * scale, pz * scale);
            else ctx.lineTo(px * scale, pz * scale);
          });
          ctx.strokeStyle = '#4b5563';
          ctx.lineWidth = 7 * scale;
          ctx.stroke();
          ctx.restore();

          // Ordered Karak E8 Landmark Dots
          KARAK_LANDMARKS.forEach((lm) => {
            ctx.fillStyle = lm.color;
            ctx.beginPath();
            ctx.arc(lm.x * scale, lm.z * scale, 3.2, 0, Math.PI * 2);
            ctx.fill();
          });

          // Full Bandar Raub Town Centre (multi-block grid, roundabout, elevated temple) + CNY Kampung Baru
          ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
          ctx.fillRect(
            RAUB_TOWN_BOUNDS.minX * scale,
            RAUB_TOWN_BOUNDS.minZ * scale,
            (RAUB_TOWN_BOUNDS.maxX - RAUB_TOWN_BOUNDS.minX) * scale,
            (RAUB_TOWN_BOUNDS.maxZ - RAUB_TOWN_BOUNDS.minZ) * scale,
          );
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.0;
          ctx.strokeRect(
            RAUB_TOWN_BOUNDS.minX * scale,
            RAUB_TOWN_BOUNDS.minZ * scale,
            (RAUB_TOWN_BOUNDS.maxX - RAUB_TOWN_BOUNDS.minX) * scale,
            (RAUB_TOWN_BOUNDS.maxZ - RAUB_TOWN_BOUNDS.minZ) * scale,
          );
          // Raub Town main streets & cross avenues
          ctx.fillStyle = '#475569';
          ctx.fillRect(RAUB_TOWN_BOUNDS.minX * scale, -6 * scale, (4142 - RAUB_TOWN_BOUNDS.minX) * scale, 12 * scale);
          [-84, 84].forEach((rz) => {
            ctx.fillRect((RAUB_TOWN_BOUNDS.minX + 10) * scale, (rz - 5) * scale, (RAUB_TOWN_BOUNDS.maxX - RAUB_TOWN_BOUNDS.minX - 20) * scale, 10 * scale);
          });
          [3855, 3938, 4025, 4128].forEach((rx) => {
            ctx.fillRect((rx - 5) * scale, -162 * scale, 10 * scale, 324 * scale);
          });
          // Raub Clock Tower roundabout dot
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(RAUB_ROUNDABOUT_POS.x * scale, RAUB_ROUNDABOUT_POS.z * scale, Math.max(2.2, 9.5 * scale), 0, Math.PI * 2);
          ctx.fill();

          // Raub (CNY Kampung Baru) 20-house residential zone
          ctx.fillStyle = 'rgba(153, 27, 27, 0.88)';
          ctx.fillRect(
            CHINESE_KAMPUNG_BOUNDS.minX * scale,
            CHINESE_KAMPUNG_BOUNDS.minZ * scale,
            (CHINESE_KAMPUNG_BOUNDS.maxX - CHINESE_KAMPUNG_BOUNDS.minX) * scale,
            (CHINESE_KAMPUNG_BOUNDS.maxZ - CHINESE_KAMPUNG_BOUNDS.minZ) * scale,
          );
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 0.9;
          ctx.strokeRect(
            CHINESE_KAMPUNG_BOUNDS.minX * scale,
            CHINESE_KAMPUNG_BOUNDS.minZ * scale,
            (CHINESE_KAMPUNG_BOUNDS.maxX - CHINESE_KAMPUNG_BOUNDS.minX) * scale,
            (CHINESE_KAMPUNG_BOUNDS.maxZ - CHINESE_KAMPUNG_BOUNDS.minZ) * scale,
          );
          ctx.fillStyle = '#383b40';
          [-36, 0, 36].forEach((lz) => {
            ctx.fillRect(
              CHINESE_KAMPUNG_BOUNDS.minX * scale,
              (CHINESE_KAMPUNG_POS.z + lz - 3.4) * scale,
              (CHINESE_KAMPUNG_BOUNDS.maxX - CHINESE_KAMPUNG_BOUNDS.minX) * scale,
              6.8 * scale,
            );
          });
          [-68, 0, 66].forEach((lx) => {
            ctx.fillRect(
              (CHINESE_KAMPUNG_POS.x + lx - 2.8) * scale,
              CHINESE_KAMPUNG_BOUNDS.minZ * scale,
              5.6 * scale,
              (CHINESE_KAMPUNG_BOUNDS.maxZ - CHINESE_KAMPUNG_BOUNDS.minZ) * scale,
            );
          });
          // Elevated main corner Chinese Temple
          ctx.fillStyle = '#b45309';
          ctx.fillRect((RAUB_TEMPLE_POS.x - 20) * scale, (RAUB_TEMPLE_POS.z - 16) * scale, 40 * scale, 32 * scale);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 0.8;
          ctx.strokeRect((RAUB_TEMPLE_POS.x - 20) * scale, (RAUB_TEMPLE_POS.z - 16) * scale, 40 * scale, 32 * scale);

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
  }, [radarRef, zoomIdx, regionView]);

  const hpPct = Math.max(0, Math.min(100, (health / maxHealth) * 100));
  const armorPct = Math.max(0, Math.min(100, (armor / maxArmor) * 100));

  return (
    <div className="flex flex-col items-start gap-2 pointer-events-none">
      <div className="relative">
        <canvas ref={canvasRef} style={{ width: 156, height: 156 }} className="block" />
        <div className="pointer-events-auto absolute top-0.5 right-0.5 flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setZoomIdx((z) => Math.max(0, z - 1))}
            className="w-5 h-5 flex items-center justify-center text-[11px] font-bold rounded border border-white/25 text-slate-100 cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'rgba(10, 14, 20, 0.88)' }}
            disabled={zoomIdx === 0}
            title="Zoom In Minimap"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setZoomIdx((z) => Math.min(ZOOM_SCALES.length - 1, z + 1))}
            className="w-5 h-5 flex items-center justify-center text-[11px] font-bold rounded border border-white/25 text-slate-100 cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'rgba(10, 14, 20, 0.88)' }}
            disabled={zoomIdx === ZOOM_SCALES.length - 1}
            title="Zoom Out Minimap"
          >
            −
          </button>
        </div>
        <button
          type="button"
          onClick={() => setZoomIdx((z) => (z === 3 ? 0 : 3))}
          className="pointer-events-auto absolute top-0.5 left-0.5 text-[8.5px] font-bold tracking-wider px-1.5 py-0.5 rounded border border-emerald-400/50 text-emerald-200 cursor-pointer"
          style={{ backgroundColor: 'rgba(10, 20, 16, 0.88)' }}
          title="Toggle Full KL → E8 → Raub Overview"
        >
          {regionView ? 'STREET' : 'KL→RB'}
        </button>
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
