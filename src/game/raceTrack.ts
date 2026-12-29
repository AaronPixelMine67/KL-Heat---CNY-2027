import type { PrototypeVehicleType, RimStyle } from './types';

export const RACE_TRACK_CENTER = { x: 0, z: -720 };
export const RACE_TRACK_WIDTH = 18;
export const RACE_TOTAL_LAPS = 3;

export interface PrototypeCarSpec {
  id: PrototypeVehicleType;
  name: string;
  brand: string;
  year: number;
  tagline: string;
  powertrain: string;
  powerHp: number;
  topSpeedKmh: number;
  accel0To100: string;
  handlingScore: number;
  defaultPaintHex: number;
  accentHex: number;
  liveryStripeHex: number;
  rimHex: number;
  rimStyle: RimStyle;
  maxSpeedUnits: number; // internal driving speed cap
  accelUnits: number;
  turnRate: number;
}

export const PROTOTYPE_CARS: PrototypeCarSpec[] = [
  {
    id: 'sertrak29',
    name: 'Praton SerTrak 2029',
    brand: 'Praton Motorsport',
    year: 2029,
    tagline: 'LMP1 Hybrid Endurance Prototype',
    powertrain: '3.6L Twin-Turbo V8 + E-Boost',
    powerHp: 940,
    topSpeedKmh: 378,
    accel0To100: '2.05 s',
    handlingScore: 96,
    defaultPaintHex: 0xc8102e, // Festive Crimson Red
    accentHex: 0xf5c542, // Imperial Gold
    liveryStripeHex: 0x111827,
    rimHex: 0xd4af37,
    rimStyle: 'forged_ring',
    maxSpeedUnits: 62,
    accelUnits: 34,
    turnRate: 2.35,
  },
  {
    id: 'dabest29',
    name: 'Perotiga DaBest 2029',
    brand: 'Perotiga Racing Lab',
    year: 2029,
    tagline: 'Quad-Motor Active-Aero EV Prototype',
    powertrain: 'Quad-Motor EV · Torque Vectoring',
    powerHp: 880,
    topSpeedKmh: 366,
    accel0To100: '1.85 s',
    handlingScore: 99,
    defaultPaintHex: 0x06b6d4, // Petronas Electric Cyan
    accentHex: 0xffffff,
    liveryStripeHex: 0x0f172a,
    rimHex: 0x1e293b,
    rimStyle: 'aero',
    maxSpeedUnits: 59.5,
    accelUnits: 39,
    turnRate: 2.55,
  },
  {
    id: 'genetik30',
    name: 'Bafovi Genetik 2030',
    brand: 'Bafovi Hyperworks',
    year: 2030,
    tagline: 'Next-Gen Hydrogen-Hybrid Hyper GT',
    powertrain: 'H₂-Hybrid V10 · 1,050 HP',
    powerHp: 1050,
    topSpeedKmh: 395,
    accel0To100: '1.92 s',
    handlingScore: 97,
    defaultPaintHex: 0xf8fafc, // Pearl White
    accentHex: 0x10b981, // Emerald Neo
    liveryStripeHex: 0xbe123c, // CNY Vermilion trim
    rimHex: 0xb8c2cc,
    rimStyle: 'split5',
    maxSpeedUnits: 65,
    accelUnits: 36,
    turnRate: 2.4,
  },
];

export const PROTOTYPE_CAR_MAP: Record<PrototypeVehicleType, PrototypeCarSpec> = {
  sertrak29: PROTOTYPE_CARS[0],
  dabest29: PROTOTYPE_CARS[1],
  genetik30: PROTOTYPE_CARS[2],
};

// Closed circuit control points (local to RACE_TRACK_CENTER) — flowing GP layout:
// Long CNY Grandstand straight (south edge, travelling +X), fast Turn 1 sweep,
// back-straight S-bends, hairpin chicane, and fast final sweeper back onto the main straight.
const RAW_WAYPOINTS: Array<[number, number]> = [
  [-95, 108],  // Main straight entry
  [-20, 108],  // Start / Finish straight
  [65, 108],   // Main straight acceleration zone
  [135, 102],  // Turn 1 braking
  [175, 62],   // Sweeping Turn 1 apex
  [180, -8],   // Fast East straight
  [148, -68],  // Dragon Bend entry
  [92, -96],   // Back straight east
  [24, -74],   // Inner S-bend left
  [-32, -104], // Inner S-bend right (CNY Pagoda apex)
  [-110, -102],// Fast West straight
  [-168, -64], // Lantern Hairpin entry
  [-180, -4],  // Hairpin apex
  [-150, 56],  // Acceleration chute
  [-136, 94],  // Final sweeper
];

export interface TrackSample {
  x: number;
  z: number;
  tx: number;
  tz: number;
  yaw: number;
  nx: number; // outward/right normal
  nz: number;
}

const SAMPLES: TrackSample[] = [];
const CUM_DIST: number[] = [];
let TOTAL_LEN = 0;

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

(function buildTrackSpline() {
  const n = RAW_WAYPOINTS.length;
  const stepsPerSeg = 18;
  const pts: Array<{ x: number; z: number }> = [];

  for (let i = 0; i < n; i++) {
    const p0 = RAW_WAYPOINTS[(i - 1 + n) % n];
    const p1 = RAW_WAYPOINTS[i];
    const p2 = RAW_WAYPOINTS[(i + 1) % n];
    const p3 = RAW_WAYPOINTS[(i + 2) % n];
    for (let s = 0; s < stepsPerSeg; s++) {
      const t = s / stepsPerSeg;
      pts.push({
        x: RACE_TRACK_CENTER.x + catmullRom(p0[0], p1[0], p2[0], p3[0], t),
        z: RACE_TRACK_CENTER.z + catmullRom(p0[1], p1[1], p2[1], p3[1], t),
      });
    }
  }

  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    if (i > 0) {
      acc += Math.hypot(curr.x - prev.x, curr.z - prev.z);
    }
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const l = Math.hypot(dx, dz) || 1;
    const tx = dx / l;
    const tz = dz / l;
    const yaw = Math.atan2(tx, tz);
    SAMPLES.push({
      x: curr.x,
      z: curr.z,
      tx,
      tz,
      yaw,
      nx: -tz,
      nz: tx,
    });
    CUM_DIST.push(acc);
  }
  const last = pts[pts.length - 1];
  const first = pts[0];
  TOTAL_LEN = acc + Math.hypot(first.x - last.x, first.z - last.z);
})();

export function getRaceTrackLength(): number {
  return TOTAL_LEN;
}

export function getRaceTrackSamples(): TrackSample[] {
  return SAMPLES;
}

/**
 * Sample the closed KL CNY Circuit by normalized progress u in [0, 1).
 */
export function getRaceTrackPoint(u: number): TrackSample {
  const wrapped = ((u % 1) + 1) % 1;
  const targetD = wrapped * TOTAL_LEN;
  // Binary search in CUM_DIST
  let lo = 0;
  let hi = CUM_DIST.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (CUM_DIST[mid] <= targetD) lo = mid;
    else hi = mid - 1;
  }
  const i0 = lo;
  const i1 = (lo + 1) % SAMPLES.length;
  const d0 = CUM_DIST[i0];
  const d1 = i1 === 0 ? TOTAL_LEN : CUM_DIST[i1];
  const span = Math.max(0.0001, d1 - d0);
  const t = Math.max(0, Math.min(1, (targetD - d0) / span));

  const a = SAMPLES[i0];
  const b = SAMPLES[i1];
  const tx = a.tx + (b.tx - a.tx) * t;
  const tz = a.tz + (b.tz - a.tz) * t;
  const l = Math.hypot(tx, tz) || 1;
  const ntx = tx / l;
  const ntz = tz / l;
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    tx: ntx,
    tz: ntz,
    yaw: Math.atan2(ntx, ntz),
    nx: -ntz,
    nz: ntx,
  };
}

/**
 * Finds the closest normalized track progress u in [0, 1) and lateral distance to centerline.
 */
export function getClosestTrackInfo(x: number, z: number): {
  u: number;
  dist: number;
  lateral: number; // signed lateral offset along normal
  sample: TrackSample;
} {
  let bestIdx = 0;
  let bestD2 = Infinity;
  for (let i = 0; i < SAMPLES.length; i++) {
    const s = SAMPLES[i];
    const dx = x - s.x;
    const dz = z - s.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestIdx = i;
    }
  }
  const s = SAMPLES[bestIdx];
  const dx = x - s.x;
  const dz = z - s.z;
  return {
    u: CUM_DIST[bestIdx] / TOTAL_LEN,
    dist: Math.sqrt(bestD2),
    lateral: dx * s.nx + dz * s.nz,
    sample: s,
  };
}

/**
 * Returns true if (x, z) is within the KL CNY Circuit complex perimeter.
 */
export function isInsideRaceTrackComplex(x: number, z: number): boolean {
  return (
    Math.abs(x - RACE_TRACK_CENTER.x) < 250 &&
    Math.abs(z - RACE_TRACK_CENTER.z) < 175
  );
}
