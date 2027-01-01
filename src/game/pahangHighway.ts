import * as THREE from 'three';
import { KARAK_HIGHWAY_PTS_3D, RAUB_RURAL_ROAD_PTS } from './cityLayout';
import { optimizeVehicleMeshCount } from './cityOptimizer';
import { buildVehicleModel } from './models';
import type { GraphicsQuality, HighwaySegmentStatus, HighwayTrafficOverride, HighwayTrafficSnapshot, VehicleType } from './types';

export interface PahangSolidBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

export interface HighwayUpdateCallbacks {
  onTrafficHorn?: (dist: number) => void;
}

export interface GuardrailClampResult {
  hit: boolean;
  x: number;
  z: number;
  nx: number;
  nz: number;
}

export interface PahangHighwayBuildResult {
  staticGroup: THREE.Group;
  dynamicGroup: THREE.Group;
  solidBoxes: PahangSolidBox[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  /** Check if a player or vehicle collides with any moving traffic-jam vehicle on the highway or exit ramp. */
  isBlockedByJamCar: (x: number, z: number, pad: number, y?: number) => boolean;
  /** Smoothly clamp & project a vehicle inside Karak E8 metal guardrails for bounce-free sliding. */
  clampToGuardrail: (x: number, z: number, pad: number) => GuardrailClampResult;
  /** Return forward road slope pitch (radians) aligned with the 3D Karak E8 elevation deck. */
  getSlopePitchAt: (x: number, z: number, yaw: number) => number;
  /** Real-time congestion snapshot derived from actual simulated AI car counts & speeds. */
  getTrafficSnapshot: () => HighwayTrafficSnapshot;
  update: (
    time: number,
    dt: number,
    nightFactor: number,
    camX: number,
    camZ: number,
    timeHour?: number,
    override?: HighwayTrafficOverride,
    userDensity?: number,
    callbacks?: HighwayUpdateCallbacks,
    quality?: GraphicsQuality,
  ) => void;
}

/** Smooth peak-hour congestion factor (0..1) based on in-game 24h clock + optional user override. */
export function computeKarakPeakFactor(
  timeHour: number,
  override: HighwayTrafficOverride = 'auto',
): { factor: number; label: string } {
  if (override === 'light') return { factor: 0.22, label: 'Manual · Light Flow' };
  if (override === 'moderate') return { factor: 0.58, label: 'Manual · Moderate' };
  if (override === 'heavy') return { factor: 1.0, label: 'Manual · Massive Jam' };

  const h = ((timeHour % 24) + 24) % 24;
  // Morning rush (06:30–09:30)
  if (h >= 6.5 && h <= 9.5) {
    const t = 1 - Math.abs(h - 8.0) / 1.5;
    const f = 0.72 + Math.max(0, t) * 0.28;
    return { factor: f, label: 'Morning Rush · Heavy' };
  }
  // CNY Eve evening Balik Kampung peak (19:30–23:30)
  if (h >= 19.5 && h <= 23.5) {
    const t = 1 - Math.abs(h - 21.2) / 2.3;
    const f = 0.85 + Math.max(0, t) * 0.15;
    return { factor: f, label: 'CNY Eve Peak · Balik Kampung Jam' };
  }
  // Late afternoon rush (16:00–19:30)
  if (h >= 16.0 && h < 19.5) {
    const t = 1 - Math.abs(h - 17.8) / 1.8;
    const f = 0.78 + Math.max(0, t) * 0.22;
    return { factor: f, label: 'Evening Rush · Bumper-to-Bumper' };
  }
  // Shoulder hours (09:30–10:30, 15:00–16:00, 23:30–00:30)
  if ((h > 9.5 && h <= 10.5) || (h >= 15.0 && h < 16.0) || h > 23.5 || h < 0.5) {
    return { factor: 0.54, label: 'Moderate · Slow Patches' };
  }
  // Late night / pre-dawn off-peak
  if (h >= 0.5 && h < 6.5) {
    return { factor: 0.2, label: 'Late Night · Smooth Cruise' };
  }
  // Midday off-peak
  return { factor: 0.28, label: 'Off-Peak · Clear Highway' };
}

const ROAD_WIDTH = 16.4; // Left emergency shoulder + 2 eastbound jam lanes + 1 westbound lane
const HALF_W = ROAD_WIDTH * 0.5;
const RURAL_WIDTH = 7.4; // Two-lane Federal Route 8 trunk road from Bentong/Karak into Bandar Raub

// Malaysia LHT: facing east (+X), right-normal points South (+Z), so negative offsets are LEFT/NORTH!
const JAM_LANES: Array<{ offset: number; dir: 1 | -1; baseSpeed: number; phase: number }> = [
  { offset: -3.2, dir: 1, baseSpeed: 3.6, phase: 0.0 }, // Eastbound lane 1 (slow Balik Kampung crawl + lorries)
  { offset: -0.2, dir: 1, baseSpeed: 2.3, phase: 1.7 }, // Eastbound lane 2 (heavy bumper-to-bumper jam)
  { offset: 4.1, dir: -1, baseSpeed: 6.4, phase: 3.1 }, // Westbound return lane inside south tunnel bore
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function createHighwayAsphaltTex(): THREE.CanvasTexture {
  return makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2b2f36';
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(8028);
    for (let i = 0; i < 1200; i++) {
      const shade = 34 + Math.floor(rng() * 26);
      ctx.fillStyle = `rgba(${shade},${shade + 2},${shade + 5},0.34)`;
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 10, 4 + rng() * 18);
    }
    // Left emergency shoulder solid yellow edge line
    ctx.fillStyle = '#facc15';
    ctx.fillRect(w * 0.19, 0, 5, h);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(0, 0, w * 0.19, h);
    // Dashed white divider between eastbound lane 1 & lane 2
    ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
    for (let y = 16; y < h; y += 72) {
      ctx.fillRect(w * 0.39, y, 5, 36);
    }
    // Double yellow median separating Eastbound (Pahang) & Westbound (KL)
    ctx.fillStyle = '#eab308';
    ctx.fillRect(w * 0.59, 0, 4, h);
    ctx.fillRect(w * 0.62, 0, 4, h);
    // Right white edge line
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(w * 0.91, 0, 5, h);
    // Tire sheen bands
    ctx.fillStyle = 'rgba(12, 14, 18, 0.25)';
    ctx.fillRect(w * 0.26, 0, 18, h);
    ctx.fillRect(w * 0.45, 0, 18, h);
    ctx.fillRect(w * 0.74, 0, 18, h);
  }, 1, 90);
}

function createRuralRoadTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#383c42';
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(9902);
    for (let i = 0; i < 400; i++) {
      const s = 44 + Math.floor(rng() * 26);
      ctx.fillStyle = `rgba(${s},${s},${s + 2},0.3)`;
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 6, 3 + rng() * 12);
    }
    ctx.fillStyle = '#eab308';
    for (let y = 10; y < h; y += 52) {
      ctx.fillRect(w * 0.5 - 2, y, 4, 24);
    }
    ctx.fillStyle = 'rgba(226, 232, 240, 0.48)';
    ctx.fillRect(6, 0, 3, h);
    ctx.fillRect(w - 9, 0, 3, h);
  }, 1, 28);
}

function createCurbTex(): THREE.CanvasTexture {
  return makeCanvasTex(256, 64, (ctx, w, h) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f1f5f9' : '#18181b';
      ctx.fillRect(i * (w / 8), 0, w / 8, h);
    }
  }, 85, 1);
}

function createGantrySignTex(topLine: string, botLine: string, badge: string, badgeBg = '#facc15'): THREE.CanvasTexture {
  return makeCanvasTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0f5132';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = badgeBg;
    ctx.fillRect(22, 24, 72, 46);
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 24, 72, 46);
    ctx.fillStyle = '#09090b';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, 58, 48);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = 'bold 29px sans-serif';
    ctx.fillText(topLine, 108, 48);
    ctx.fillStyle = '#e2f5ea';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(botLine, 26, 116);
  });
}

function createDistanceSignTex(line1: string, line2: string, routeCode: string): THREE.CanvasTexture {
  return makeCanvasTex(320, 144, (ctx, w, h) => {
    ctx.fillStyle = '#0f5132';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(16, 16, 56, 30);
    ctx.fillStyle = '#09090b';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(routeCode, 44, 31);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(line1, 20, 74);
    ctx.fillStyle = '#dcfce7';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(line2, 20, 112);
  });
}

function createTollCanopySignTex(title: string): THREE.CanvasTexture {
  return makeCanvasTex(512, 96, (ctx, w, h) => {
    ctx.fillStyle = '#0f4c5c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f5132';
    ctx.fillRect(0, 0, w, 18);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(18, 28, 70, 44);
    ctx.fillStyle = '#09090b';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E8', 53, 51);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(title, 108, 52);
  });
}

function createBannerTex(title: string, sub: string, bg: string, fg: string): THREE.CanvasTexture {
  return makeCanvasTex(512, 112, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = fg;
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(sub, w / 2, 82);
  });
}

function createLaneBadgeTex(label: string, bg: string, fg: string): THREE.CanvasTexture {
  return makeCanvasTex(160, 56, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = fg;
    ctx.font = 'bold 23px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 1);
  });
}

function createBrakeGlowTex(): THREE.CanvasTexture {
  return makeCanvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 65, 54, 0.96)');
    g.addColorStop(0.45, 'rgba(220, 20, 20, 0.48)');
    g.addColorStop(1, 'rgba(220, 20, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function createMistTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(226, 240, 250, 0.55)');
    g.addColorStop(0.55, 'rgba(210, 232, 245, 0.25)');
    g.addColorStop(1, 'rgba(210, 232, 245, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

const _up = new THREE.Vector3(0, 1, 0);

/** Helper returning horizontal right normal perpendicular to a 3D curve tangent. */
function curveRightXZ(tan: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  out.set(-tan.z, 0, tan.x);
  if (out.lengthSq() < 1e-6) out.set(0, 0, 1);
  return out.normalize();
}

/** Build a 3D ribbon following curve (x, y, z) smoothly with clean UVs. */
function buildRoadRibbon3D(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  leftOff: number,
  rightOff: number,
  yOffset: number,
  uvRepeatLen = 20,
  uStart = 0,
  uEnd = 1,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const totalLen = curve.getLength();
  const r = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = uStart + (uEnd - uStart) * (i / segments);
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    curveRightXZ(t, r);

    positions.push(p.x + r.x * leftOff, p.y + yOffset, p.z + r.z * leftOff);
    positions.push(p.x + r.x * rightOff, p.y + yOffset, p.z + r.z * rightOff);
    normals.push(0, 1, 0, 0, 1, 0);
    const vCoord = (u * totalLen) / uvRepeatLen;
    uvs.push(0, vCoord, 1, vCoord);

    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/** Build grassy embankment slope skirt dropping from elevated road edge down to valley floor y = -0.8. */
function buildEmbankmentSkirt3D(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  side: -1 | 1,
  topOff: number,
  botOff: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const r = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    curveRightXZ(t, r);
    const tx = p.x + r.x * side * topOff;
    const tz = p.z + r.z * side * topOff;
    const bx = p.x + r.x * side * botOff;
    const bz = p.z + r.z * side * botOff;
    positions.push(tx, p.y + 0.02, tz, bx, -0.8, bz);
    uvs.push(i * 0.25, 0, i * 0.25, 1);
    if (i < segments) {
      const a = i * 2;
      if (side === 1) indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build a raised vertical side strip (curb / W-beam guardrail / tunnel divider) swept along 3D curve. */
function buildEdgeStrip3D(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  offset: number,
  halfThick: number,
  y0Rel: number,
  y1Rel: number,
  uRepeat = 12,
  uStart = 0,
  uEnd = 1,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const totalLen = curve.getLength();
  const r = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = uStart + (uEnd - uStart) * (i / segments);
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    curveRightXZ(t, r);

    const ix = p.x + r.x * (offset - halfThick);
    const iz = p.z + r.z * (offset - halfThick);
    const ox = p.x + r.x * (offset + halfThick);
    const oz = p.z + r.z * (offset + halfThick);
    const uu = (u * totalLen) / uRepeat;

    positions.push(
      ix, p.y + y0Rel, iz,
      ix, p.y + y1Rel, iz,
      ox, p.y + y1Rel, oz,
      ox, p.y + y0Rel, oz,
    );
    uvs.push(uu, 0, uu, 1, uu, 1, uu, 0);

    if (i < segments) {
      const base = i * 4;
      const next = (i + 1) * 4;
      indices.push(base + 1, next + 1, base + 2, base + 2, next + 1, next + 2);
      indices.push(base + 0, base + 1, next + 0, next + 0, base + 1, next + 1);
      indices.push(base + 2, next + 2, base + 3, base + 3, next + 2, next + 3);
      indices.push(base + 0, next + 0, base + 3, base + 3, next + 0, next + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build a swept concrete arched vault shell over one bore of the Genting Sempah Twin-Bore Tunnel (elevated at curve y!). */
function buildTunnelVault3D(
  curve: THREE.CatmullRomCurve3,
  uStart: number,
  uEnd: number,
  segments: number,
  centerOff: number,
  radiusX: number,
  heightY: number,
): THREE.BufferGeometry {
  const archSteps = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const r = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = uStart + (uEnd - uStart) * (i / segments);
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    curveRightXZ(t, r);

    for (let j = 0; j <= archSteps; j++) {
      const a = Math.PI - (j / archSteps) * Math.PI;
      const lat = centerOff + Math.cos(a) * radiusX;
      const py = p.y + Math.sin(a) * heightY;
      positions.push(p.x + r.x * lat, py, p.z + r.z * lat);
      uvs.push(i / 6, j / archSteps);
    }

    if (i < segments) {
      const row = archSteps + 1;
      for (let j = 0; j < archSteps; j++) {
        const a = i * row + j;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface JamCarEntity {
  group: THREE.Group;
  laneIdx: number;
  u: number;
  speed: number;
  hasHazard: boolean;
  braking: boolean;
  isHeavy: boolean;
  active: boolean;
  densityRank: number;
  squeezeAmp: number;
  squeezePhase: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  halfW: number;
  halfL: number;
}

export function buildPahangHighway(): PahangHighwayBuildResult {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'KarakPahangHighwayStatic';
  const dynamicGroup = new THREE.Group();
  dynamicGroup.name = 'KarakPahangHighwayDynamic';

  const solidBoxes: PahangSolidBox[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const rng = mulberry32(8022027);
  const tmpObj = new THREE.Object3D();

  // 3D Karak Highway (E8) sweeping S-curves & elevation grades (x = 600 -> 3180)
  const curve = new THREE.CatmullRomCurve3(
    KARAK_HIGHWAY_PTS_3D.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'catmullrom',
    0.45,
  );
  const totalLen = curve.getLength();

  // Winding 2-lane Federal Route 8 trunk road (x = 3180 -> 3824)
  const ruralCurve = new THREE.CatmullRomCurve3(
    RAUB_RURAL_ROAD_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.42,
  );
  const ruralLen = ruralCurve.getLength();

  // --- Shared procedural PBR materials ---
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: createHighwayAsphaltTex(),
    roughness: 0.86,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const ruralRoadMat = new THREE.MeshStandardMaterial({
    map: createRuralRoadTex(),
    roughness: 0.9,
    metalness: 0.03,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const curbMat = new THREE.MeshStandardMaterial({ map: createCurbTex(), roughness: 0.82 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xbac2ca, roughness: 0.42, metalness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.52, metalness: 0.65 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 });
  const tunnelConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x42474e,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const tunnelPortalMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.88 });
  const hillGrassMat = new THREE.MeshStandardMaterial({ color: 0x2f5d2c, roughness: 0.95 });
  const hillDarkMat = new THREE.MeshStandardMaterial({ color: 0x224825, roughness: 0.96 });
  const vergeMat = new THREE.MeshStandardMaterial({ color: 0x3b582d, roughness: 0.96 });
  const cliffRockMat = new THREE.MeshStandardMaterial({ color: 0x6b6257, roughness: 0.92 });
  const tollRoofMat = new THREE.MeshStandardMaterial({ color: 0x0f4c5c, roughness: 0.36, metalness: 0.45 });
  const tollBoothMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, metalness: 0.12 });
  const barrierRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const canopyWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.48 });
  const rnrRoofMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
  const rnrWallMat = new THREE.MeshStandardMaterial({ color: 0xede5d6, roughness: 0.82 });
  const woodPoleMat = new THREE.MeshStandardMaterial({ color: 0x6d503a, roughness: 0.9 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
  const durianMat = new THREE.MeshStandardMaterial({ color: 0x6c8d35, roughness: 0.88 });
  const shopWallMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 0.85 });
  const shopZincMat = new THREE.MeshStandardMaterial({ color: 0x7c8791, roughness: 0.55, metalness: 0.5 });

  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c2,
    emissive: 0xffb347,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });
  const tunnelLightMat = new THREE.MeshStandardMaterial({
    color: 0xffe699,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.4,
    roughness: 0.15,
  });
  emissiveMaterials.push(lampBulbMat, tunnelLightMat);

  // --- Swept 3D Karak Highway (E8) Roadway, Verge, Embankment Skirts, Curbs & Guardrails ---
  const segs = 210;
  staticGroup.add(new THREE.Mesh(buildRoadRibbon3D(curve, segs, -HALF_W, HALF_W, 0.08, 18), asphaltMat));
  staticGroup.add(new THREE.Mesh(buildRoadRibbon3D(curve, segs, -HALF_W - 14, HALF_W + 14, 0.02, 24), vergeMat));
  // Grounded mountain embankment slopes so elevated road sections NEVER float!
  staticGroup.add(new THREE.Mesh(buildEmbankmentSkirt3D(curve, 120, -1, HALF_W + 14, HALF_W + 58), hillDarkMat));
  staticGroup.add(new THREE.Mesh(buildEmbankmentSkirt3D(curve, 120, 1, HALF_W + 14, HALF_W + 58), hillGrassMat));

  // Federal Route 8 two-lane trunk road (x = 3180 -> 3824)
  staticGroup.add(new THREE.Mesh(buildRoadRibbon3D(ruralCurve, 64, -RURAL_WIDTH * 0.5, RURAL_WIDTH * 0.5, 0.075, 16), ruralRoadMat));
  staticGroup.add(new THREE.Mesh(buildRoadRibbon3D(ruralCurve, 64, -22, 22, 0.02, 24), vergeMat));

  // Painted curbs & galvanized W-beam guardrails along both sides
  for (const side of [-1, 1]) {
    staticGroup.add(new THREE.Mesh(buildEdgeStrip3D(curve, segs, side * (HALF_W + 0.35), 0.32, 0, 0.25, 14), curbMat));
    staticGroup.add(new THREE.Mesh(buildEdgeStrip3D(curve, segs, side * (HALF_W + 0.95), 0.09, 0.45, 0.88, 16), railMat));
  }

  // Guardrail steel posts (InstancedMesh)
  const postPts: Array<{ x: number; y: number; z: number }> = [];
  const _r = new THREE.Vector3();
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    curveRightXZ(t, _r);
    for (const side of [-1, 1]) {
      const off = side * (HALF_W + 0.98);
      postPts.push({ x: p.x + _r.x * off, y: p.y + 0.47, z: p.z + _r.z * off });
    }
  }
  const railPostInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), steelMat, postPts.length);
  postPts.forEach((pt, i) => {
    tmpObj.position.set(pt.x, pt.y, pt.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    railPostInst.setMatrixAt(i, tmpObj.matrix);
  });
  railPostInst.computeBoundingSphere();
  staticGroup.add(railPostInst);

  // --- Helper: Build Multi-Lane Malaysian Toll Plaza at exact curve elevation y ---
  const buildTollPlaza = (uPos: number, signTitle: string) => {
    const tollPos = curve.getPointAt(uPos);
    const tollTan = curve.getTangentAt(uPos).normalize();
    const tollYaw = Math.atan2(tollTan.x, tollTan.z);
    const grp = new THREE.Group();
    grp.position.set(tollPos.x, tollPos.y, tollPos.z);
    grp.rotation.y = tollYaw;
    staticGroup.add(grp);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 8.4, 0.98, 9.8), tollRoofMat);
    canopy.position.set(0, 6.2, 0);
    grp.add(canopy);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 8.8, 0.34, 10.1), canopyWhiteMat);
    fascia.position.set(0, 6.72, 0);
    grp.add(fascia);

    const tollSignMat = new THREE.MeshStandardMaterial({
      map: createTollCanopySignTex(signTitle),
      roughness: 0.35,
      emissive: 0x072630,
      emissiveIntensity: 0.55,
      side: THREE.DoubleSide,
    });
    const tsF = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 2.05), tollSignMat);
    tsF.position.set(0, 7.5, -4.95);
    tsF.rotation.y = Math.PI;
    grp.add(tsF);
    const tsB = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 2.05), tollSignMat);
    tsB.position.set(0, 7.5, 4.95);
    grp.add(tsB);

    const boothXs = [-8.2, -5.2, -1.6, 1.6, 4.6, 8.1];
    const laneBadges = [
      { x: 6.35, label: 'SHOULDER', bg: '#334155', fg: '#facc15' },
      { x: 3.1, label: "T'nG", bg: '#1d4ed8', fg: '#ffffff' },
      { x: 0.0, label: 'RFID', bg: '#0891b2', fg: '#ffffff' },
      { x: -3.4, label: 'SmartTAG', bg: '#15803d', fg: '#ffffff' },
      { x: -6.7, label: "T'nG", bg: '#1d4ed8', fg: '#ffffff' },
    ];
    for (const bx of boothXs) {
      const island = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 8.6), concreteMat);
      island.position.set(bx, 0.19, 0);
      grp.add(island);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.8, 0.55), concreteMat);
      pillar.position.set(bx, 2.9, 0);
      grp.add(pillar);
      const booth = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.45, 3.2), tollBoothMat);
      booth.position.set(bx, 1.5, 0);
      grp.add(booth);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 3.26), barrierRedMat);
      stripe.position.set(bx, 2.65, 0);
      grp.add(stripe);

      const wp = new THREE.Vector3(bx, 0, 0).applyAxisAngle(_up, tollYaw).add(tollPos);
      const extX = Math.abs(Math.cos(tollYaw)) * 0.44 + Math.abs(Math.sin(tollYaw)) * 1.6;
      const extZ = Math.abs(Math.sin(tollYaw)) * 0.44 + Math.abs(Math.cos(tollYaw)) * 1.6;
      solidBoxes.push({
        minX: wp.x - extX,
        maxX: wp.x + extX,
        minZ: wp.z - extZ,
        maxZ: wp.z + extZ,
        maxY: tollPos.y + 6.5,
      });
    }
    for (const lb of laneBadges) {
      const bm = new THREE.MeshStandardMaterial({
        map: createLaneBadgeTex(lb.label, lb.bg, lb.fg),
        roughness: 0.35,
        emissive: lb.bg,
        emissiveIntensity: 0.3,
        side: THREE.DoubleSide,
      });
      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.85), bm);
      p1.position.set(lb.x, 5.15, -4.98);
      p1.rotation.y = Math.PI;
      grp.add(p1);
      const p2 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.85), bm);
      p2.position.set(lb.x, 5.15, 4.98);
      grp.add(p2);
    }
  };

  // 1. GOMBAK TOLL PLAZA (leaving KL into E8 Karak Highway)
  buildTollPlaza(0.044, 'PLAZA TOL · GOMBAK');

  // 2. LONG GENTING SEMPAH TWIN-BORE CONCRETE MOUNTAIN TUNNEL (~480m long: x = 1390 -> 1870, FIRST!)
  const tunStart = 0.308;
  const tunEnd = 0.486;
  const tunSegs = 44;
  staticGroup.add(new THREE.Mesh(buildTunnelVault3D(curve, tunStart, tunEnd, tunSegs, -3.45, 5.25, 6.3), tunnelConcreteMat));
  staticGroup.add(new THREE.Mesh(buildTunnelVault3D(curve, tunStart, tunEnd, tunSegs, 5.15, 3.65, 6.0), tunnelConcreteMat));
  staticGroup.add(new THREE.Mesh(buildEdgeStrip3D(curve, tunSegs, 1.72, 0.26, 0, 5.6, 16, tunStart, tunEnd), tunnelConcreteMat));

  const tunnelSignMat = new THREE.MeshStandardMaterial({
    map: createBannerTex('GENTING SEMPAH TUNNEL', 'E8 · TEROWONG / TUNNEL · 900m · HEADLIGHTS ON', '#0f5132', '#facc15'),
    roughness: 0.4,
    emissive: 0x0a2e1d,
    emissiveIntensity: 0.48,
    side: THREE.DoubleSide,
  });
  for (const [uPortal, flip] of [[tunStart, true], [tunEnd, false]] as Array<[number, boolean]>) {
    const pp = curve.getPointAt(uPortal);
    const pt = curve.getTangentAt(uPortal).normalize();
    const pyaw = Math.atan2(pt.x, pt.z);
    const pGrp = new THREE.Group();
    pGrp.position.set(pp.x, pp.y, pp.z);
    pGrp.rotation.y = pyaw;
    staticGroup.add(pGrp);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(20.8, 4.4, 2.4), tunnelPortalMat);
    lintel.position.set(0, 7.6, 0);
    pGrp.add(lintel);
    for (const wx of [-9.5, 9.5]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 10.5, 3.2), tunnelPortalMat);
      wing.position.set(wx, 5.2, 0);
      pGrp.add(wing);
    }
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 2.7), tunnelSignMat);
    signBoard.position.set(0, 7.8, flip ? -1.28 : 1.28);
    if (flip) signBoard.rotation.y = Math.PI;
    pGrp.add(signBoard);
  }

  // Towering forested mountain ridge blanketing the entire long tunnel
  for (let i = 0; i <= 12; i++) {
    const u = tunStart + (i / 12) * (tunEnd - tunStart);
    const p = curve.getPointAt(u);
    const mtn = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), i % 2 === 0 ? hillDarkMat : hillGrassMat);
    mtn.position.set(p.x, p.y + 16 + (i % 3) * 4, p.z + (i % 2 === 0 ? -4 : 4));
    mtn.scale.set(28 + (i % 2) * 8, 14 + (i % 3) * 3, 42 + (i % 2) * 10);
    staticGroup.add(mtn);
  }

  // Warm yellow sodium overhead tunnel lights inside BOTH bores (InstancedMesh)
  const tunLampPts: Array<{ x: number; y: number; z: number; yaw: number }> = [];
  for (let i = 1; i < 32; i++) {
    const u = tunStart + (i / 32) * (tunEnd - tunStart);
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    curveRightXZ(t, _r);
    const yaw = Math.atan2(t.x, t.z);
    tunLampPts.push({ x: p.x + _r.x * -3.4, y: p.y + 5.55, z: p.z + _r.z * -3.4, yaw });
    tunLampPts.push({ x: p.x + _r.x * 4.7, y: p.y + 5.45, z: p.z + _r.z * 4.7, yaw });
  }
  const tunLampInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.16, 0.45), tunnelLightMat, tunLampPts.length);
  tunLampPts.forEach((lp, i) => {
    tmpObj.position.set(lp.x, lp.y, lp.z);
    tmpObj.rotation.set(0, lp.yaw, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    tunLampInst.setMatrixAt(i, tmpObj.matrix);
  });
  tunLampInst.computeBoundingSphere();
  staticGroup.add(tunLampInst);

  // 3. GENTING SEMPAH R&R REST AREA (right AFTER the tunnel east portal at u = 0.533, x ≈ 1995!)
  {
    const uRnR = 0.533;
    const rp = curve.getPointAt(uRnR);
    const rt = curve.getTangentAt(uRnR).normalize();
    const ryaw = Math.atan2(rt.x, rt.z);
    const rGrp = new THREE.Group();
    rGrp.position.set(rp.x, rp.y, rp.z);
    rGrp.rotation.y = ryaw;
    staticGroup.add(rGrp);

    // Wide paved rest-area parking terrace north of eastbound lane (+X in local rotated frame!)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(24, 0.4, 46), concreteMat);
    pad.position.set(20.5, -0.1, 0);
    rGrp.add(pad);
    // Support embankment underneath R&R terrace
    const rSupport = new THREE.Mesh(new THREE.BoxGeometry(24, 16, 46), hillDarkMat);
    rSupport.position.set(20.5, -8.3, 0);
    rGrp.add(rSupport);
    // Main food court & convenience pavilion
    const hall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.6, 26), rnrWallMat);
    hall.position.set(25.5, 2.3, 0);
    rGrp.add(hall);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.7, 30), rnrRoofMat);
    roof.position.set(25.0, 5.0, 0);
    rGrp.add(roof);
    // Small surau dome annex
    const surau = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.0, 8.2), canopyWhiteMat);
    surau.position.set(25.5, 2.0, -18.5);
    rGrp.add(surau);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), tollRoofMat);
    dome.position.set(25.5, 4.8, -18.5);
    rGrp.add(dome);
    // Overhead sign facing highway traffic
    const rnrSignMat = new THREE.MeshStandardMaterial({
      map: createBannerTex('R&R GENTING SEMPAH', 'MEDAN SELERA · SURAU · PARKIR · 24 JAM', '#0369a1', '#facc15'),
      roughness: 0.35,
      emissive: 0x082f49,
      emissiveIntensity: 0.55,
      side: THREE.DoubleSide,
    });
    const rSign = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.0), rnrSignMat);
    rSign.position.set(17.5, 6.2, -16);
    rSign.rotation.y = Math.PI;
    rGrp.add(rSign);
  }

  // 4. GENTING HIGHLANDS & BUKIT TINGGI TURNOFF SLIP ROAD (u = 0.62, winding north into misty ridge!)
  const gentingOrigin = curve.getPointAt(0.62);
  const gentingSlipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(gentingOrigin.x - 14, gentingOrigin.y, gentingOrigin.z - 6),
    new THREE.Vector3(gentingOrigin.x + 22, gentingOrigin.y + 4, gentingOrigin.z - 34),
    new THREE.Vector3(gentingOrigin.x + 62, gentingOrigin.y + 10, gentingOrigin.z - 72),
    new THREE.Vector3(gentingOrigin.x + 98, gentingOrigin.y + 14, gentingOrigin.z - 115),
  ]);
  staticGroup.add(new THREE.Mesh(buildRoadRibbon3D(gentingSlipCurve, 22, -3.5, 3.5, 0.06, 16), asphaltMat));

  // Cool misty floating clouds hovering across the Genting Highlands & Bukit Tinggi section!
  const mistMat = new THREE.MeshBasicMaterial({
    map: createMistTex(),
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistSpecs: Array<{ x: number; y: number; z: number; sx: number; sy: number; phase: number }> = [];
  for (let i = 0; i < 28; i++) {
    const u = 0.56 + (i / 28) * 0.24;
    const p = curve.getPointAt(u);
    mistSpecs.push({
      x: p.x + (rng() - 0.5) * 60,
      y: p.y + 4.2 + rng() * 11,
      z: p.z + (rng() - 0.5) * 76,
      sx: 28 + rng() * 24,
      sy: 10 + rng() * 9,
      phase: rng() * Math.PI * 2,
    });
  }
  const mistInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mistMat, mistSpecs.length);
  mistInst.frustumCulled = false;
  dynamicGroup.add(mistInst);

  // 5. KARAK / BENTONG TOLL PLAZA (u = 0.96, transitioning onto Federal Route 8!)
  buildTollPlaza(0.96, 'EXIT 810 · BENTONG / KARAK');

  // --- Green Overhead Malaysian Highway Gantry Signboards + Distance Countdown Signboards ---
  const gantries: Array<{ u: number; top: string; bot: string; badge: string }> = [
    { u: 0.018, top: 'KARAK / BENTONG / RAUB ↑', bot: 'GOMBAK TOLL · JAM AHEAD', badge: 'E8' },
    { u: 0.16, top: 'BENTONG 18km · RAUB 32km ↑', bot: 'KEEP LEFT · LORRIES CLIMBING', badge: 'E8' },
    { u: 0.282, top: 'GENTING SEMPAH TUNNEL ↑', bot: 'SWITCH ON HEADLIGHTS · 900m', badge: 'E8' },
    { u: 0.504, top: 'R&R GENTING SEMPAH ↗', bot: 'FOOD COURT · SURAU · 120m', badge: 'R&R' },
    { u: 0.59, top: 'GENTING HIGHLANDS / BUKIT TINGGI ↗', bot: 'EXIT 803 · MISTY CURVES AHEAD', badge: 'E8' },
    { u: 0.78, top: 'BENTONG 6km · RAUB 16km ↑', bot: 'DESCENDING GRADE · USE LOW GEAR', badge: 'E8' },
    { u: 0.915, top: 'KARAK / BENTONG / RAUB ↘', bot: 'EXIT 810 · FEDERAL ROUTE 8', badge: 'E8' },
  ];
  for (const g of gantries) {
    const p = curve.getPointAt(g.u);
    const t = curve.getTangentAt(g.u).normalize();
    const yaw = Math.atan2(t.x, t.z);
    const grp = new THREE.Group();
    grp.position.set(p.x, p.y, p.z);
    grp.rotation.y = yaw;
    staticGroup.add(grp);

    for (const sx of [-HALF_W - 1.3, HALF_W + 1.3]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 7.6, 8), steelMat);
      col.position.set(sx, 3.8, 0);
      grp.add(col);
    }
    const truss = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 3.2, 0.48, 0.42), steelMat);
    truss.position.set(0, 7.3, 0);
    grp.add(truss);

    const signMat = new THREE.MeshStandardMaterial({
      map: createGantrySignTex(g.top, g.bot, g.badge),
      roughness: 0.35,
      emissive: 0x0a2e1d,
      emissiveIntensity: 0.48,
      side: THREE.DoubleSide,
    });
    const signFront = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 3.4), signMat);
    signFront.position.set(0, 7.15, -0.35);
    signFront.rotation.y = Math.PI;
    grp.add(signFront);
    const signBack = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 3.4), signMat);
    signBack.position.set(0, 7.15, 0.35);
    grp.add(signBack);
  }

  // Roadside Distance Marker Signboards counting down along Federal Route 8 to Raub!
  const route8Markers: Array<{ u: number; l1: string; l2: string }> = [
    { u: 0.14, l1: 'BANDAR RAUB   8 km', l2: 'DURIAN STALLS  ↗' },
    { u: 0.48, l1: 'BANDAR RAUB   5 km', l2: 'KAMPUNG BARU  →' },
    { u: 0.84, l1: 'BANDAR RAUB   1 km', l2: 'CNY FESTIVAL  →' },
  ];
  for (const rm of route8Markers) {
    const p = ruralCurve.getPointAt(rm.u);
    const t = ruralCurve.getTangentAt(rm.u);
    curveRightXZ(t, _r);
    const sMat = new THREE.MeshStandardMaterial({
      map: createDistanceSignTex(rm.l1, rm.l2, 'FT 8'),
      roughness: 0.4,
      emissive: 0x0a2e1d,
      emissiveIntensity: 0.38,
      side: THREE.DoubleSide,
    });
    const sg = new THREE.Group();
    sg.position.set(p.x - _r.x * 6.2, 0, p.z - _r.z * 6.2);
    sg.rotation.y = Math.atan2(t.x, t.z) + Math.PI;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 6), steelMat);
    post.position.y = 1.8;
    sg.add(post);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.0), sMat);
    plate.position.set(0, 3.4, 0);
    sg.add(plate);
    staticGroup.add(sg);
  }

  // --- Lush Green Tropical Mountain Ridges & Exposed Rock Cliffs along Karak E8 (Instanced/Low-Poly!) ---
  const treeTopPositions: Array<{ x: number; y: number; z: number; s: number }> = [];
  for (let i = 0; i <= 74; i++) {
    const u = 0.03 + (i / 74) * 0.94;
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    curveRightXZ(t, _r);

    for (const side of [-1, 1]) {
      // Clear R&R rest area (post-tunnel), Genting slip road & Toll plazas
      if (side === -1 && u > 0.495 && u < 0.575) continue;
      if (side === -1 && u > 0.59 && u < 0.68) continue;
      const inPlaza = (u > 0.02 && u < 0.07) || (u > 0.93 && u < 0.99);
      const clearance = inPlaza ? 26 : 20;
      const dist = clearance + 18 + rng() * 34;
      const hx = p.x + _r.x * side * dist;
      const hz = p.z + _r.z * side * dist;
      const rad = 26 + rng() * 20;
      const hPeak = 18 + rng() * 26 + (u > 0.32 && u < 0.78 ? 18 : 6);

      const hill = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1, 0),
        i % 2 === 0 ? hillGrassMat : hillDarkMat,
      );
      hill.position.set(hx, p.y + hPeak * 0.12 - 8, hz);
      hill.scale.set(rad * (0.95 + rng() * 0.3), hPeak * 0.72, rad * (0.9 + rng() * 0.35));
      hill.rotation.y = rng() * Math.PI;
      staticGroup.add(hill);

      if (u > 0.15 && u < 0.88 && rng() < 0.45) {
        const rx = p.x + _r.x * side * (HALF_W + 9 + rng() * 6);
        const rz = p.z + _r.z * side * (HALF_W + 9 + rng() * 6);
        const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), cliffRockMat);
        cliff.position.set(rx, p.y + 4 + rng() * 4.5, rz);
        cliff.scale.set(6.5 + rng() * 5, 5.5 + rng() * 6, 7 + rng() * 5);
        staticGroup.add(cliff);
      }

      for (let ti = 0; ti < 2; ti++) {
        treeTopPositions.push({
          x: hx + (rng() - 0.5) * rad * 1.1,
          y: p.y + 2.5 + rng() * (hPeak * 0.38),
          z: hz + (rng() - 0.5) * rad * 1.1,
          s: 3.2 + rng() * 3.4,
        });
      }
      if (u < tunStart - 0.02 || u > tunEnd + 0.02) {
        treeTopPositions.push({
          x: p.x + _r.x * side * (HALF_W + 6.5 + rng() * 7),
          y: p.y + 2.4 + rng() * 2.0,
          z: p.z + _r.z * side * (HALF_W + 6.5 + rng() * 7),
          s: 2.3 + rng() * 1.9,
        });
      }
    }
  }

  // --- Federal Route 8: Oil Palm Plantations + Roadside Durian Stalls + Kampung Sundry Shops! ---
  const palmTrunkPts: Array<{ x: number; z: number; h: number }> = [];
  for (let i = 0; i <= 26; i++) {
    const p = ruralCurve.getPointAt(i / 26);
    const t = ruralCurve.getTangentAt(i / 26);
    curveRightXZ(t, _r);
    for (const side of [-1, 1]) {
      for (let row = 0; row < 2; row++) {
        const dist = 16 + row * 12 + (rng() - 0.5) * 2.5;
        palmTrunkPts.push({
          x: p.x + _r.x * side * dist,
          z: p.z + _r.z * side * dist,
          h: 6.2 + rng() * 2.4,
        });
      }
    }
  }
  const palmTrunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 1, 6), woodPoleMat, palmTrunkPts.length);
  const palmCrownInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x2a6627, roughness: 0.9 }), palmTrunkPts.length);
  palmTrunkPts.forEach((pt, i) => {
    tmpObj.position.set(pt.x, pt.h * 0.5, pt.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, pt.h, 1);
    tmpObj.updateMatrix();
    palmTrunkInst.setMatrixAt(i, tmpObj.matrix);

    tmpObj.position.set(pt.x, pt.h + 0.3, pt.z);
    tmpObj.rotation.set(0, i * 0.9, 0);
    tmpObj.scale.set(3.4, 1.35, 3.4);
    tmpObj.updateMatrix();
    palmCrownInst.setMatrixAt(i, tmpObj.matrix);
  });
  palmTrunkInst.computeBoundingSphere();
  palmCrownInst.computeBoundingSphere();
  staticGroup.add(palmTrunkInst, palmCrownInst);

  // Roadside Durian Stalls & Kampung Sundry Shops along Federal Route 8
  const durianSignMat = new THREE.MeshStandardMaterial({
    map: createBannerTex('DURIAN RAUB · MUSANG KING', 'SEGAR DARI DUSUN · RM / KG', '#991b1b', '#fde047'),
    roughness: 0.4,
    emissive: 0x3b0a0a,
    emissiveIntensity: 0.38,
    side: THREE.DoubleSide,
  });
  const kedaiSignMat = new THREE.MeshStandardMaterial({
    map: createBannerTex('KEDAI RUNCIT KAMPUNG', 'MINUMAN · AIS · KUIH MUIH', '#1d4ed8', '#fef08a'),
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const stallDefs: Array<{ u: number; side: -1 | 1; kind: 'durian' | 'kedai' }> = [
    { u: 0.22, side: 1, kind: 'durian' },
    { u: 0.38, side: -1, kind: 'kedai' },
    { u: 0.58, side: 1, kind: 'durian' },
    { u: 0.74, side: -1, kind: 'durian' },
  ];
  for (const st of stallDefs) {
    const p = ruralCurve.getPointAt(st.u);
    const t = ruralCurve.getTangentAt(st.u);
    curveRightXZ(t, _r);
    const sg = new THREE.Group();
    sg.position.set(p.x + _r.x * st.side * 8.2, 0, p.z + _r.z * st.side * 8.2);
    sg.rotation.y = Math.atan2(t.x, t.z) + (st.side === 1 ? -Math.PI / 2 : Math.PI / 2);
    staticGroup.add(sg);

    if (st.kind === 'durian') {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 3.8), barrierRedMat);
      roof.position.set(0, 2.75, 0);
      sg.add(roof);
      for (const px of [-3.3, 3.3]) {
        for (const pz of [-1.6, 1.6]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.75, 5), steelMat);
          leg.position.set(px, 1.38, pz);
          sg.add(leg);
        }
      }
      const table = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.85, 1.6), woodPoleMat);
      table.position.set(0, 0.42, 0.3);
      sg.add(table);
      // Pile of spiky green Musang King durians!
      for (let di = 0; di < 14; di++) {
        const d = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), durianMat);
        d.position.set(-2.3 + (di % 7) * 0.72, 0.98 + Math.floor(di / 7) * 0.28, 0.15 + (rng() - 0.5) * 0.5);
        sg.add(d);
      }
      const bn = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.15), durianSignMat);
      bn.position.set(0, 3.35, -1.85);
      bn.rotation.y = Math.PI;
      sg.add(bn);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(7.4, 3.3, 4.8), shopWallMat);
      body.position.set(0, 1.65, 0);
      sg.add(body);
      const rf = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.25, 6.2), shopZincMat);
      rf.position.set(0, 3.4, -0.4);
      rf.rotation.x = -0.14;
      sg.add(rf);
      const bn = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.2), kedaiSignMat);
      bn.position.set(0, 2.9, -2.55);
      bn.rotation.y = Math.PI;
      sg.add(bn);
    }
  }

  // Rainforest Canopy Crowns (InstancedMesh)
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const canopyInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), canopyMat, treeTopPositions.length);
  const foliageCols = [0x1e5628, 0x2a6b2d, 0x3b7a33, 0x1b4d24, 0x457d36];
  const _col = new THREE.Color();
  treeTopPositions.forEach((tp, idx) => {
    tmpObj.position.set(tp.x, tp.y, tp.z);
    tmpObj.rotation.set(rng() * 0.4, rng() * Math.PI, rng() * 0.4);
    tmpObj.scale.set(tp.s, tp.s * (0.72 + rng() * 0.28), tp.s);
    tmpObj.updateMatrix();
    canopyInst.setMatrixAt(idx, tmpObj.matrix);
    _col.setHex(foliageCols[idx % foliageCols.length]);
    canopyInst.setColorAt(idx, _col);
  });
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  canopyInst.computeBoundingSphere();
  staticGroup.add(canopyInst);

  // Rural utility poles & overhead wires along Federal Route 8
  const ruralPoles: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const p = ruralCurve.getPointAt(i / 18);
    const polePt = new THREE.Vector3(p.x, 0, p.z - 5.2);
    ruralPoles.push(polePt);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.4, 6), woodPoleMat);
    pole.position.set(polePt.x, 3.2, polePt.z);
    staticGroup.add(pole);
    if (i > 0) {
      const prev = ruralPoles[i - 1];
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(prev.x, 6.1, prev.z),
        new THREE.Vector3((prev.x + polePt.x) * 0.5, 5.25, (prev.z + polePt.z) * 0.5),
        new THREE.Vector3(polePt.x, 6.1, polePt.z),
      ]);
      staticGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 6, 0.03, 4, false), wireMat));
    }
  }

  // --- Tall Concrete Highway Streetlights (elevated along curve y, skipping inside tunnel!) ---
  const lampPts: Array<{ x: number; y: number; z: number; yaw: number; side: number }> = [];
  for (let i = 1; i < 64; i++) {
    const u = i / 64;
    if (u >= tunStart - 0.01 && u <= tunEnd + 0.01) continue;
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    curveRightXZ(t, _r);
    const yaw = Math.atan2(t.x, t.z);
    const side = i % 2 === 0 ? 1 : -1;
    lampPts.push({
      x: p.x + _r.x * side * (HALF_W + 1.5),
      y: p.y,
      z: p.z + _r.z * side * (HALF_W + 1.5),
      yaw,
      side,
    });
  }
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.22, 9.5, 6), concreteMat, lampPts.length);
  const armInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), steelMat, lampPts.length);
  const bulbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.16, 0.36), lampBulbMat, lampPts.length);
  lampPts.forEach((lp, i) => {
    tmpObj.position.set(lp.x, lp.y + 4.75, lp.z);
    tmpObj.rotation.set(0, lp.yaw, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    poleInst.setMatrixAt(i, tmpObj.matrix);

    const inwardX = Math.cos(lp.yaw) * -lp.side;
    const inwardZ = -Math.sin(lp.yaw) * -lp.side;
    tmpObj.position.set(lp.x + inwardX * 1.15, lp.y + 9.35, lp.z + inwardZ * 1.15);
    tmpObj.updateMatrix();
    armInst.setMatrixAt(i, tmpObj.matrix);

    tmpObj.position.set(lp.x + inwardX * 2.15, lp.y + 9.22, lp.z + inwardZ * 2.15);
    tmpObj.updateMatrix();
    bulbInst.setMatrixAt(i, tmpObj.matrix);
  });
  poleInst.computeBoundingSphere();
  armInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  staticGroup.add(poleInst, armInst, bulbInst);

  // --- Dynamic Peak-Hour Balik Kampung Traffic Jam (156 Malaysian Cars, MPVs, Lorries & Coaches!) ---
  const jamCars: JamCarEntity[] = [];
  const carTypes: VehicleType[] = [
    'myvi', 'saga', 'axia', 'vios', 'city', 's70', 'myvi_rs',
    'sedan', 'escalade', 'grab', 'semi', 'coach', 'bus', 'escalade',
  ];
  const carColors = [
    0xf8fafc, 0xcbd5e1, 0x94a3b8, 0x1e293b, 0x991b1b,
    0xdc2626, 0x1d4ed8, 0x0f766e, 0xd97706, 0x334155,
  ];
  const laneCounts = [68, 64, 24];
  for (let li = 0; li < JAM_LANES.length; li++) {
    const count = laneCounts[li];
    for (let ci = 0; ci < count; ci++) {
      const u = 0.02 + (ci / count) * 0.955 + (rng() - 0.5) * 0.0016;
      const clampedU = THREE.MathUtils.clamp(u, 0.015, 0.985);
      // Heavy slow climbing lorries/coaches mostly in lane 0 (leftmost eastbound lane)
      let vType: VehicleType;
      if (li === 0 && ci % 7 === 2) vType = 'semi';
      else if (li === 0 && ci % 11 === 5) vType = 'coach';
      else if (li === 1 && ci % 8 === 4) vType = 'escalade';
      else vType = carTypes[Math.floor(rng() * 10)];

      const rig = buildVehicleModel(vType, carColors[Math.floor(rng() * carColors.length)]);
      optimizeVehicleMeshCount(rig.group, undefined, true);
      dynamicGroup.add(rig.group);
      const isHeavy = vType === 'semi' || vType === 'coach' || vType === 'bus';
      // Golden-ratio distribution guarantees uniform thinning across the whole highway during off-peak!
      const densityRank = ((ci * 0.61803398875 + li * 0.27) % 1);
      jamCars.push({
        group: rig.group,
        laneIdx: li,
        u: clampedU,
        speed: JAM_LANES[li].baseSpeed * (isHeavy ? 0.45 : 0.65),
        hasHazard: (ci % 9 === 3 && li < 2) || (isHeavy && ci % 3 === 0),
        braking: li < 2,
        isHeavy,
        active: true,
        densityRank,
        squeezeAmp: !isHeavy && ci % 5 === 1 ? 0.58 + rng() * 0.28 : 0.08,
        squeezePhase: rng() * Math.PI * 2,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        halfW: Math.max(0.95, rig.width * 0.5),
        halfL: Math.max(2.05, rig.length * 0.5),
      });
    }
  }

  // Light Federal Route 8 kampung/balik-kampung traffic heading into Raub!
  const route8Cars: Array<{ group: THREE.Group; u: number; dir: 1 | -1; speed: number; x: number; z: number; yaw: number; halfW: number; halfL: number }> = [];
  for (let i = 0; i < 10; i++) {
    const rig = buildVehicleModel(carTypes[i % 9], carColors[(i * 3) % carColors.length]);
    optimizeVehicleMeshCount(rig.group, undefined, true);
    dynamicGroup.add(rig.group);
    route8Cars.push({
      group: rig.group,
      u: (i / 10) * 0.92 + 0.04,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 7.5 + (i % 3) * 1.4,
      x: 0,
      z: 0,
      yaw: 0,
      halfW: Math.max(0.95, rig.width * 0.5),
      halfL: Math.max(2.05, rig.length * 0.5),
    });
  }

  // Pre-sample highway centerline for super-fast guardrail clamping & slope pitch queries
  const centerlineSamples: Array<{ x: number; y: number; z: number; tx: number; ty: number; tz: number; rx: number; rz: number }> = [];
  const _smpPt = new THREE.Vector3();
  const _smpTan = new THREE.Vector3();
  const _smpRight = new THREE.Vector3();
  for (let i = 0; i <= 220; i++) {
    const u = i / 220;
    curve.getPointAt(u, _smpPt);
    curve.getTangentAt(u, _smpTan).normalize();
    curveRightXZ(_smpTan, _smpRight);
    centerlineSamples.push({
      x: _smpPt.x, y: _smpPt.y, z: _smpPt.z,
      tx: _smpTan.x, ty: _smpTan.y, tz: _smpTan.z,
      rx: _smpRight.x, rz: _smpRight.z,
    });
  }
  const ruralSamples: Array<{ x: number; z: number; tx: number; tz: number; rx: number; rz: number }> = [];
  for (let i = 0; i <= 80; i++) {
    const u = i / 80;
    ruralCurve.getPointAt(u, _smpPt);
    ruralCurve.getTangentAt(u, _smpTan).normalize();
    curveRightXZ(_smpTan, _smpRight);
    ruralSamples.push({
      x: _smpPt.x, z: _smpPt.z,
      tx: _smpTan.x, tz: _smpTan.z,
      rx: _smpRight.x, rz: _smpRight.z,
    });
  }
  const maxCanopyCount = canopyInst.count;
  const maxPalmCount = palmTrunkInst.count;
  let lastQualityApplied: GraphicsQuality | null = null;
  let mistAccum = 0;
  let lightUpdateAccum = 0;
  const sampleCenterline = (u: number, ptOut: THREE.Vector3, tanOut: THREE.Vector3, rightOut: THREE.Vector3) => {
    const f = THREE.MathUtils.clamp(u, 0, 1) * (centerlineSamples.length - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(centerlineSamples.length - 1, i0 + 1);
    const t = f - i0;
    const a = centerlineSamples[i0];
    const b = centerlineSamples[i1];
    ptOut.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
    tanOut.set(a.tx + (b.tx - a.tx) * t, a.ty + (b.ty - a.ty) * t, a.tz + (b.tz - a.tz) * t);
    rightOut.set(a.rx + (b.rx - a.rx) * t, 0, a.rz + (b.rz - a.rz) * t);
  };
  const sampleRural = (u: number, ptOut: THREE.Vector3, tanOut: THREE.Vector3, rightOut: THREE.Vector3) => {
    const f = THREE.MathUtils.clamp(u, 0, 1) * (ruralSamples.length - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(ruralSamples.length - 1, i0 + 1);
    const t = f - i0;
    const a = ruralSamples[i0];
    const b = ruralSamples[i1];
    ptOut.set(a.x + (b.x - a.x) * t, 0, a.z + (b.z - a.z) * t);
    tanOut.set(a.tx + (b.tx - a.tx) * t, 0, a.tz + (b.tz - a.tz) * t);
    rightOut.set(a.rx + (b.rx - a.rx) * t, 0, a.rz + (b.rz - a.rz) * t);
  };

  // Named highway segments used by live Waze/Google Maps-style Phone GPS telemetry
  const SEGMENT_DEFS: Array<{ id: string; label: string; u0: number; u1: number; baseDelayMin: number }> = [
    { id: 'gombak', label: 'Gombak Toll Plaza', u0: 0.0, u1: 0.1, baseDelayMin: 6 },
    { id: 'climb', label: 'Titiwangsa Uphill', u0: 0.1, u1: 0.305, baseDelayMin: 7 },
    { id: 'tunnel', label: 'Genting Sempah Tunnel', u0: 0.305, u1: 0.488, baseDelayMin: 10 },
    { id: 'sempah_rnr', label: 'Genting Sempah R&R', u0: 0.488, u1: 0.568, baseDelayMin: 4 },
    { id: 'genting_exit', label: 'Genting Highlands Exit', u0: 0.568, u1: 0.67, baseDelayMin: 6 },
    { id: 'bukit_tinggi', label: 'Bukit Tinggi Ridge', u0: 0.67, u1: 0.77, baseDelayMin: 5 },
    { id: 'descent', label: 'Pahang Descent', u0: 0.77, u1: 0.9, baseDelayMin: 4 },
    { id: 'bentong', label: 'Karak / Bentong Toll', u0: 0.9, u1: 1.0, baseDelayMin: 5 },
  ];
  const segmentEndpoints = SEGMENT_DEFS.map((seg) => {
    const p0 = new THREE.Vector3();
    const p1 = new THREE.Vector3();
    curve.getPointAt(seg.u0, p0);
    curve.getPointAt(seg.u1, p1);
    return { ...seg, x0: p0.x, z0: p0.z, x1: p1.x, z1: p1.z };
  });

  // Shared glowing RED brake lights + halos + AMBER hazard lights
  const brakeLensMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
  const brakeHaloMat = new THREE.MeshBasicMaterial({
    map: createBrakeGlowTex(),
    transparent: true,
    opacity: 0.74,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const hazardMat = new THREE.MeshBasicMaterial({ color: 0xffaa1c });

  const brakeLensInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), brakeLensMat, jamCars.length * 2);
  const brakeHaloInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.05, 0.62), brakeHaloMat, jamCars.length * 2);
  const hazardInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.16, 0.1), hazardMat, jamCars.length * 2);
  brakeLensInst.frustumCulled = false;
  brakeHaloInst.frustumCulled = false;
  hazardInst.frustumCulled = false;
  dynamicGroup.add(brakeLensInst, brakeHaloInst, hazardInst);

  const _pt = new THREE.Vector3();
  const _tan = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _lightPos = new THREE.Object3D();
  const laneBuckets: JamCarEntity[][] = JAM_LANES.map(() => []);
  jamCars.forEach((c) => laneBuckets[c.laneIdx].push(c));

  let curPeakFactor = 0.85;
  let curPeakLabel = 'CNY Eve Peak · Balik Kampung Jam';
  let hornTimer = 2.8;
  let cachedSnapshot: HighwayTrafficSnapshot = {
    peakFactor: curPeakFactor,
    peakLabel: curPeakLabel,
    activeCars: 0,
    totalCars: jamCars.length,
    avgSpeedKmh: 0,
    totalDelayMin: 0,
    worstSegmentLabel: null,
    segments: [],
  };

  const buildSnapshot = (): HighwayTrafficSnapshot => {
    const segSums = segmentEndpoints.map(() => ({ speedSum: 0, count: 0, braking: 0 }));
    let activeTotal = 0;
    let speedTotal = 0;
    for (let i = 0; i < jamCars.length; i++) {
      const c = jamCars[i];
      if (!c.active || c.laneIdx >= 2) continue;
      activeTotal++;
      speedTotal += c.speed * 3.6;
      for (let s = 0; s < segmentEndpoints.length; s++) {
        const seg = segmentEndpoints[s];
        if (c.u >= seg.u0 && c.u <= seg.u1) {
          segSums[s].speedSum += c.speed * 3.6;
          segSums[s].count++;
          if (c.braking) segSums[s].braking++;
          break;
        }
      }
    }

    let totalDelayMin = 0;
    let worstDelay = -1;
    let worstLabel: string | null = null;
    const segments: HighwaySegmentStatus[] = segmentEndpoints.map((seg, i) => {
      const st = segSums[i];
      const avgKmh = st.count > 0 ? st.speedSum / st.count : 88;
      // Combine actual car speeds & brake ratio with peak factor for authentic live Waze colors
      const level: 'clear' | 'moderate' | 'jam' =
        avgKmh < 16 || (st.count >= 6 && st.braking / st.count > 0.65)
          ? 'jam'
          : avgKmh < 38 || curPeakFactor > 0.52
            ? 'moderate'
            : 'clear';
      const delayMin =
        level === 'jam'
          ? Math.max(2, Math.round(seg.baseDelayMin * (0.65 + curPeakFactor * 0.55)))
          : level === 'moderate'
            ? Math.max(1, Math.round(seg.baseDelayMin * 0.35 * curPeakFactor))
            : 0;
      totalDelayMin += delayMin;
      if (delayMin > worstDelay && delayMin >= 2) {
        worstDelay = delayMin;
        worstLabel = seg.label;
      }
      return {
        id: seg.id,
        label: seg.label,
        u0: seg.u0,
        u1: seg.u1,
        x0: seg.x0,
        z0: seg.z0,
        x1: seg.x1,
        z1: seg.z1,
        level,
        avgSpeedKmh: Math.round(avgKmh),
        carCount: st.count,
        delayMin,
      };
    });

    // Append Federal Route 8 (mostly clear unless peak Balik Kampung overflow!)
    const r8AvgKmh = route8Cars.reduce((a, c) => a + c.speed * 3.6, 0) / Math.max(1, route8Cars.length);
    const r8Level: 'clear' | 'moderate' | 'jam' = curPeakFactor > 0.85 ? 'moderate' : 'clear';
    const r8Delay = r8Level === 'moderate' ? 2 : 0;
    totalDelayMin += r8Delay;
    segments.push({
      id: 'route_8',
      label: 'Federal Route 8',
      u0: 1.0,
      u1: 1.2,
      x0: RAUB_RURAL_ROAD_PTS[0][0],
      z0: RAUB_RURAL_ROAD_PTS[0][1],
      x1: RAUB_RURAL_ROAD_PTS[RAUB_RURAL_ROAD_PTS.length - 1][0],
      z1: RAUB_RURAL_ROAD_PTS[RAUB_RURAL_ROAD_PTS.length - 1][1],
      level: r8Level,
      avgSpeedKmh: Math.round(r8AvgKmh * (r8Level === 'moderate' ? 0.8 : 1.35)),
      carCount: route8Cars.length,
      delayMin: r8Delay,
    });

    return {
      peakFactor: curPeakFactor,
      peakLabel: curPeakLabel,
      activeCars: activeTotal,
      totalCars: jamCars.filter((c) => c.laneIdx < 2).length,
      avgSpeedKmh: activeTotal > 0 ? Math.round(speedTotal / activeTotal) : 78,
      totalDelayMin,
      worstSegmentLabel: worstLabel,
      segments,
    };
  };

  let snapshotTimer = 0;

  const update = (
    time: number,
    dt: number,
    nightFactor: number,
    camX: number,
    camZ: number,
    timeHour = 17.75,
    override: HighwayTrafficOverride = 'auto',
    userDensity = 1.0,
    callbacks?: HighwayUpdateCallbacks,
    quality: GraphicsQuality = 'low',
  ) => {
    if (quality !== lastQualityApplied) {
      lastQualityApplied = quality;
      const treeRatio = quality === 'low' ? 0.48 : quality === 'medium' ? 0.78 : 1.0;
      canopyInst.count = Math.max(12, Math.floor(maxCanopyCount * treeRatio));
      palmTrunkInst.count = Math.max(8, Math.floor(maxPalmCount * treeRatio));
      palmCrownInst.count = Math.max(8, Math.floor(maxPalmCount * treeRatio));
    }

    const pk = computeKarakPeakFactor(timeHour, override);
    curPeakFactor = pk.factor;
    curPeakLabel = pk.label;

    const qualityDensityCap = quality === 'low' ? 0.68 : 1.0;
    const activeRatio = THREE.MathUtils.clamp((0.26 + curPeakFactor * 0.74) * THREE.MathUtils.clamp(userDensity, 0.25, 1.0) * qualityDensityCap, 0.2, 1.0);
    const speedScale = THREE.MathUtils.lerp(6.2, 0.65, curPeakFactor);
    const minGapU = (curPeakFactor > 0.65 ? 9.8 : 13.0) / totalLen;

    // Tight zone-based visibility culling for E8 & Route 8 based on Graphics preset
    const hwMinX = quality === 'low' ? 500 : 420;
    const hwMaxX = quality === 'low' ? 3880 : 3980;
    const nearHighway = camX >= hwMinX && camX <= hwMaxX;
    dynamicGroup.visible = nearHighway;
    mistInst.visible = nearHighway && quality !== 'low';

    const blinkOn = Math.floor(time * 2.1) % 2 === 0;
    if (nearHighway && quality !== 'low') {
      brakeHaloMat.opacity = 0.46 + nightFactor * 0.5;
      mistAccum += dt;
      if (mistAccum >= 0.1) {
        mistAccum = 0;
        for (let i = 0; i < mistSpecs.length; i++) {
          const ms = mistSpecs[i];
          tmpObj.position.set(
            ms.x + Math.sin(time * 0.18 + ms.phase) * 10,
            ms.y + Math.sin(time * 0.25 + ms.phase) * 1.1,
            ms.z + Math.cos(time * 0.15 + ms.phase) * 8,
          );
          tmpObj.rotation.set(0, Math.atan2(camX - ms.x, camZ - ms.z), 0);
          tmpObj.scale.set(ms.sx, ms.sy, 1);
          tmpObj.updateMatrix();
          mistInst.setMatrixAt(i, tmpObj.matrix);
        }
        mistInst.instanceMatrix.needsUpdate = true;
      }
    }

    // Update lane active sets & smooth stop-and-go jam waves (lightweight scalar math for live GPS!)
    for (let li = 0; li < laneBuckets.length; li++) {
      const lane = JAM_LANES[li];
      const bucket = laneBuckets[li];
      const activeList: JamCarEntity[] = [];
      for (let i = 0; i < bucket.length; i++) {
        const car = bucket[i];
        const laneRatio = li === 2 ? Math.max(0.32, activeRatio * 0.85) : activeRatio;
        car.active = car.densityRank <= laneRatio;
        if (car.active) activeList.push(car);
        else car.group.visible = false;
      }

      for (let i = 0; i < activeList.length; i++) {
        const car = activeList[i];
        const wave = Math.sin(time * 0.55 + car.u * 28.0 + lane.phase);
        const jamCrawl = lane.dir === 1
          ? THREE.MathUtils.clamp(wave * 0.68 + 0.34, 0, 1)
          : THREE.MathUtils.clamp(wave * 0.35 + 0.78, 0.28, 1);
        const crawlFactor = THREE.MathUtils.lerp(0.95, jamCrawl, curPeakFactor);

        let tooClose = false;
        if (activeList.length > 1) {
          const nIdx = (i + (lane.dir === 1 ? 1 : activeList.length - 1)) % activeList.length;
          let gap = (activeList[nIdx].u - car.u) * lane.dir;
          if (gap < 0) gap += 0.97;
          if (gap < minGapU) tooClose = true;
        }
        const gradeSlow = car.isHeavy && car.u > 0.08 && car.u < 0.36 ? 0.55 : 1.0;
        const targetSpd = tooClose ? 0 : lane.baseSpeed * speedScale * crawlFactor * gradeSlow;
        car.speed = THREE.MathUtils.damp(car.speed, targetSpd, tooClose ? 6.5 : 2.6, dt);
        car.braking = lane.dir === 1 && (tooClose || (curPeakFactor > 0.55 && (car.speed < lane.baseSpeed * 0.6 || wave < 0.08)));

        car.u += (lane.dir * car.speed * dt) / totalLen;
        if (car.u > 0.985) car.u -= 0.96;
        if (car.u < 0.015) car.u += 0.96;
      }
    }

    if (nearHighway && curPeakFactor > 0.6 && callbacks?.onTrafficHorn) {
      hornTimer -= dt;
      if (hornTimer <= 0) {
        hornTimer = THREE.MathUtils.lerp(5.8, 2.2, curPeakFactor) + Math.random() * 2.5;
        let nearest = 999;
        for (let i = 0; i < jamCars.length; i += 4) {
          const c = jamCars[i];
          if (!c.active || c.laneIdx >= 2) continue;
          const d = Math.hypot(c.x - camX, c.z - camZ);
          if (d < nearest) nearest = d;
        }
        if (nearest < 65) callbacks.onTrafficHorn(nearest);
      }
    }

    if (nearHighway) {
      const carCullDist = quality === 'low' ? 128 : quality === 'medium' ? 195 : 265;
      const carCullSq = carCullDist * carCullDist;
      const r8CullSq = (quality === 'low' ? 125 : 240) ** 2;
      lightUpdateAccum += dt;
      const updateLightsNow = lightUpdateAccum >= 0.05;
      if (updateLightsNow) lightUpdateAccum = 0;
      let brakeCount = 0;
      let hazCount = 0;

      for (let i = 0; i < jamCars.length; i++) {
        const car = jamCars[i];
        if (!car.active) continue;
        const lane = JAM_LANES[car.laneIdx];
        sampleCenterline(car.u, _pt, _tan, _right);

        const squeeze = lane.dir === 1 && curPeakFactor > 0.55
          ? Math.sin(time * 0.35 + car.squeezePhase) * car.squeezeAmp * curPeakFactor
          : 0;
        const lat = lane.offset + squeeze;
        const wx = _pt.x + _right.x * lat;
        const wz = _pt.z + _right.z * lat;
        const wy = _pt.y + 0.08;

        car.x = wx;
        car.y = wy;
        car.z = wz;

        const distSq = (wx - camX) * (wx - camX) + (wz - camZ) * (wz - camZ);
        const visible = distSq < carCullSq;
        car.group.visible = visible;
        if (!visible) continue;

        const yaw = Math.atan2(_tan.x * lane.dir, _tan.z * lane.dir);
        const horiz = Math.hypot(_tan.x, _tan.z) || 1;
        const pitch = -Math.atan2(_tan.y * lane.dir, horiz);
        car.yaw = yaw;
        car.pitch = pitch;

        car.group.position.set(wx, wy, wz);
        car.group.rotation.order = 'YXZ';
        car.group.rotation.set(pitch, yaw, 0);

        if (updateLightsNow) {
          const fwdX = Math.sin(yaw);
          const fwdZ = Math.cos(yaw);
          const rightX = Math.cos(yaw);
          const rightZ = -Math.sin(yaw);
          const rearZ = -car.halfL - 0.04;

          if (car.braking) {
            for (const sx of [-0.66, 0.66]) {
              const lx = wx + fwdX * rearZ + rightX * sx;
              const lz = wz + fwdZ * rearZ + rightZ * sx;
              _lightPos.position.set(lx, wy + 0.85, lz);
              _lightPos.rotation.set(0, yaw, 0);
              _lightPos.scale.set(1, 1, 1);
              _lightPos.updateMatrix();
              brakeLensInst.setMatrixAt(brakeCount, _lightPos.matrix);

              if (quality !== 'low') {
                _lightPos.position.set(lx - fwdX * 0.14, wy + 0.85, lz - fwdZ * 0.14);
                _lightPos.updateMatrix();
                brakeHaloInst.setMatrixAt(brakeCount, _lightPos.matrix);
              }
              brakeCount++;
            }
          }
          if (car.hasHazard && blinkOn) {
            for (const sx of [-0.74, 0.74]) {
              const hx = wx + fwdX * rearZ + rightX * sx;
              const hz = wz + fwdZ * rearZ + rightZ * sx;
              _lightPos.position.set(hx, wy + 0.82, hz);
              _lightPos.rotation.set(0, yaw, 0);
              _lightPos.scale.set(1, 1, 1);
              _lightPos.updateMatrix();
              hazardInst.setMatrixAt(hazCount++, _lightPos.matrix);
            }
          }
        }
      }

      if (updateLightsNow) {
        brakeLensInst.count = brakeCount;
        brakeHaloInst.count = quality === 'low' ? 0 : brakeCount;
        hazardInst.count = hazCount;
        brakeLensInst.instanceMatrix.needsUpdate = true;
        if (quality !== 'low') brakeHaloInst.instanceMatrix.needsUpdate = true;
        hazardInst.instanceMatrix.needsUpdate = true;
      }

      // Federal Route 8 flowing traffic (O(1) pre-sampled spline!)
      const r8SpeedMult = THREE.MathUtils.lerp(1.35, 0.68, curPeakFactor);
      for (let i = 0; i < route8Cars.length; i++) {
        const rc = route8Cars[i];
        rc.u += (rc.dir * rc.speed * r8SpeedMult * dt) / ruralLen;
        if (rc.u > 0.98) rc.u = 0.02;
        if (rc.u < 0.02) rc.u = 0.98;
        sampleRural(rc.u, _pt, _tan, _right);
        const lat = rc.dir === 1 ? -1.85 : 1.85;
        rc.x = _pt.x + _right.x * lat;
        rc.z = _pt.z + _right.z * lat;
        const vis = (rc.x - camX) ** 2 + (rc.z - camZ) ** 2 < r8CullSq;
        rc.group.visible = vis;
        if (vis) {
          rc.yaw = Math.atan2(_tan.x * rc.dir, _tan.z * rc.dir);
          rc.group.position.set(rc.x, 0.08, rc.z);
          rc.group.rotation.set(0, rc.yaw, 0);
        }
      }
    }

    snapshotTimer -= dt;
    if (snapshotTimer <= 0) {
      snapshotTimer = 0.45;
      cachedSnapshot = buildSnapshot();
    }
  };

  const clampToGuardrail = (x: number, z: number, pad: number): GuardrailClampResult => {
    // Allow generous open apron around Genting Sempah R&R (x: 1962..2038, z: -62..-4) & Toll Plazas
    if (x < 625 || x > 3155) return { hit: false, x, z, nx: 0, nz: 0 };
    if (x >= 1962 && x <= 2038 && z < -4 && z > -62) return { hit: false, x, z, nx: 0, nz: 0 };
    if ((x >= 680 && x <= 760) || (x >= 3045 && x <= 3130)) return { hit: false, x, z, nx: 0, nz: 0 };

    let bestDistSq = Infinity;
    let bestIdx = 0;
    for (let i = 0; i < centerlineSamples.length; i++) {
      const s = centerlineSamples[i];
      const dx = x - s.x;
      const dz = z - s.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    if (bestDistSq > 32 * 32) return { hit: false, x, z, nx: 0, nz: 0 };
    const s = centerlineSamples[bestIdx];
    const lat = (x - s.x) * s.rx + (z - s.z) * s.rz;
    const maxLat = HALF_W - Math.max(0.95, pad * 0.85);
    if (Math.abs(lat) > maxLat) {
      const sign = lat >= 0 ? 1 : -1;
      const push = Math.abs(lat) - maxLat;
      return {
        hit: true,
        x: x - s.rx * sign * push,
        z: z - s.rz * sign * push,
        nx: -s.rx * sign,
        nz: -s.rz * sign,
      };
    }
    return { hit: false, x, z, nx: 0, nz: 0 };
  };

  const getSlopePitchAt = (x: number, z: number, yaw: number): number => {
    if (x < 605 || x > 3180) return 0;
    let bestDistSq = Infinity;
    let bestIdx = 0;
    for (let i = 0; i < centerlineSamples.length; i++) {
      const s = centerlineSamples[i];
      const dx = x - s.x;
      const dz = z - s.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    if (bestDistSq > 26 * 26) return 0;
    const s = centerlineSamples[bestIdx];
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const dot = fx * s.tx + fz * s.tz;
    const horiz = Math.hypot(s.tx, s.tz) || 1;
    return THREE.MathUtils.clamp(-Math.atan2(s.ty, horiz) * dot, -0.14, 0.14);
  };

  const isBlockedByJamCar = (x: number, z: number, pad: number, y = 0): boolean => {
    for (let i = 0; i < jamCars.length; i++) {
      const c = jamCars[i];
      if (!c.active || !c.group.visible || Math.abs(c.y - y) > 3.2) continue;
      const dx = x - c.x;
      const dz = z - c.z;
      if (Math.abs(dx) > c.halfL + pad + 1 || Math.abs(dz) > c.halfL + pad + 1) continue;
      const sY = Math.sin(c.yaw);
      const cY = Math.cos(c.yaw);
      const localZ = dx * sY + dz * cY;
      const localX = dx * cY - dz * sY;
      if (Math.abs(localX) < c.halfW + pad && Math.abs(localZ) < c.halfL + pad) return true;
    }
    for (let i = 0; i < route8Cars.length; i++) {
      const c = route8Cars[i];
      if (!c.group.visible || y > 3.2) continue;
      const dx = x - c.x;
      const dz = z - c.z;
      if (Math.abs(dx) > c.halfL + pad + 1 || Math.abs(dz) > c.halfL + pad + 1) continue;
      const sY = Math.sin(c.yaw);
      const cY = Math.cos(c.yaw);
      const localZ = dx * sY + dz * cY;
      const localX = dx * cY - dz * sY;
      if (Math.abs(localX) < c.halfW + pad && Math.abs(localZ) < c.halfL + pad) return true;
    }
    return false;
  };

  update(0, 0.016, 0.45, 720, 0, 17.75, 'auto', 1.0);
  cachedSnapshot = buildSnapshot();

  return {
    staticGroup,
    dynamicGroup,
    solidBoxes,
    emissiveMaterials,
    isBlockedByJamCar,
    clampToGuardrail,
    getSlopePitchAt,
    getTrafficSnapshot: () => cachedSnapshot,
    update,
  };
}
