import * as THREE from 'three';

let cachedGaugeStdTex: THREE.CanvasTexture | null = null;
let cachedGaugeSportTex: THREE.CanvasTexture | null = null;
let cachedNavTex: THREE.CanvasTexture | null = null;
let cachedNavCanvas: HTMLCanvasElement | null = null;
let cachedClimateTex: THREE.CanvasTexture | null = null;
let cachedShifterTex: THREE.CanvasTexture | null = null;

export interface CarRadioScreenState {
  trackLabel: string;
  trackIdx: number;
  totalTracks: number;
  freq: string;
  playing: boolean;
  muted: boolean;
}

let currentRadioState: CarRadioScreenState = {
  trackLabel: 'CNY Track 1',
  trackIdx: 0,
  totalTracks: 13,
  freq: '88.1',
  playing: false,
  muted: false,
};

export function getGaugeClusterTexture(sport = false): THREE.CanvasTexture {
  if (sport && cachedGaugeSportTex) return cachedGaugeSportTex;
  if (!sport && cachedGaugeStdTex) return cachedGaugeStdTex;

  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 224;
  const ctx = c.getContext('2d')!;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, 224);
  bgGrad.addColorStop(0, '#050911');
  bgGrad.addColorStop(1, '#0b1220');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 768, 224);

  const primary = sport ? '#f43f5e' : '#38bdf8';
  const secondary = sport ? '#fbbf24' : '#60a5fa';

  // Top hairline accent strip
  const topGrad = ctx.createLinearGradient(0, 0, 768, 0);
  topGrad.addColorStop(0, 'rgba(56,189,248,0)');
  topGrad.addColorStop(0.25, primary);
  topGrad.addColorStop(0.5, secondary);
  topGrad.addColorStop(0.75, primary);
  topGrad.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 768, 5);

  const drawDial = (
    cx: number,
    cy: number,
    r: number,
    label: string,
    maxVal: number,
    step: number,
    needleFrac: number,
    arcColor: string,
    redStart?: number,
    subVal?: string,
  ) => {
    const startA = Math.PI * 0.78;
    const endA = Math.PI * 2.22;
    const span = endA - startA;

    // Outer subtle glow ring
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.stroke();

    // Active progress arc
    ctx.strokeStyle = arcColor;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, startA + span * needleFrac);
    ctx.stroke();

    // Redline arc
    if (redStart !== undefined) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(cx, cy, r, startA + span * redStart, endA);
      ctx.stroke();
    }

    // Precision tick marks + numbers
    const ticks = Math.floor(maxVal / step);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= ticks; i++) {
      const f = i / ticks;
      const a = startA + span * f;
      const isRed = redStart !== undefined && f >= redStart;
      ctx.strokeStyle = isRed ? '#ef4444' : '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.stroke();

      if (i % (maxVal > 100 ? 2 : 1) === 0) {
        ctx.fillStyle = isRed ? '#fca5a5' : '#e2e8f0';
        ctx.font = '700 13px monospace';
        ctx.fillText(
          String(i * step),
          cx + Math.cos(a) * (r - 27),
          cy + Math.sin(a) * (r - 27),
        );
      }
    }

    // Needle
    const na = startA + span * needleFrac;
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(na) * 14, cy - Math.sin(na) * 14);
    ctx.lineTo(cx + Math.cos(na) * (r - 12), cy + Math.sin(na) * (r - 12));
    ctx.stroke();

    // Center cap
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 14px sans-serif';
    ctx.fillText(label, cx, cy + 36);
    if (subVal) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 22px monospace';
      ctx.fillText(subVal, cx, cy + 58);
    }
  };

  drawDial(150, 122, 76, 'RPM ×1000', 8, 1, 0.36, primary, 0.78);
  drawDial(618, 122, 76, 'KM/H', 260, 20, 0.31, secondary, undefined, '80');

  // Center digital MID display (gear, lane lines, clock, drive mode)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(284, 24, 200, 174);
  ctx.strokeStyle = 'rgba(148,163,184,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(284, 24, 200, 174);

  // Subtle lane-assist perspective road graphic
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(316, 176);
  ctx.lineTo(356, 112);
  ctx.moveTo(452, 176);
  ctx.lineTo(412, 112);
  ctx.stroke();
  // Mini car silhouette
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(369, 134, 30, 18);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(373, 137, 22, 7);

  ctx.textAlign = 'center';
  ctx.fillStyle = primary;
  ctx.font = '900 48px sans-serif';
  ctx.fillText(sport ? 'S+' : 'D', 384, 72);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 13px sans-serif';
  ctx.fillText('23:54  ·  28°C  ·  KLCC', 384, 42);

  // Left fuel & right coolant bars at bottom edges
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('E', 24, 206);
  ctx.fillText('F', 112, 206);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(36, 198, 72, 8);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(36, 198, 54, 8);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('C', 654, 206);
  ctx.fillText('H', 742, 206);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(660, 198, 70, 8);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(660, 198, 36, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  if (sport) cachedGaugeSportTex = tex;
  else cachedGaugeStdTex = tex;
  return tex;
}

function drawInfotainmentCanvas(c: HTMLCanvasElement, state: CarRadioScreenState): void {
  const ctx = c.getContext('2d')!;

  // Dark sleek CarPlay / Android Auto wallpaper
  ctx.fillStyle = '#0a1320';
  ctx.fillRect(0, 0, 512, 288);

  // Top status bar
  ctx.fillStyle = '#060c15';
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('23:54   5G   ● KL NAV', 14, 17);
  ctx.textAlign = 'right';
  ctx.fillText('28°C  •  BT', 498, 17);

  // Left 54%: Waze / KL Live Map card
  ctx.fillStyle = '#101d2e';
  ctx.fillRect(10, 34, 262, 202);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(172, 54, 62, 48);
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(96, 34, 14, 202);
  ctx.fillRect(10, 148, 102, 12);

  // Arterial road grid
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  for (let gx = 42; gx < 268; gx += 54) {
    ctx.beginPath();
    ctx.moveTo(gx, 34);
    ctx.lineTo(gx, 236);
    ctx.stroke();
  }
  for (let gy = 68; gy < 236; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(10, gy);
    ctx.lineTo(272, gy);
    ctx.stroke();
  }

  // Active glowing cyan route line to KLCC
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(68, 214);
  ctx.lineTo(68, 118);
  ctx.lineTo(140, 118);
  ctx.lineTo(204, 80);
  ctx.stroke();

  // Destination pin
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(204, 80, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KLCC · 4 min', 204, 62);

  // Player arrow chevron
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.moveTo(68, 198);
  ctx.lineTo(60, 216);
  ctx.lineTo(76, 216);
  ctx.closePath();
  ctx.fill();

  // Right card: LIVE IN-CAR KL CNY 2027 RADIO
  const radGrad = ctx.createLinearGradient(282, 34, 502, 186);
  radGrad.addColorStop(0, '#360c14');
  radGrad.addColorStop(1, '#180c1c');
  ctx.fillStyle = radGrad;
  ctx.fillRect(282, 34, 220, 146);
  ctx.strokeStyle = state.playing && !state.muted ? '#fbbf24' : '#7f1d1d';
  ctx.lineWidth = 2;
  ctx.strokeRect(282, 34, 220, 146);

  // Header badge
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(292, 44, 118, 20);
  ctx.fillStyle = '#fef3c7';
  ctx.font = '800 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('● KL CNY RADIO', 300, 58);

  // Status dot right
  ctx.textAlign = 'right';
  ctx.fillStyle = state.muted ? '#f87171' : state.playing ? '#4ade80' : '#fbbf24';
  ctx.font = '700 10px sans-serif';
  ctx.fillText(state.muted ? 'MUTED' : state.playing ? 'ON AIR' : 'PAUSED', 494, 58);

  // Large FM Frequency & Track Name
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 30px sans-serif';
  ctx.fillText(`FM ${state.freq}`, 294, 98);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 16px sans-serif';
  ctx.fillText(state.trackLabel, 294, 122);

  ctx.fillStyle = '#fca5a5';
  ctx.font = '600 11px sans-serif';
  ctx.fillText(`Track ${state.trackIdx + 1} / ${state.totalTracks}  ·  CNY 2027`, 294, 140);

  // Live equalizer bars on right side of radio card
  const barHeights = state.playing && !state.muted ? [18, 30, 22, 34, 24] : [6, 8, 6, 8, 6];
  barHeights.forEach((bh, i) => {
    ctx.fillStyle = state.playing && !state.muted ? (i % 2 === 0 ? '#fbbf24' : '#f43f5e') : '#475569';
    ctx.fillRect(452 + i * 9, 108 - bh, 6, bh);
  });

  // Track progress / preset indicator bar
  const frac = (state.trackIdx + 1) / Math.max(1, state.totalTracks);
  ctx.fillStyle = '#3b151e';
  ctx.fillRect(294, 152, 196, 6);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(294, 152, Math.max(14, Math.round(196 * frac)), 6);

  // Transport glyphs inside radio
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.playing ? '⏮    ⏸    ⏭' : '⏮    ▶    ⏭', 392, 174);

  // Lower right quick event banner
  ctx.fillStyle = '#112233';
  ctx.fillRect(282, 188, 220, 48);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('NYE 2027 · LIVE STAGE', 294, 209);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 11px sans-serif';
  ctx.fillText('KL Football Field · 7PM–2AM', 294, 226);

  // Bottom app dock
  ctx.fillStyle = '#050a12';
  ctx.fillRect(0, 246, 512, 42);
  const dockLabels = ['HOME', 'MAPS', 'RADIO', 'CALL', 'A/C'];
  ctx.textAlign = 'center';
  ctx.font = '700 12px sans-serif';
  dockLabels.forEach((lbl, i) => {
    const dx = 52 + i * 102;
    ctx.fillStyle = i === 2 ? '#dc2626' : '#1e293b';
    ctx.fillRect(dx - 32, 254, 64, 24);
    ctx.fillStyle = i === 2 ? '#fef3c7' : '#cbd5e1';
    ctx.fillText(lbl, dx, 270);
  });
}

export function getInfotainmentTexture(): THREE.CanvasTexture {
  if (cachedNavTex) return cachedNavTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  cachedNavCanvas = c;
  drawInfotainmentCanvas(c, currentRadioState);

  cachedNavTex = new THREE.CanvasTexture(c);
  cachedNavTex.colorSpace = THREE.SRGBColorSpace;
  cachedNavTex.needsUpdate = true;
  return cachedNavTex;
}

export function updateCarRadioScreen(state: CarRadioScreenState): void {
  currentRadioState = state;
  if (!cachedNavCanvas || !cachedNavTex) return;
  drawInfotainmentCanvas(cachedNavCanvas, state);
  cachedNavTex.needsUpdate = true;
}

export function getClimateControlTexture(): THREE.CanvasTexture {
  if (cachedClimateTex) return cachedClimateTex;
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0a0e16';
  ctx.fillRect(0, 0, 384, 96);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 380, 92);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 28px monospace';
  ctx.fillText('21.5°', 66, 42);
  ctx.fillText('22.0°', 318, 42);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 11px sans-serif';
  ctx.fillText('DRIVER', 66, 72);
  ctx.fillText('PASSENGER', 318, 72);

  // Center fan bars + A/C badges
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i < 4 ? '#38bdf8' : '#1e293b';
    ctx.fillRect(142 + i * 17, 36 - i * 2, 12, 18 + i * 2);
  }
  ctx.fillStyle = '#22c55e';
  ctx.font = '700 12px sans-serif';
  ctx.fillText('A/C   AUTO   SYNC', 192, 72);

  cachedClimateTex = new THREE.CanvasTexture(c);
  cachedClimateTex.colorSpace = THREE.SRGBColorSpace;
  cachedClimateTex.needsUpdate = true;
  return cachedClimateTex;
}

export function getShifterGateTexture(): THREE.CanvasTexture {
  if (cachedShifterTex) return cachedShifterTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, 64, 192);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const letters = ['P', 'R', 'N', 'D', 'S'];
  letters.forEach((ch, idx) => {
    ctx.fillStyle = ch === 'D' ? '#38bdf8' : '#cbd5e1';
    ctx.font = '800 26px monospace';
    ctx.fillText(ch, 32, 24 + idx * 36);
  });
  cachedShifterTex = new THREE.CanvasTexture(c);
  cachedShifterTex.colorSpace = THREE.SRGBColorSpace;
  cachedShifterTex.needsUpdate = true;
  return cachedShifterTex;
}

export interface RealisticCabinParams {
  target: THREE.Group;
  width: number;
  cabinFrontZ: number;
  cabinRearZ: number;
  floorY: number;
  dashY: number;
  dashZ: number;
  roofY: number;
  wsTopZ: number;
  driverX: number;
  seatHex: number;
  accentHex: number;
  ambientHex?: number;
  sportMode?: boolean;
  isBus?: boolean;
  isCoupe?: boolean;
  isHyper?: boolean;
  hasRearBench?: boolean;
  chromeMat: THREE.Material;
  pianoMat: THREE.Material;
}

/**
 * Builds a cohesive, realistic Malaysian RHD cockpit interior:
 *  - Sculpted multi-tier dashboard + hooded digital gauge binnacle
 *  - High-res glowing digital speedometer/tachometer + KL GPS infotainment screen + climate strip
 *  - Quad louvered AC vents, ambient LED trim strip, hazard & push-start buttons
 *  - Tapered steering column, wiper/signal stalks, metallic paddle shifters & 3-spoke sport wheel
 *  - Full center console tunnel, PRND gate, leather shifter boot/knob, cupholders, EPB & armrest
 *  - Left/right door cards with armrests, handles, switches & speaker grilles
 *  - Rearview mirror, sun visors, dome light console, footwell pedals
 *  - Contoured bolstered front bucket seats + headrest prongs (+ rear bench on sedans/SUVs/hatches)
 */
export function buildRealisticInteriorCabin(p: RealisticCabinParams): {
  steeringWheel: THREE.Group;
} {
  const {
    target,
    width,
    cabinFrontZ,
    cabinRearZ,
    floorY,
    dashY,
    dashZ,
    roofY,
    wsTopZ,
    driverX,
    seatHex,
    accentHex,
    ambientHex = 0x38bdf8,
    sportMode = false,
    isBus = false,
    isCoupe = false,
    isHyper = false,
    hasRearBench = !isBus && !isCoupe && !isHyper,
    chromeMat,
    pianoMat,
  } = p;

  const dashMat = new THREE.MeshStandardMaterial({ color: 0x262c38, roughness: 0.68, metalness: 0.14 });
  const softPadMat = new THREE.MeshStandardMaterial({ color: 0x303846, roughness: 0.8, metalness: 0.08 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.96, metalness: 0.0 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: seatHex, roughness: 0.56, metalness: 0.08 });
  const stitchMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.38, metalness: 0.16 });
  const ambientMat = new THREE.MeshBasicMaterial({ color: ambientHex });
  const ventDarkMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.9 });
  const trimStripMat = new THREE.MeshStandardMaterial({
    color: sportMode ? 0x374151 : 0x9aa6b5,
    metalness: 0.78,
    roughness: sportMode ? 0.35 : 0.22,
  });

  const cabinLen = Math.max(1.2, cabinFrontZ - cabinRearZ);
  const innerW = width * 0.86;

  // ---- 1. Floor tub & stitched floor mats + footwell pedals ----
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(innerW, 0.07, cabinLen * 0.92),
    carpetMat,
  );
  floor.position.set(0, floorY, (cabinFrontZ + cabinRearZ) * 0.5);
  target.add(floor);

  if (!isBus) {
    // Stitched floor mat under driver's feet + heel pad
    const matDriver = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.015, 0.52), dashMat);
    matDriver.position.set(driverX, floorY + 0.042, dashZ - 0.52);
    target.add(matDriver);

    // Pedals: dead pedal, ribbed brake, metallic accelerator (driver side = -X in RHD!)
    const pedalPositions: Array<[number, number, number]> = [
      [driverX - 0.16, 0.065, 0.14], // accelerator
      [driverX - 0.03, 0.11, 0.09],  // brake
      [driverX + 0.12, 0.07, 0.18],  // footrest dead pedal
    ];
    pedalPositions.forEach(([px, pw, ph]) => {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.025), chromeMat);
      ped.position.set(px, floorY + 0.14, dashZ - 0.14);
      ped.rotation.x = -0.35;
      target.add(ped);
    });
  }

  // ---- 2. Multi-tier sculpted Dashboard ----
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.29, 0.46), dashMat);
  dashBody.position.set(0, dashY - 0.01, dashZ);
  target.add(dashBody);

  // Soft-touch upper dash pad / cowl brow
  const upperPad = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.98, 0.055, 0.42), softPadMat);
  upperPad.position.set(0, dashY + 0.15, dashZ + 0.02);
  target.add(upperPad);

  // Full-width metallic / carbon dash trim blade + glowing ambient LED strip
  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.94, 0.034, 0.03), trimStripMat);
  dashTrim.position.set(0, dashY + 0.035, dashZ - 0.232);
  target.add(dashTrim);

  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.92, 0.011, 0.015), ambientMat);
  ledStrip.position.set(0, dashY + 0.01, dashZ - 0.238);
  target.add(ledStrip);

  // Passenger-side glovebox seam & handle bar
  if (!isBus) {
    const gloveX = -driverX;
    const gloveDoor = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.34, 0.14, 0.02), softPadMat);
    gloveDoor.position.set(gloveX, dashY - 0.08, dashZ - 0.23);
    target.add(gloveDoor);
    const gloveHandle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.025), chromeMat);
    gloveHandle.position.set(gloveX, dashY - 0.03, dashZ - 0.24);
    target.add(gloveHandle);
  }

  // Quad louvered AC vents across dash face
  const ventXs = isBus ? [-0.9, -0.35, 0.35] : [driverX - 0.29, -0.17, 0.17, -driverX + 0.29];
  ventXs.forEach((vx) => {
    const vBox = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.056, 0.035), ventDarkMat);
    vBox.position.set(vx, dashY + 0.075, dashZ - 0.228);
    target.add(vBox);
    const vFrame = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.008, 0.02), chromeMat);
    vFrame.position.set(vx, dashY + 0.104, dashZ - 0.236);
    target.add(vFrame);
    const vSlat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.006, 0.02), chromeMat);
    vSlat.position.set(vx, dashY + 0.075, dashZ - 0.242);
    target.add(vSlat);
  });

  // Hooded Instrument Binnacle over glowing Digital Gauge Cluster
  const gaugeW = isBus ? 0.48 : 0.42;
  const gaugeH = 0.13;
  const binnacle = new THREE.Mesh(new THREE.BoxGeometry(gaugeW + 0.07, 0.045, 0.22), softPadMat);
  binnacle.position.set(driverX, dashY + 0.215, dashZ - 0.16);
  target.add(binnacle);
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.18), softPadMat);
    cheek.position.set(driverX + side * (gaugeW * 0.5 + 0.02), dashY + 0.14, dashZ - 0.16);
    target.add(cheek);
  });
  const gaugeTex = getGaugeClusterTexture(sportMode);
  const gaugeScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(gaugeW, gaugeH),
    new THREE.MeshStandardMaterial({
      map: gaugeTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: gaugeTex,
      emissiveIntensity: 0.88,
      roughness: 0.16,
    }),
  );
  gaugeScreen.position.set(driverX, dashY + 0.13, dashZ - 0.236);
  gaugeScreen.rotation.y = Math.PI;
  gaugeScreen.userData.keepInCockpit = true;
  target.add(gaugeScreen);

  // Engine Start/Stop button next to gauge cluster
  const startBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.018, 12),
    new THREE.MeshBasicMaterial({ color: sportMode ? 0xef4444 : 0x38bdf8 }),
  );
  startBtn.rotation.x = Math.PI / 2;
  startBtn.position.set(driverX + 0.26, dashY + 0.055, dashZ - 0.236);
  target.add(startBtn);

  // Floating Beveled Infotainment Touchscreen (KL GPS Nav + Live KL CNY 2027 Radio!)
  const navW = isBus ? 0.38 : 0.36;
  const navH = 0.2;
  const navX = isBus ? -0.14 : 0;
  const navY = dashY + 0.205;
  const navZ = dashZ - 0.22;
  const navRotY = isBus ? 0 : -0.06; // subtle RHD driver angle
  const navBezel = new THREE.Mesh(new THREE.BoxGeometry(navW + 0.036, navH + 0.032, 0.028), pianoMat);
  navBezel.position.set(navX, navY, navZ);
  navBezel.rotation.y = navRotY;
  target.add(navBezel);

  // Mount navScreen directly onto target (never parented under navBezel Mesh) so optimizer can never drop it!
  const navTex = getInfotainmentTexture();
  const navScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(navW, navH),
    new THREE.MeshBasicMaterial({
      map: navTex,
      side: THREE.FrontSide,
    }),
  );
  const backOffset = 0.017;
  navScreen.position.set(
    navX - Math.sin(navRotY) * backOffset,
    navY,
    navZ - Math.cos(navRotY) * backOffset,
  );
  navScreen.rotation.y = Math.PI + navRotY;
  navScreen.userData.keepInCockpit = true;
  target.add(navScreen);

  // Dual-zone Climate Control Strip + physical metallic rotary dials + Hazard Button
  const cliTex = getClimateControlTexture();
  const cliPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.26, 0.065),
    new THREE.MeshStandardMaterial({
      map: cliTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: cliTex,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  );
  cliPanel.position.set(navX, dashY + 0.03, dashZ - 0.238);
  cliPanel.rotation.y = Math.PI;
  cliPanel.userData.keepInCockpit = true;
  target.add(cliPanel);

  [-0.1, 0.1].forEach((dx) => {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.022, 12), chromeMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(navX + dx, dashY - 0.018, dashZ - 0.242);
    target.add(dial);
  });
  const hazardBtn = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.024, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
  );
  hazardBtn.position.set(navX, dashY - 0.018, dashZ - 0.24);
  target.add(hazardBtn);

  // ---- 3. Steering Column, Stalks, Paddle Shifters & 3-Spoke Sport Wheel ----
  const swZ = dashZ - 0.39;
  const swY = dashY + (isBus ? 0.11 : 0.095);
  const colLen = 0.22;
  const colShroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.068, colLen, 10),
    dashMat,
  );
  colShroud.rotation.x = Math.PI / 2 + (isBus ? 0.45 : 0.22);
  colShroud.position.set(driverX, swY - 0.01, dashZ - 0.3);
  target.add(colShroud);

  // Left (wiper) & Right (turn signal) steering column stalks
  [-1, 1].forEach((side) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.12, 6), dashMat);
    stalk.rotation.z = side * (Math.PI / 2 - 0.18);
    stalk.position.set(driverX + side * 0.1, swY + 0.012, swZ + 0.075);
    target.add(stalk);
  });

  const wheelRadius = isBus ? 0.21 : isHyper ? 0.145 : 0.16;
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(driverX, swY, swZ);
  steeringWheel.rotation.x = isBus ? 0.65 : 0.26;

  const rimMat = new THREE.MeshStandardMaterial({ color: 0x12151c, roughness: 0.48, metalness: 0.12 });
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius, isBus ? 0.024 : 0.02, 10, 26), rimMat);
  steeringWheel.add(wheelRim);

  // 12 o'clock sport centering stripe
  const topStripe = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.044, 0.046), stitchMat);
  topStripe.position.set(0, wheelRadius, 0);
  steeringWheel.add(topStripe);

  // Center padded airbag horn boss + chrome emblem ring
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.044, 14), rimMat);
  boss.rotation.x = Math.PI / 2;
  steeringWheel.add(boss);
  const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 6, 16), chromeMat);
  emblemRing.position.set(0, 0, -0.024);
  steeringWheel.add(emblemRing);

  // 3 brushed-metallic sculpted spokes + multifunction thumb button pods
  [0, Math.PI * 0.68, -Math.PI * 0.68].forEach((ang, idx) => {
    const sp = new THREE.Mesh(
      new THREE.BoxGeometry(idx === 0 ? 0.038 : 0.032, wheelRadius * 0.85, 0.02),
      trimStripMat,
    );
    sp.rotation.z = ang + Math.PI;
    sp.position.set(Math.sin(ang) * (wheelRadius * 0.46), -Math.cos(ang) * (wheelRadius * 0.46), 0);
    steeringWheel.add(sp);
  });
  [-1, 1].forEach((side) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.038, 0.026), pianoMat);
    pod.position.set(side * (wheelRadius * 0.56), 0.014, -0.006);
    steeringWheel.add(pod);
    // Tiny illuminated control dot
    const btnGlow = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.008), ambientMat);
    btnGlow.position.set(side * (wheelRadius * 0.56), 0.02, -0.02);
    steeringWheel.add(btnGlow);
  });

  // Metallic paddle shifters behind wheel (non-bus)
  if (!isBus) {
    [-1, 1].forEach((side) => {
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.072, 0.008), chromeMat);
      paddle.position.set(side * (wheelRadius * 0.62), 0.03, 0.03);
      steeringWheel.add(paddle);
    });
  }
  target.add(steeringWheel);

  // ---- 4. Full Center Console Tunnel (shifter, PRND, cupholders, EPB, armrest) ----
  if (!isBus) {
    const conLen = Math.min(1.38, cabinLen * 0.72);
    const conZ = dashZ - 0.18 - conLen * 0.5;
    const conH = Math.max(0.24, dashY - floorY - 0.12);
    const conBase = new THREE.Mesh(new THREE.BoxGeometry(0.3, conH, conLen), dashMat);
    conBase.position.set(0, floorY + conH * 0.5 + 0.03, conZ);
    target.add(conBase);

    const conTopY = floorY + conH + 0.035;
    // Glossy piano-black top deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, conLen * 0.78), pianoMat);
    deck.position.set(0, conTopY, conZ + 0.06);
    target.add(deck);

    // Wireless phone charging tray near front
    const phonePad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.18), ventDarkMat);
    phonePad.position.set(0, conTopY + 0.01, dashZ - 0.34);
    target.add(phonePad);

    // PRND glowing gate strip + pleated gear shifter boot + metallic shift knob
    const gateZ = dashZ - 0.58;
    const gate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.044, 0.14),
      new THREE.MeshBasicMaterial({ map: getShifterGateTexture() }),
    );
    gate.rotation.x = -Math.PI / 2;
    gate.position.set(-0.075, conTopY + 0.013, gateZ);
    gate.userData.keepInCockpit = true;
    target.add(gate);

    const boot = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.085, 8), rimMat);
    boot.position.set(0, conTopY + 0.042, gateZ);
    target.add(boot);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.095, 8), chromeMat);
    stalk.position.set(0, conTopY + 0.098, gateZ);
    target.add(stalk);
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.062), leatherMat);
    knob.position.set(0, conTopY + 0.142, gateZ);
    target.add(knob);
    const knobCap = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.012, 0.05), chromeMat);
    knobCap.position.set(0, conTopY + 0.178, gateZ);
    target.add(knobCap);

    // Rotary drive mode dial & Electronic Parking Brake (EPB)
    const driveDial = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.024, 14), chromeMat);
    driveDial.position.set(0.068, conTopY + 0.018, gateZ + 0.02);
    target.add(driveDial);
    const epb = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.03), chromeMat);
    epb.position.set(0.068, conTopY + 0.016, gateZ - 0.08);
    target.add(epb);

    // Dual recessed cupholders with chrome trim rings
    [-0.058, 0.058].forEach((cxOff) => {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.02, 12), ventDarkMat);
      well.position.set(cxOff, conTopY + 0.008, gateZ - 0.22);
      target.add(well);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.005, 6, 14), chromeMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(cxOff, conTopY + 0.018, gateZ - 0.22);
      target.add(ring);
    });

    // Padded stitched center armrest box
    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.38), leatherMat);
    armrest.position.set(0, conTopY + 0.065, conZ - conLen * 0.28);
    target.add(armrest);
    const armStitch = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.014, 0.02), stitchMat);
    armStitch.position.set(0, conTopY + 0.122, conZ - conLen * 0.1);
    target.add(armStitch);
  }

  // ---- 5. Left & Right Door Cards (armrest, handle, switch panel, speaker) ----
  if (!isBus) {
    [-1, 1].forEach((side) => {
      const dx = side * (innerW * 0.49);
      const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, cabinLen * 0.78), dashMat);
      doorPanel.position.set(dx, floorY + 0.31, (cabinFrontZ + cabinRearZ) * 0.5 - 0.08);
      target.add(doorPanel);

      const dArmrest = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.56), leatherMat);
      dArmrest.position.set(dx - side * 0.035, floorY + 0.34, dashZ - 0.62);
      target.add(dArmrest);

      const dHandle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.026, 0.11), chromeMat);
      dHandle.position.set(dx - side * 0.03, floorY + 0.45, dashZ - 0.42);
      target.add(dHandle);

      const dLed = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.58), ambientMat);
      dLed.position.set(dx - side * 0.028, floorY + 0.49, dashZ - 0.6);
      target.add(dLed);

      const dSpeaker = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.016, 12), ventDarkMat);
      dSpeaker.rotation.z = Math.PI / 2;
      dSpeaker.position.set(dx - side * 0.028, floorY + 0.18, dashZ - 0.34);
      target.add(dSpeaker);
      const dSpkRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.006, 6, 14), chromeMat);
      dSpkRing.rotation.y = Math.PI / 2;
      dSpkRing.position.set(dx - side * 0.034, floorY + 0.18, dashZ - 0.34);
      target.add(dSpkRing);
    });
  }

  // ---- 6. Rearview Mirror, Sun Visors & Overhead Dome Console ----
  const rvStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6), pianoMat);
  rvStem.position.set(0, roofY - 0.075, wsTopZ - 0.04);
  target.add(rvStem);
  const rvMirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.028), pianoMat);
  rvMirror.position.set(0, roofY - 0.12, wsTopZ - 0.055);
  target.add(rvMirror);
  const rvGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.048),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.95, roughness: 0.06 }),
  );
  rvGlass.position.set(0, roofY - 0.12, wsTopZ - 0.071);
  rvGlass.rotation.y = Math.PI;
  target.add(rvGlass);

  if (!isBus) {
    // Overhead dome light console
    const dome = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.16), dashMat);
    dome.position.set(0, roofY - 0.05, wsTopZ - 0.16);
    target.add(dome);
    [-0.045, 0.045].forEach((lx) => {
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.008, 0.045),
        new THREE.MeshBasicMaterial({ color: 0xfef3c7 }),
      );
      lamp.position.set(lx, roofY - 0.066, wsTopZ - 0.16);
      target.add(lamp);
    });

    // Twin folded sun visors
    [-1, 1].forEach((side) => {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.3, 0.024, 0.13), softPadMat);
      visor.position.set(side * (innerW * 0.25), roofY - 0.055, wsTopZ - 0.08);
      visor.rotation.x = 0.08;
      target.add(visor);
    });
  }

  // ---- 7. Contoured Sport Bucket Seats (with side bolsters & headrest prongs!) ----
  const buildBucketSeat = (sx: number, sz: number, withStripe = false) => {
    const sg = new THREE.Group();
    sg.position.set(sx, floorY + 0.05, sz);

    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.45), leatherMat);
    cushion.position.y = 0.15;
    sg.add(cushion);

    // Raised thigh bolsters
    [-0.22, 0.22].forEach((bx) => {
      const bol = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.15, 0.44), leatherMat);
      bol.position.set(bx, 0.175, 0);
      sg.add(bol);
    });

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.54, 0.11), leatherMat);
    back.position.set(0, 0.46, -0.2);
    back.rotation.x = -0.18;
    sg.add(back);

    // Lateral backrest side bolsters
    [-0.21, 0.21].forEach((bx) => {
      const sb = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.48, 0.14), leatherMat);
      sb.position.set(bx, 0.46, -0.18);
      sb.rotation.x = -0.18;
      sg.add(sb);
    });

    if (withStripe || sportMode) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.125), stitchMat);
      stripe.position.set(0, 0.47, -0.195);
      stripe.rotation.x = -0.18;
      sg.add(stripe);
    }

    // Chrome headrest prongs + sculpted headrest
    [-0.06, 0.06].forEach((px) => {
      const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.09, 6), chromeMat);
      prong.position.set(px, 0.74, -0.245);
      sg.add(prong);
    });
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.11), leatherMat);
    headrest.position.set(0, 0.82, -0.26);
    sg.add(headrest);

    return sg;
  };

  if (isBus) {
    target.add(buildBucketSeat(driverX, dashZ - 0.92, true));
    for (let r = 0; r < 6; r++) {
      const rz = 2.4 - r * 1.15;
      target.add(buildBucketSeat(-0.78, rz));
      target.add(buildBucketSeat(0.78, rz));
    }
  } else {
    const seatZ = isHyper ? -0.14 : dashZ - 0.74;
    target.add(buildBucketSeat(driverX, seatZ, true));
    target.add(buildBucketSeat(-driverX, seatZ, sportMode));

    if (hasRearBench) {
      const benchZ = seatZ - 0.82;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.9, 0.16, 0.46), leatherMat);
      bench.position.set(0, floorY + 0.22, benchZ);
      target.add(bench);
      const benchBack = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.9, 0.5, 0.13), leatherMat);
      benchBack.position.set(0, floorY + 0.5, benchZ - 0.22);
      benchBack.rotation.x = -0.16;
      target.add(benchBack);
      // 3 rear headrests
      [-innerW * 0.3, 0, innerW * 0.3].forEach((hx) => {
        const hr = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.14, 0.1), leatherMat);
        hr.position.set(hx, floorY + 0.82, benchZ - 0.27);
        target.add(hr);
      });
    }
  }

  return { steeringWheel };
}
