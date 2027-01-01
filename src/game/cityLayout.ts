import type { BuildingDef, InteriorId, TransitLineId } from './types';

export const WORLD_HALF_SIZE = 660;
export const ROAD_WIDTH = 11.5; // narrower, realistic inner Kuala Lumpur streets
export const HIGHWAY_HEIGHT = 7.0;
export const HIGHWAY_WIDTH = 16;
export const UNDERGROUND_Y = -12.0;

// Massive Greater Kuala Lumpur road grid covering CBD + surrounding Taman suburbs + outer ring districts
export const ROAD_COORDS_X = [-540, -480, -420, -360, -300, -240, -180, -120, -60, 0, 60, 120, 180, 240, 300, 360, 420, 480, 540];
export const ROAD_COORDS_Z = [-540, -480, -420, -360, -300, -240, -180, -120, -60, 0, 60, 120, 180, 240, 300, 360, 420, 480, 540];
export const RING_ROAD_COORD = 600;
export const OUTBOUND_ROAD_END = 980;

// Iconic Real-Life Kuala Lumpur Landmark Positions
export const PETRONAS_POS = { x: 0, z: -158 };
export const KL_TOWER_POS = { x: -150, z: -90 };
export const MERDEKA_118_POS = { x: -148, z: 148 };
export const EXCHANGE_106_POS = { x: 148, z: 148 };
export const TRX_MALL_POS = { x: 148, z: 96 };
export const PAVILION_KL_POS = { x: 30, z: 90 };
export const LOT_10_POS = { x: -30, z: 90 };
export const MENARA_MAYBANK_POS = { x: -90, z: 150 };
export const MENARA_TM_POS = { x: -330, z: 30 };
export const ILHAM_TOWER_POS = { x: 92, z: -90 };
export const BERJAYA_TS_POS = { x: 30, z: 152 };
export const OPEN_PARKING_LOT_POS = { x: 30, z: 270 };
export const POLICE_STATION_POS = { x: 150, z: -270 };
export const FIRE_STATION_POS = { x: 270, z: -90 };
export const SCHOOL_POS = { x: 270, z: 90 };
export const OPRUS_SHOWROOM_POS = { x: 270, z: -30 };
export const RAHMAH_AUTO_POS = { x: -270, z: 30 };
export const CUSTOM_PLOT_POS = { x: 330, z: -30 };
export const CUSTOM_PLOT_DOOR_POS = { x: 330, z: -9 };

// Authentic KL River of Life Confluence (Sungai Klang & Sungai Gombak), Masjid Jamek & NYE Event Field
export const KL_RIVER_KLANG_X = -390;
export const KL_RIVER_KLANG_HALF_W = 8.0;
export const KL_RIVER_GOMBAK_Z = -30;
export const KL_RIVER_GOMBAK_HALF_W = 6.5;
export const KL_RIVER_SOUTH_Z = 390;
export const KL_RIVER_SOUTH_HALF_W = 7.0;
export const MASJID_JAMEK_POS = { x: -390, z: -30 };
export const KL_FOOTBALL_FIELD_POS = { x: 330, z: 30 };
export const KL_FIELD_BOUNDS = { minX: 306, maxX: 354, minZ: 6, maxZ: 54 };
// Kuen Cheng High School (吉隆坡坤成中学) — Jalan Syed Putra corridor near Mid Valley & Brickfields
export const KUEN_CHENG_POS = { x: -450, z: 90 };
// Pahang Region: Full Bandar Raub Town Centre (west) + Raub CNY Kampung Baru (east, 20 enterable houses)
export const RAUB_TOWN_POS = { x: 4070, z: 0 };
export const RAUB_TOWN_BOUNDS = {
  minX: 3820,
  maxX: 4320,
  minZ: -172,
  maxZ: 172,
  halfW: 250,
  halfD: 172,
};
export const RAUB_ROUNDABOUT_POS = { x: 3938, z: 0 };
export const RAUB_TEMPLE_POS = { x: 4088, z: -56 };
export const CHINESE_KAMPUNG_POS = { x: 4220, z: 0 };
export const CHINESE_KAMPUNG_BOUNDS = {
  minX: 4138,
  maxX: 4302,
  minZ: -70,
  maxZ: 70,
  halfW: 82,
  halfD: 70,
};

/** 3D Karak Highway (E8) centerline: [x, y, z] — sweeping S-curves & uphill/downhill mountain grades from KL (600) to Bentong/Karak (3180). */
export const KARAK_HIGHWAY_PTS_3D: Array<[number, number, number]> = [
  [600, 0.0, 0],      // East KL Ring Road exit
  [720, 0.0, 0],      // Gombak Toll Plaza (start of Balik Kampung jam)
  [920, 4.5, -56],    // Long uphill sweeping left curve (slow lorries climbing)
  [1160, 10.5, 48],   // Wide S-curve climbing Titiwangsa foothills
  [1390, 15.0, -18],  // Genting Sempah Twin-Bore Tunnel west portal
  [1630, 15.0, -38],  // Tunnel midpoint (~480m long dimly-lit tunnel!)
  [1870, 15.0, -28],  // Genting Sempah Twin-Bore Tunnel east portal
  [1995, 15.5, -14],  // Genting Sempah R&R Rest Area (right after tunnel exit)
  [2190, 19.5, 58],   // Genting Highlands turnoff sweeping climb (Exit 803)
  [2420, 22.0, -48],  // Bukit Tinggi cool misty mountain ridge S-curve
  [2670, 15.0, -96],  // Sweeping mountain descent toward Pahang valley
  [2920, 7.0, 22],    // Broad S-curve approaching Karak / Bentong
  [3090, 1.5, 0],     // Karak / Bentong Toll Plaza (Exit 810)
  [3180, 0.0, 0],     // Transition onto Federal Route 8 trunk road
];

/** 2D projection of Karak Highway (E8) for minimap & regional map rendering. */
export const KARAK_HIGHWAY_PTS: Array<[number, number]> = KARAK_HIGHWAY_PTS_3D.map(([x, , z]) => [x, z]);

/** Winding 2-lane Federal Route 8 trunk road lined with palm oil plantations, durian stalls & kampung shops (3180 -> 3820). */
export const RAUB_RURAL_ROAD_PTS: Array<[number, number]> = [
  [3180, 0],
  [3310, 42],
  [3460, -38],
  [3620, 30],
  [3745, -10],
  [3824, 0],
];

// Fast pre-sampled lookup polyline for exact real-time Karak E8 elevation (y) & road clearance checks
const _karakSamples: Array<{ x: number; y: number; z: number }> = (() => {
  const out: Array<{ x: number; y: number; z: number }> = [];
  const pts = KARAK_HIGHWAY_PTS_3D;
  const sub = 12;
  const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[i];
    const c = pts[i + 1];
    const d = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < sub; s++) {
      const t = s / sub;
      out.push({
        x: catmull(a[0], b[0], c[0], d[0], t),
        y: Math.max(0, catmull(a[1], b[1], c[1], d[1], t)),
        z: catmull(a[2], b[2], c[2], d[2], t),
      });
    }
  }
  const last = pts[pts.length - 1];
  out.push({ x: last[0], y: last[1], z: last[2] });
  return out;
})();

/** Fast O(N) terrain elevation query for the Karak Highway (E8) road deck & Genting Sempah R&R apron. */
export function getKarakElevationAt(x: number, z: number): number | null {
  if (x < 595 || x > 3195) return null;
  let bestDistSq = Infinity;
  let bestY = 0;
  for (let i = 0; i < _karakSamples.length - 1; i++) {
    const a = _karakSamples[i];
    const b = _karakSamples[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz || 1;
    let t = ((x - a.x) * dx + (z - a.z) * dz) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const px = a.x + dx * t;
    const pz = a.z + dz * t;
    const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestY = a.y + (b.y - a.y) * t;
    }
  }
  // Road width 16.4m (half 8.2m) plus generous verge/R&R apron clearance
  if (bestDistSq <= 32 * 32) return bestY;
  return null;
}

export const KARAK_LANDMARKS = [
  { id: 'gombak_toll', name: 'Gombak Toll Plaza', short: 'Gombak Toll', x: 720, z: 0, color: '#ef4444' },
  { id: 'sempah_tunnel', name: 'Genting Sempah Tunnel', short: 'Sempah Tunnel', x: 1630, z: -38, color: '#facc15' },
  { id: 'sempah_rnr', name: 'Genting Sempah R&R', short: 'Sempah R&R', x: 1995, z: -14, color: '#fb923c' },
  { id: 'genting_turnoff', name: 'Genting Highlands / Bukit Tinggi', short: 'Genting · Bkt Tinggi', x: 2305, z: 12, color: '#38bdf8' },
  { id: 'bentong_exit', name: 'Karak / Bentong Toll', short: 'Bentong / Karak', x: 3090, z: 0, color: '#22c55e' },
  { id: 'route_8', name: 'Federal Route 8 (Durian Stalls)', short: 'Route 8', x: 3490, z: -18, color: '#a3e635' },
  { id: 'raub_town', name: 'Bandar Raub Town Centre', short: 'Raub Town', x: 3938, z: 0, color: '#f59e0b' },
  { id: 'raub_kampung', name: 'Raub (CNY Kampung)', short: 'CNY Kampung', x: 4220, z: 0, color: '#dc2626' },
] as const;

export const GENTING_MIST_X_RANGE = { min: 2050, max: 2630 } as const;

/** Returns true if world (x, z) lies inside Karak Highway (E8), Federal Route 8, or the full Raub Town + CNY Kampung zone. */
export function isInsidePahangHighwayCorridor(x: number, z: number): boolean {
  if (x >= 594 && x <= 3835 && z >= -240 && z <= 220) return true;
  if (
    x >= RAUB_TOWN_BOUNDS.minX - 10 &&
    x <= RAUB_TOWN_BOUNDS.maxX + 10 &&
    z >= RAUB_TOWN_BOUNDS.minZ - 10 &&
    z <= RAUB_TOWN_BOUNDS.maxZ + 10
  ) {
    return true;
  }
  return false;
}

export const KLCC_PARK_BOUNDS = { minX: -50, maxX: 50, minZ: -110, maxZ: -69 };
export const KLCC_LAKE_BOUNDS = { minX: -32, maxX: 32, minZ: -102, maxZ: -80 };

export function isInsideRiverWater(x: number, z: number): boolean {
  // Check road bridge decks first — players & NPCs can walk safely across all bridges (including outer Ring Road ±600)
  for (const rz of [...ROAD_COORDS_Z, -RING_ROAD_COORD, RING_ROAD_COORD]) {
    if (Math.abs(z - rz) <= ROAD_WIDTH * 0.56 && Math.abs(x - KL_RIVER_KLANG_X) <= KL_RIVER_KLANG_HALF_W + 4) {
      return false;
    }
  }
  if (Math.abs(x - -420) <= ROAD_WIDTH * 0.56 && Math.abs(z - KL_RIVER_GOMBAK_Z) <= KL_RIVER_GOMBAK_HALF_W + 4) {
    return false;
  }
  if (Math.abs(x - -RING_ROAD_COORD) <= ROAD_WIDTH * 0.56 && Math.abs(z - KL_RIVER_GOMBAK_Z) <= KL_RIVER_GOMBAK_HALF_W + 4) {
    return false;
  }
  for (const rx of [...ROAD_COORDS_X, RING_ROAD_COORD]) {
    if (rx >= -360 && Math.abs(x - rx) <= ROAD_WIDTH * 0.56 && Math.abs(z - KL_RIVER_SOUTH_Z) <= KL_RIVER_SOUTH_HALF_W + 4) {
      return false;
    }
  }
  // Pedestrian footbridges into Masjid Jamek peninsula (east/west at z = -30)
  if (Math.abs(z - MASJID_JAMEK_POS.z) <= 3.6 && x >= -420 && x <= -360) {
    return false;
  }
  // Raised Masjid Jamek heritage peninsula plinth
  if (
    Math.abs(x - MASJID_JAMEK_POS.x) <= 15.5 &&
    Math.abs(z - MASJID_JAMEK_POS.z) <= 15.5
  ) {
    return false;
  }
  // River of Life confluence lagoon around Masjid Jamek
  if (
    x >= MASJID_JAMEK_POS.x - 26 &&
    x <= MASJID_JAMEK_POS.x + 26 &&
    z >= MASJID_JAMEK_POS.z - 26 &&
    z <= MASJID_JAMEK_POS.z + 26
  ) {
    return true;
  }
  // Sungai Klang (runs full north–south along x = -390)
  if (Math.abs(x - KL_RIVER_KLANG_X) <= KL_RIVER_KLANG_HALF_W) return true;
  // Sungai Gombak (west tributary joining Sungai Klang at Masjid Jamek)
  if (x <= KL_RIVER_KLANG_X && Math.abs(z - KL_RIVER_GOMBAK_Z) <= KL_RIVER_GOMBAK_HALF_W) return true;
  // South KL Riverwalk Canal (east–west along z = 390)
  if (x >= KL_RIVER_KLANG_X && Math.abs(z - KL_RIVER_SOUTH_Z) <= KL_RIVER_SOUTH_HALF_W) return true;
  return false;
}

export const MONORAIL_Z = 60;
export const MONORAIL_HEIGHT = 9.0;

// Enterable Malls & Skyscraper Skydeck Portals (street doorway coordinates)
export interface EnterablePortal {
  id: InteriorId;
  name: string;
  subtitle: string;
  doorX: number;
  doorZ: number;
  exitYaw: number;
  accent: string;
}

export const ENTERABLE_PORTALS: EnterablePortal[] = [
  { id: 'pavilion', name: 'Pavilion KL Mall', subtitle: 'Luxury Shopping Atrium', doorX: 29, doorZ: 109, exitYaw: 0, accent: '#f59e0b' },
  { id: 'pavilion_parking', name: 'Pavilion KL Parking (B1)', subtitle: 'Underground Car Park · Mall Lift', doorX: 14, doorZ: 109, exitYaw: 0, accent: '#38bdf8' },
  { id: 'suria', name: 'Suria KLCC Mall', subtitle: 'KLCC Concourse & Stores', doorX: 0, doorZ: -138, exitYaw: 0, accent: '#38bdf8' },
  { id: 'trx', name: 'The Exchange TRX', subtitle: 'Modern Atrium & Park', doorX: 148, doorZ: 113, exitYaw: 0, accent: '#60a5fa' },
  { id: 'merdeka_deck', name: 'Merdeka 118 Skydeck', subtitle: 'Level 118 Observation Deck', doorX: -148, doorZ: 172, exitYaw: 0, accent: '#a78bfa' },
  { id: 'berjaya_ts', name: 'Berjaya Times Square', subtitle: '5-Floor Mall & Theme Park', doorX: 30, doorZ: 169, exitYaw: 0, accent: '#fb923c' },
  { id: 'low_yat', name: 'Plaza Low Yat', subtitle: 'IT, Tech & Gaming Hub', doorX: -30, doorZ: 162.5, exitYaw: 0, accent: '#3b82f6' },
  { id: 'sungei_wang', name: 'Sungei Wang Plaza', subtitle: 'Bukit Bintang Bazaar & Mall', doorX: -82, doorZ: 102.5, exitYaw: 0, accent: '#f43f5e' },
  { id: 'petaling_street', name: 'Jalan Petaling', subtitle: 'Chinatown Stalls & Temple', doorX: -78, doorZ: 186.5, exitYaw: 0, accent: '#ef4444' },
  { id: 'oprus_showroom', name: 'Oprus Showroom', subtitle: 'Exotics · Luxury SUV · Off-Road', doorX: OPRUS_SHOWROOM_POS.x, doorZ: OPRUS_SHOWROOM_POS.z + 15.5, exitYaw: 0, accent: '#d4af37' },
  { id: 'rahmah_auto', name: 'Rahmah Auto', subtitle: 'Affordable Cars · Free Claim', doorX: RAHMAH_AUTO_POS.x, doorZ: RAHMAH_AUTO_POS.z + 15.5, exitYaw: 0, accent: '#10b981' },
  { id: 'property_double_storey', name: 'Double Storey Villa', subtitle: 'Gate · Balcony · Luxury Interior', doorX: CUSTOM_PLOT_DOOR_POS.x, doorZ: CUSTOM_PLOT_DOOR_POS.z, exitYaw: 0, accent: '#f59e0b' },
  { id: 'property_bungalow', name: 'Grand Bungalow Estate', subtitle: 'Huge Gate · Compound · Cinema', doorX: CUSTOM_PLOT_DOOR_POS.x, doorZ: CUSTOM_PLOT_DOOR_POS.z, exitYaw: 0, accent: '#d4af37' },
  { id: 'property_condo_pool', name: 'Luxury Condominium', subtitle: 'Private Pool · Penthouse Suite', doorX: CUSTOM_PLOT_DOOR_POS.x, doorZ: CUSTOM_PLOT_DOOR_POS.z, exitYaw: 0, accent: '#06b6d4' },
  { id: 'property_park_tower', name: 'Tower & Car Park', subtitle: '5-Level Podium · Lift Lobby', doorX: CUSTOM_PLOT_DOOR_POS.x, doorZ: CUSTOM_PLOT_DOOR_POS.z, exitYaw: 0, accent: '#3b82f6' },
];

// Visible Underground Car Parking Ramps where AI cars descend & ascend smoothly!
export interface UndergroundParkingRampDef {
  id: string;
  mallName: string;
  label: string;
  entryX: number;
  entryZ: number;
  dirX: number; // unit vector pointing down-ramp into basement
  dirZ: number;
  length: number;
  width: number;
  hasOwnMesh?: boolean; // true if mall exterior already renders the ramp geometry
}

export const UNDERGROUND_PARKING_RAMPS: UndergroundParkingRampDef[] = [
  {
    id: 'park_pavilion',
    mallName: 'Pavilion KL',
    label: 'P  PAVILION B1',
    entryX: 13.7,
    entryZ: 112.5,
    dirX: 0,
    dirZ: -1,
    length: 8.5,
    width: 5.4,
    hasOwnMesh: true,
  },
  {
    id: 'park_suria',
    mallName: 'Suria KLCC',
    label: 'P  KLCC PARKING B1',
    entryX: 25,
    entryZ: -128,
    dirX: 0,
    dirZ: -1,
    length: 9.0,
    width: 6.2,
  },
  {
    id: 'park_trx',
    mallName: 'The Exchange TRX',
    label: 'P  TRX PARKING B1',
    entryX: 132,
    entryZ: 112,
    dirX: 0,
    dirZ: -1,
    length: 9.0,
    width: 6.2,
  },
  {
    id: 'park_lot10',
    mallName: 'Lot 10',
    label: 'P  LOT 10 B1',
    entryX: -15,
    entryZ: 112,
    dirX: 0,
    dirZ: -1,
    length: 9.0,
    width: 6.2,
  },
];

// Authentic Malaysian Taman-Taman Perumahan (Residential Suburbs)
export interface TamanDef {
  id: string;
  name: string;
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  houseStyle: 'terrace' | 'bungalow';
  roofColor: number;
  wallColor: number;
  gateSide: 'south' | 'north' | 'west' | 'east';
  roadAxis: 'x' | 'z';
}

export const TAMAN_SUBURBS: TamanDef[] = [
  {
    id: 'ttdi',
    name: 'Taman Tun Dr. Ismail (TTDI)',
    centerX: -295,
    centerZ: -280,
    width: 96,
    depth: 82,
    houseStyle: 'terrace',
    roofColor: 0x8b3a2b,
    wallColor: 0xeae1d3,
    gateSide: 'east',
    roadAxis: 'x',
  },
  {
    id: 'hartamas',
    name: 'Taman Sri Hartamas',
    centerX: 295,
    centerZ: -280,
    width: 96,
    depth: 82,
    houseStyle: 'bungalow',
    roofColor: 0x3b4856,
    wallColor: 0xf1ece2,
    gateSide: 'west',
    roadAxis: 'x',
  },
  {
    id: 'cheras',
    name: 'Taman Midah · Cheras',
    centerX: 295,
    centerZ: 280,
    width: 96,
    depth: 82,
    houseStyle: 'terrace',
    roofColor: 0x9c4a33,
    wallColor: 0xe4d7c3,
    gateSide: 'west',
    roadAxis: 'x',
  },
  {
    id: 'seputeh',
    name: 'Taman Seputeh',
    centerX: -295,
    centerZ: 280,
    width: 96,
    depth: 82,
    houseStyle: 'bungalow',
    roofColor: 0x5c3c2e,
    wallColor: 0xdfd5c5,
    gateSide: 'east',
    roadAxis: 'x',
  },
  {
    id: 'bangsar',
    name: 'Taman Bangsar',
    centerX: -140,
    centerZ: -345,
    width: 84,
    depth: 62,
    houseStyle: 'terrace',
    roofColor: 0x7c2d12,
    wallColor: 0xefe7da,
    gateSide: 'south',
    roadAxis: 'z',
  },
  {
    id: 'melawati',
    name: 'Taman Melawati',
    centerX: 140,
    centerZ: -345,
    width: 84,
    depth: 62,
    houseStyle: 'bungalow',
    roofColor: 0x1e3a5f,
    wallColor: 0xf1f5f9,
    gateSide: 'south',
    roadAxis: 'z',
  },
  {
    id: 'sri_petaling',
    name: 'Taman Sri Petaling',
    centerX: -140,
    centerZ: 345,
    width: 84,
    depth: 62,
    houseStyle: 'terrace',
    roofColor: 0x0f766e,
    wallColor: 0xe6e1d6,
    gateSide: 'north',
    roadAxis: 'z',
  },
];

// Iconic Malaysian Speed Bumps ("Bonggol") — yellow & black raised humps
export interface SpeedBumpDef {
  id: string;
  x: number;
  z: number;
  axis: 'x' | 'z'; // road travel axis perpendicular to bump strip
  width: number;
  label: string;
}

export const SPEED_BUMPS: SpeedBumpDef[] = [
  // Bukit Bintang downtown avenue
  { id: 'sb_bb_1', x: 0, z: 46, axis: 'z', width: 10.6, label: 'Bukit Bintang' },
  { id: 'sb_bb_2', x: 0, z: 78, axis: 'z', width: 10.6, label: 'Pavilion Zone' },
  // School Zone — SMK Bukit Bintang
  { id: 'sb_sch_1', x: 240, z: 82, axis: 'z', width: 10.6, label: 'Zon Sekolah' },
  { id: 'sb_sch_2', x: 240, z: 98, axis: 'z', width: 10.6, label: 'Zon Sekolah' },
  { id: 'sb_sch_3', x: 270, z: 60, axis: 'x', width: 10.6, label: 'Zon Sekolah' },
  { id: 'sb_sch_4', x: 270, z: 120, axis: 'x', width: 10.6, label: 'Zon Sekolah' },
  // School Zone — Kuen Cheng High School (坤成中学)
  { id: 'sb_kc_1', x: -420, z: 80, axis: 'z', width: 10.6, label: '坤成中学 · Zon Sekolah' },
  { id: 'sb_kc_2', x: -420, z: 100, axis: 'z', width: 10.6, label: '坤成中学 · Zon Sekolah' },
  // Police Station (PDRM) & Fire Station (Bomba)
  { id: 'sb_pdrm', x: 120, z: -270, axis: 'z', width: 10.6, label: 'Balai Polis' },
  { id: 'sb_bomba', x: 240, z: -90, axis: 'z', width: 10.6, label: 'Balai Bomba' },
  // KL Open Car Park
  { id: 'sb_park_1', x: 0, z: 270, axis: 'z', width: 10.6, label: 'KL Car Park' },
  { id: 'sb_park_2', x: 60, z: 270, axis: 'z', width: 10.6, label: 'KL Car Park' },
  // All 7 Taman-Taman Perumahan entrance bonggol!
  { id: 'sb_ttdi', x: -265, z: -280, axis: 'x', width: 9.0, label: 'TTDI' },
  { id: 'sb_hartamas', x: 265, z: -280, axis: 'x', width: 9.0, label: 'Hartamas' },
  { id: 'sb_cheras', x: 265, z: 280, axis: 'x', width: 9.0, label: 'Taman Midah' },
  { id: 'sb_seputeh', x: -265, z: 280, axis: 'x', width: 9.0, label: 'Seputeh' },
  { id: 'sb_bangsar', x: -140, z: -322, axis: 'z', width: 9.0, label: 'Taman Bangsar' },
  { id: 'sb_melawati', x: 140, z: -322, axis: 'z', width: 9.0, label: 'Taman Melawati' },
  { id: 'sb_sp', x: -140, z: 322, axis: 'z', width: 9.0, label: 'Sri Petaling' },
];

// Iconic Malaysian Highway Red "Duk Duk Duk" Transverse Rumble Strips approaching Plaza Tols
export interface HighwayRumbleZoneDef {
  id: string;
  axis: 'x' | 'z';
  coord: number;
  startPos: number;
  endPos: number;
  height: number;
  width: number;
  bars: number;
}

export const HIGHWAY_RUMBLE_ZONES: HighwayRumbleZoneDef[] = [
  // AKLEH (x-axis, z = -206, tol at x = 52)
  { id: 'rmb_akleh_w', axis: 'x', coord: -206, startPos: -22, endPos: 26, height: HIGHWAY_HEIGHT, width: HIGHWAY_WIDTH - 1.6, bars: 9 },
  { id: 'rmb_akleh_e', axis: 'x', coord: -206, startPos: 78, endPos: 126, height: HIGHWAY_HEIGHT, width: HIGHWAY_WIDTH - 1.6, bars: 9 },
  // MEX (z-axis, x = 210, tol at z = 96)
  { id: 'rmb_mex_n', axis: 'z', coord: 210, startPos: 22, endPos: 70, height: HIGHWAY_HEIGHT, width: HIGHWAY_WIDTH - 1.6, bars: 9 },
  { id: 'rmb_mex_s', axis: 'z', coord: 210, startPos: 122, endPos: 170, height: HIGHWAY_HEIGHT, width: HIGHWAY_WIDTH - 1.6, bars: 9 },
  // Federal Highway (x-axis, z = 210, tol at x = -48)
  { id: 'rmb_fed_w', axis: 'x', coord: 210, startPos: -122, endPos: -74, height: HIGHWAY_HEIGHT, width: HIGHWAY_WIDTH - 1.6, bars: 9 },
  { id: 'rmb_fed_e', axis: 'x', coord: 210, startPos: -22, endPos: 26, height: HIGHWAY_HEIGHT, width: HIGHWAY_WIDTH - 1.6, bars: 9 },
  // SPRINT (z-axis, x = -210, tol at z = -72)
  { id: 'rmb_sprint_n', axis: 'z', coord: -210, startPos: -146, endPos: -98, height: HIGHWAY_HEIGHT, width: HIGHWAY_WIDTH - 1.6, bars: 9 },
  { id: 'rmb_sprint_s', axis: 'z', coord: -210, startPos: -46, endPos: 2, height: HIGHWAY_HEIGHT, width: HIGHWAY_WIDTH - 1.6, bars: 9 },
];

export interface HighwaySegment {
  id: string;
  axis: 'x' | 'z';
  coord: number;
  min: number;
  max: number;
  width: number;
  height: number;
  label: string;
}

export interface HighwayRamp {
  axis: 'x' | 'z';
  coord: number;
  lowPos: number;
  highPos: number;
  width: number;
  height: number;
  // Optional horizontal elevated apron connecting a side slip-ramp smoothly onto the main highway deck
  mergeBox?: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export const HIGHWAY_SEGMENTS: HighwaySegment[] = [
  // Long East-West Expressways stretching far beyond the city ring road into Greater KL outskirts!
  { id: 'akleh', axis: 'x', coord: -206, min: -780, max: 820, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT, label: 'AKLEH · E12' },
  { id: 'fed_s', axis: 'x', coord: 210, min: -820, max: 780, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT, label: 'FEDERAL · F2' },
  // Long North-South Expressways extending far south & north (north termini stop clear of the KL CNY Race Track apron at z = -520)
  { id: 'mex_e', axis: 'z', coord: 210, min: -460, max: 840, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT, label: 'MEX · E20' },
  { id: 'sprint_w', axis: 'z', coord: -210, min: -460, max: 840, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT, label: 'SPRINT · E23' },
];

export interface PlazaTolDef {
  id: string;
  highwayId: string;
  axis: 'x' | 'z';
  coord: number;
  pos: number;
  width: number;
  height: number;
  label: string;
}

export const PLAZA_TOLS: PlazaTolDef[] = [
  { id: 'tol_akleh', highwayId: 'akleh', axis: 'x', coord: -206, pos: 52, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT, label: 'PLAZA TOL DATO KERAMAT' },
  { id: 'tol_mex', highwayId: 'mex_e', axis: 'z', coord: 210, pos: 96, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT, label: 'PLAZA TOL SERI KEMBANGAN' },
  { id: 'tol_fed', highwayId: 'fed_s', axis: 'x', coord: 210, pos: -48, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT, label: 'PLAZA TOL BATU TIGA' },
  { id: 'tol_sprint', highwayId: 'sprint_w', axis: 'z', coord: -210, pos: -72, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT, label: 'PLAZA TOL DAMANSARA' },
];

export const HIGHWAY_RAMPS: HighwayRamp[] = [
  // KLCC West / Jalan Sultan Ismail slip-ramp (clear of Petronas Twin Towers & tol_akleh!)
  {
    axis: 'z',
    coord: -60,
    lowPos: -120,
    highPos: -198,
    width: 10,
    height: HIGHWAY_HEIGHT,
    mergeBox: { minX: -66, maxX: -54, minZ: -202, maxZ: -196 },
  },
  // Extended expressway end ramps connecting smoothly down to outer valley roads (zero dead-end cliffs!)
  { axis: 'x', coord: -206, lowPos: -824, highPos: -780, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT },
  { axis: 'x', coord: -206, lowPos: 864, highPos: 820, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT },
  { axis: 'x', coord: 210, lowPos: -864, highPos: -820, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT },
  { axis: 'x', coord: 210, lowPos: 824, highPos: 780, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT },
  { axis: 'z', coord: 210, lowPos: -504, highPos: -460, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT },
  { axis: 'z', coord: 210, lowPos: 884, highPos: 840, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT },
  { axis: 'z', coord: -210, lowPos: -504, highPos: -460, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT },
  { axis: 'z', coord: -210, lowPos: 884, highPos: 840, width: HIGHWAY_WIDTH, height: HIGHWAY_HEIGHT },
  // MEX East parallel side slip-ramp (outside highway deck & piers, connects via east merge apron)
  {
    axis: 'z',
    coord: 223,
    lowPos: -48,
    highPos: 6,
    width: 9,
    height: HIGHWAY_HEIGHT,
    mergeBox: { minX: 215, maxX: 227.5, minZ: 4, maxZ: 22 },
  },
  // SPRINT West parallel side slip-ramp (outside highway deck & piers, connects via west merge apron)
  {
    axis: 'z',
    coord: -223,
    lowPos: 18,
    highPos: -36,
    width: 9,
    height: HIGHWAY_HEIGHT,
    mergeBox: { minX: -227.5, maxX: -215, minZ: -52, maxZ: -34 },
  },
];

export function getGroundHeightAt(x: number, z: number, currentY = 0): number {
  let bestY = 0;

  for (const r of HIGHWAY_RAMPS) {
    if (r.mergeBox && currentY >= r.height - 2.6) {
      const m = r.mergeBox;
      if (x >= m.minX && x <= m.maxX && z >= m.minZ && z <= m.maxZ) {
        bestY = Math.max(bestY, r.height);
      }
    }
    if (r.axis === 'x') {
      if (Math.abs(z - r.coord) <= r.width * 0.5) {
        const minP = Math.min(r.lowPos, r.highPos);
        const maxP = Math.max(r.lowPos, r.highPos);
        if (x >= minP && x <= maxP) {
          const t = (x - r.lowPos) / (r.highPos - r.lowPos);
          const y = Math.max(0, Math.min(r.height, t * r.height));
          if (y > bestY && Math.abs(y - currentY) < 4.5) bestY = y;
        }
      }
    } else {
      if (Math.abs(x - r.coord) <= r.width * 0.5) {
        const minP = Math.min(r.lowPos, r.highPos);
        const maxP = Math.max(r.lowPos, r.highPos);
        if (z >= minP && z <= maxP) {
          const t = (z - r.lowPos) / (r.highPos - r.lowPos);
          const y = Math.max(0, Math.min(r.height, t * r.height));
          if (y > bestY && Math.abs(y - currentY) < 4.5) bestY = y;
        }
      }
    }
  }

  if (currentY >= HIGHWAY_HEIGHT - 2.6 || bestY >= HIGHWAY_HEIGHT - 1.5) {
    for (const h of HIGHWAY_SEGMENTS) {
      if (h.axis === 'x') {
        if (Math.abs(z - h.coord) <= h.width * 0.5 && x >= h.min && x <= h.max) {
          bestY = Math.max(bestY, h.height);
        }
      } else {
        if (Math.abs(x - h.coord) <= h.width * 0.5 && z >= h.min && z <= h.max) {
          bestY = Math.max(bestY, h.height);
        }
      }
    }
  }

  if (x >= 595 && x <= 3195) {
    const kY = getKarakElevationAt(x, z);
    if (kY !== null) bestY = Math.max(bestY, kY);
  }
  // Slightly elevated Raub Chinese Temple corner courtyard terrace
  if (Math.abs(x - RAUB_TEMPLE_POS.x) <= 22 && Math.abs(z - RAUB_TEMPLE_POS.z) <= 18) {
    bestY = Math.max(bestY, 0.9);
  }

  return bestY;
}

export interface LandmarkDestination {
  id: string;
  name: string;
  district: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  color: string;
  group?: 'landmark' | 'taman' | 'highway';
}

export const LANDMARK_DESTINATIONS: LandmarkDestination[] = [
  { id: 'klcc', name: 'Petronas KLCC', district: 'Suria KLCC (Enterable)', x: 0, y: 0, z: -130, yaw: Math.PI, color: '#38bdf8', group: 'landmark' },
  { id: 'pavilion', name: 'Pavilion KL', district: 'Bukit Bintang (Enterable)', x: 24, y: 0, z: 115, yaw: Math.PI, color: '#f59e0b', group: 'landmark' },
  { id: 'lot10', name: 'Lot 10', district: 'Bukit Bintang', x: 0, y: 0, z: 76, yaw: -Math.PI / 2, color: '#22c55e', group: 'landmark' },
  { id: 'trx', name: 'TRX & Exchange 106', district: 'Enterable Mall', x: 148, y: 0, z: 120, yaw: Math.PI, color: '#60a5fa', group: 'landmark' },
  { id: 'merdeka', name: 'Merdeka 118', district: 'Enterable Skydeck', x: -148, y: 0, z: 180, yaw: Math.PI, color: '#a78bfa', group: 'landmark' },
  { id: 'kltower', name: 'Menara KL', district: 'Bukit Nanas', x: -120, y: 0, z: -38, yaw: Math.PI * 0.85, color: '#fbbf24', group: 'landmark' },
  { id: 'berjaya', name: 'Berjaya Times Sq', district: 'Enterable Theme Mall', x: 30, y: 0, z: 173, yaw: Math.PI, color: '#fb923c', group: 'landmark' },
  { id: 'lowyat', name: 'Plaza Low Yat', district: 'Enterable IT & Gaming', x: -30, y: 0, z: 168, yaw: Math.PI, color: '#3b82f6', group: 'landmark' },
  { id: 'sungeiwang', name: 'Sungei Wang Plaza', district: 'Enterable Bazaar Mall', x: -82, y: 0, z: 108, yaw: Math.PI, color: '#f43f5e', group: 'landmark' },
  { id: 'petaling', name: 'Jalan Petaling', district: 'Chinatown Stalls & Temple', x: -78, y: 0, z: 183, yaw: 0, color: '#ef4444', group: 'landmark' },
  { id: 'carpark', name: 'KL Open Car Park', district: 'Stealable Vehicles', x: 30, y: 0, z: 248, yaw: 0, color: '#facc15', group: 'landmark' },
  { id: 'police_stn', name: 'Balai Polis PDRM', district: 'Police HQ', x: 128, y: 0, z: -270, yaw: Math.PI / 2, color: '#3b82f6', group: 'landmark' },
  { id: 'fire_stn', name: 'Balai Bomba KL', district: 'Fire & Rescue', x: 248, y: 0, z: -90, yaw: Math.PI / 2, color: '#ef4444', group: 'landmark' },
  { id: 'school', name: 'SMK Bukit Bintang', district: 'School Zone · Bonggol', x: 248, y: 0, z: 90, yaw: Math.PI / 2, color: '#22d3ee', group: 'landmark' },
  { id: 'kuen_cheng', name: 'SMK Kuen Cheng 坤成中学', district: 'Jalan Syed Putra · High School', x: KUEN_CHENG_POS.x + 28, y: 0, z: KUEN_CHENG_POS.z, yaw: -Math.PI / 2, color: '#3b82f6', group: 'landmark' },
  { id: 'oprus', name: 'Oprus Showroom', district: 'Exotics & Luxury SUVs (Free)', x: OPRUS_SHOWROOM_POS.x, y: 0, z: OPRUS_SHOWROOM_POS.z + 21, yaw: Math.PI, color: '#d4af37', group: 'landmark' },
  { id: 'rahmah', name: 'Rahmah Auto', district: 'Affordable Cars (Free)', x: RAHMAH_AUTO_POS.x, y: 0, z: RAHMAH_AUTO_POS.z + 21, yaw: Math.PI, color: '#10b981', group: 'landmark' },
  { id: 'my_plot', name: 'My Property Plot', district: 'Build & Enter Any House', x: CUSTOM_PLOT_POS.x, y: 0, z: CUSTOM_PLOT_POS.z + 24, yaw: Math.PI, color: '#fbbf24', group: 'landmark' },
  { id: 'kl_football_field', name: 'KL Football Field (NYE 2027)', district: 'Countdown · Concert · Bazaar', x: KL_FOOTBALL_FIELD_POS.x, y: 0, z: KL_FOOTBALL_FIELD_POS.z - 28, yaw: 0, color: '#22c55e', group: 'landmark' },
  { id: 'masjid_jamek', name: 'Masjid Jamek KL', district: 'River of Life Confluence', x: MASJID_JAMEK_POS.x + 28, y: 0, z: MASJID_JAMEK_POS.z, yaw: -Math.PI / 2, color: '#f59e0b', group: 'landmark' },
  { id: 'river_klang', name: 'Sungai Klang Riverwalk', district: 'Waterfront Bridges & Blue Pool', x: 0, y: 0, z: KL_RIVER_SOUTH_Z - 14, yaw: 0, color: '#0ea5e9', group: 'landmark' },
  { id: 'kl_cny_circuit', name: 'KL CNY Circuit', district: 'Prototype Race Track · AI / Solo', x: -20, y: 0, z: -612, yaw: Math.PI / 2, color: '#ef4444', group: 'landmark' },
  { id: 'gombak_toll', name: 'Gombak Toll Plaza (E8)', district: 'Karak Highway · Balik Kampung Jam', x: 675, y: 0, z: -6.35, yaw: Math.PI / 2, color: '#ef4444', group: 'highway' },
  { id: 'sempah_tunnel', name: 'Genting Sempah Tunnel', district: 'E8 Long Twin-Bore Tunnel', x: 1365, y: 15, z: -20, yaw: Math.PI / 2, color: '#facc15', group: 'highway' },
  { id: 'sempah_rnr', name: 'Genting Sempah R&R', district: 'E8 Mountain Rest Area', x: 1995, y: 15.5, z: -26, yaw: Math.PI / 2, color: '#fb923c', group: 'highway' },
  { id: 'genting_turnoff', name: 'Genting Highlands / Bukit Tinggi', district: 'E8 Misty Mountain Curves', x: 2180, y: 19.5, z: 52, yaw: Math.PI / 2, color: '#38bdf8', group: 'highway' },
  { id: 'bentong_exit', name: 'Karak / Bentong Toll (E8)', district: 'Exit 810 · Federal Route 8', x: 3048, y: 2.5, z: -6.35, yaw: Math.PI / 2, color: '#22c55e', group: 'highway' },
  { id: 'route_8', name: 'Federal Route 8', district: 'Oil Palms & Durian Stalls', x: 3455, y: 0, z: -36, yaw: Math.PI / 2, color: '#a3e635', group: 'highway' },
  { id: 'raub_town', name: 'Bandar Raub Town Centre', district: 'Pahang · Clock Tower & Shophouses', x: RAUB_ROUNDABOUT_POS.x - 24, y: 0, z: 0, yaw: Math.PI / 2, color: '#f59e0b', group: 'landmark' },
  { id: 'chinese_kampung', name: 'Raub (CNY Kampung)', district: 'Pahang · 20 Houses & Celebrations', x: CHINESE_KAMPUNG_POS.x - 66, y: 0, z: CHINESE_KAMPUNG_POS.z, yaw: Math.PI / 2, color: '#dc2626', group: 'landmark' },
  { id: 'kampung_temple', name: 'Raub Chinese Temple', district: 'Pahang · Elevated Corner Plot', x: RAUB_TEMPLE_POS.x, y: 0, z: RAUB_TEMPLE_POS.z + 24, yaw: Math.PI, color: '#f59e0b', group: 'landmark' },
  { id: 'ttdi', name: 'Taman TTDI', district: 'Perumahan Terrace', x: -242, y: 0, z: -280, yaw: -Math.PI / 2, color: '#34d399', group: 'taman' },
  { id: 'hartamas', name: 'Taman Sri Hartamas', district: 'Gated Bungalows', x: 242, y: 0, z: -280, yaw: Math.PI / 2, color: '#2dd4bf', group: 'taman' },
  { id: 'cheras', name: 'Taman Midah Cheras', district: 'Perumahan Suburb', x: 242, y: 0, z: 280, yaw: Math.PI / 2, color: '#fb7185', group: 'taman' },
  { id: 'seputeh', name: 'Taman Seputeh', district: 'Hillside Perumahan', x: -242, y: 0, z: 280, yaw: -Math.PI / 2, color: '#c084fc', group: 'taman' },
  { id: 'bangsar', name: 'Taman Bangsar', district: 'Perumahan Terrace', x: -140, y: 0, z: -306, yaw: Math.PI, color: '#fb923c', group: 'taman' },
  { id: 'melawati', name: 'Taman Melawati', district: 'Gated Bungalows', x: 140, y: 0, z: -306, yaw: Math.PI, color: '#38bdf8', group: 'taman' },
  { id: 'sri_petaling', name: 'Taman Sri Petaling', district: 'Perumahan Suburb', x: -140, y: 0, z: 306, yaw: 0, color: '#14b8a6', group: 'taman' },
  { id: 'highway', name: 'AKLEH Highway', district: 'Elevated Expressway', x: -80, y: HIGHWAY_HEIGHT, z: -206, yaw: Math.PI / 2, color: '#e2e8f0', group: 'highway' },
];

export function getDistrictName(x: number, z: number): string {
  for (const t of TAMAN_SUBURBS) {
    if (Math.abs(x - t.centerX) < t.width * 0.65 && Math.abs(z - t.centerZ) < t.depth * 0.65) {
      return t.name;
    }
  }
  if (Math.hypot(x - OPEN_PARKING_LOT_POS.x, z - OPEN_PARKING_LOT_POS.z) < 24) return 'KL Open Car Park';
  if (Math.hypot(x - POLICE_STATION_POS.x, z - POLICE_STATION_POS.z) < 24) return 'Balai Polis · PDRM';
  if (Math.hypot(x - FIRE_STATION_POS.x, z - FIRE_STATION_POS.z) < 24) return 'Balai Bomba & Penyelamat';
  if (Math.hypot(x - SCHOOL_POS.x, z - SCHOOL_POS.z) < 26) return 'SMK Bukit Bintang · School Zone';
  if (Math.hypot(x - KUEN_CHENG_POS.x, z - KUEN_CHENG_POS.z) < 30) return 'Kuen Cheng High School · 坤成中学';
  if (Math.hypot(x - RAUB_TEMPLE_POS.x, z - RAUB_TEMPLE_POS.z) < 28) {
    return 'Raub Chinese Temple · Pahang';
  }
  if (
    x >= CHINESE_KAMPUNG_BOUNDS.minX - 6 &&
    x <= CHINESE_KAMPUNG_BOUNDS.maxX + 6 &&
    z >= CHINESE_KAMPUNG_BOUNDS.minZ - 6 &&
    z <= CHINESE_KAMPUNG_BOUNDS.maxZ + 6
  ) {
    return 'Raub · CNY Kampung Baru (Pahang)';
  }
  if (Math.hypot(x - RAUB_ROUNDABOUT_POS.x, z - RAUB_ROUNDABOUT_POS.z) < 26) {
    return 'Raub Clock Tower · Bandar Raub';
  }
  if (
    x >= RAUB_TOWN_BOUNDS.minX - 6 &&
    x <= RAUB_TOWN_BOUNDS.maxX + 6 &&
    z >= RAUB_TOWN_BOUNDS.minZ - 6 &&
    z <= RAUB_TOWN_BOUNDS.maxZ + 6
  ) {
    return 'Bandar Raub Town Centre · Pahang';
  }
  if (x > 3180 && x < 3824 && Math.abs(z) < 120) {
    return 'Federal Route 8 · Pahang';
  }
  if (x >= 2990 && x <= 3180 && Math.abs(z) < 110) {
    return 'Karak / Bentong Toll · E8';
  }
  if (x >= GENTING_MIST_X_RANGE.min && x <= GENTING_MIST_X_RANGE.max && Math.abs(z) < 160) {
    return 'Genting Highlands / Bukit Tinggi · E8';
  }
  if (x >= 1880 && x <= 2070 && Math.abs(z + 20) < 95) {
    return 'Genting Sempah R&R · E8';
  }
  if (x >= 1375 && x < 1880 && Math.abs(z + 32) < 95) {
    return 'Genting Sempah Tunnel · E8';
  }
  if (x >= 605 && x <= 795 && Math.abs(z) < 75) {
    return 'Gombak Toll Plaza · E8';
  }
  if (x > 605 && x <= 3180 && Math.abs(z) < 220) {
    return 'Karak Highway · E8 (Pahang)';
  }
  if (Math.hypot(x - OPRUS_SHOWROOM_POS.x, z - OPRUS_SHOWROOM_POS.z) < 26) return 'Oprus Showroom · Luxury Motors';
  if (Math.hypot(x - RAHMAH_AUTO_POS.x, z - RAHMAH_AUTO_POS.z) < 26) return 'Rahmah Auto · KL Sentral';
  if (Math.hypot(x - CUSTOM_PLOT_POS.x, z - CUSTOM_PLOT_POS.z) < 30) return 'My Property Plot · Custom Estate';
  if (Math.hypot(x - KL_FOOTBALL_FIELD_POS.x, z - KL_FOOTBALL_FIELD_POS.z) < 32) return 'KL Football Field · NYE 2027';
  if (Math.hypot(x - MASJID_JAMEK_POS.x, z - MASJID_JAMEK_POS.z) < 36) return 'Masjid Jamek · River of Life';
  if (Math.abs(x - KL_RIVER_KLANG_X) < 18 || (x >= KL_RIVER_KLANG_X && Math.abs(z - KL_RIVER_SOUTH_Z) < 18)) return 'Sungai Klang · Riverwalk';
  if (Math.abs(z - (-206)) < 12) return 'AKLEH Elevated Highway';
  if (Math.abs(z - 210) < 12) return 'Federal Highway · F2';
  if (Math.abs(x - 210) < 12) return 'MEX Expressway · E20';
  if (Math.abs(x - (-210)) < 12) return 'SPRINT Expressway · E23';
  if (z < -62 && Math.abs(x) < 70) return 'KLCC Park & Suria KLCC';
  if (x > 95 && z > 65) return 'Tun Razak Exchange · TRX';
  if (x < -95 && z > 95) return 'Merdeka 118 Precinct';
  if (x < -95 && z < -20) return 'Bukit Nanas · Menara KL';
  if (z >= 45 && z <= 135 && Math.abs(x) <= 85) return 'Bukit Bintang · Pavilion';
  if (z > 135 && Math.abs(x) <= 85) return 'Imbi · Berjaya Times Sq';
  if (x >= 55 && z < 45) return 'Jalan Ampang';
  if (x <= -55 && z >= -20 && z < 95) return 'Jalan Raja Chulan';
  return 'Golden Triangle · KL';
}

export function createCityBuildings(): BuildingDef[] {
  const b: BuildingDef[] = [];

  const defs: Array<Omit<BuildingDef, 'id' | 'destructible'>> = [
    // KLCC & Jalan Ampang Core
    { name: 'Maxis Tower', x: -40, z: -40, w: 18, d: 18, h: 64, style: 'glass_blue', baseColor: 0xc2d8e8, accentColor: 0x3b4958, signText: 'MAXIS TOWER', signColor: '#15803d', maxHp: 360 },
    { name: 'Public Bank Tower', x: 40, z: -40, w: 18, d: 18, h: 58, style: 'glass_bronze', baseColor: 0xe3d6c4, accentColor: 0x453b31, signText: 'PUBLIC BANK', signColor: '#b91c1c', maxHp: 340 },
    { name: 'Citibank Menara', x: 98, z: -36, w: 22, d: 22, h: 68, style: 'glass_blue', baseColor: 0xc2dcf0, accentColor: 0x1e3a5f, signText: 'MENARA CITIBANK', signColor: '#1d4ed8', maxHp: 390 },
    { name: 'AmBank Tower', x: 96, z: 24, w: 20, d: 20, h: 52, style: 'glass_bronze', baseColor: 0xe6d9c8, accentColor: 0x4a3c30, signText: 'AMBANK TOWER', signColor: '#b91c1c', maxHp: 300 },
    { name: 'Wisma MCA', x: 158, z: -30, w: 20, d: 20, h: 48, style: 'glass_teal', baseColor: 0xc7e4e8, accentColor: 0x1e353d, signText: 'AMPANG EXCHANGE', signColor: '#0e7490', maxHp: 290 },
    { name: 'Intermark Tower', x: 150, z: -90, w: 22, d: 22, h: 72, style: 'glass_blue', baseColor: 0xbdd5e8, accentColor: 0x263546, signText: 'THE INTERMARK', signColor: '#0f172a', maxHp: 410 },
    { name: 'GTower KL', x: 150, z: -150, w: 20, d: 20, h: 54, style: 'glass_teal', baseColor: 0xcce0e3, accentColor: 0x1c3138, signText: 'GTOWER · AMPANG', signColor: '#155e75', maxHp: 320 },

    // Bukit Bintang Dense Strip
    { name: 'Mamak Corner Shophouse', x: -29, z: 17, w: 12, d: 12, h: 14, style: 'shophouse', baseColor: 0xe8dcc7, accentColor: 0x8f432c, signText: 'RESTORAN MAMAK 24H', signColor: '#b91c1c', maxHp: 130 },
    { name: 'Jalan P. Ramlee Loft', x: -44, z: 41, w: 12, d: 14, h: 20, style: 'shophouse', baseColor: 0xd9e0d5, accentColor: 0x38574f, signText: 'KOPI O · KOPITIAM', signColor: '#0f766e', maxHp: 150 },
    { name: 'Fahrenheit 88', x: 30, z: 19, w: 16, d: 14, h: 22, style: 'mall', baseColor: 0xf0ebe0, accentColor: 0x5c5346, signText: 'FAHRENHEIT 88', signColor: '#b91c1c', maxHp: 210 },
    { name: 'Starhill Gallery', x: 36, z: 42, w: 22, d: 11, h: 32, style: 'glass_bronze', baseColor: 0xe8dfd0, accentColor: 0x3d3326, signText: 'STARHILL GALLERY', signColor: '#92400e', maxHp: 240 },
    { name: 'Jalan Alor Arcade', x: -28, z: 42, w: 14, d: 11, h: 14, style: 'shophouse', baseColor: 0xe6d4be, accentColor: 0x7c3b29, signText: 'JALAN ALOR', signColor: '#d97706', maxHp: 120 },
    { name: 'KL Mart Express', x: -17, z: -17, w: 12, d: 11, h: 11, style: 'mall', baseColor: 0xebe6db, accentColor: 0x3b424c, signText: 'KL MART', signColor: '#b91c1c', maxHp: 100 },
    { name: 'Bistro Ampang', x: 17, z: -17, w: 12, d: 11, h: 13, style: 'shophouse', baseColor: 0xdfd3bf, accentColor: 0x5c3c2a, signText: 'TEH TARIK CAFE', signColor: '#c2410c', maxHp: 110 },

    // Midtown & Outer Malls / Towers
    { name: 'Sungei Wang Plaza', x: -82, z: 90, w: 22, d: 20, h: 20, style: 'mall', baseColor: 0xede2cf, accentColor: 0x803d2a, signText: 'SUNGEI WANG', signColor: '#b91c1c', maxHp: 190 },
    { name: 'Low Yat Plaza', x: -30, z: 150, w: 24, d: 20, h: 26, style: 'mall', baseColor: 0xe3e8ed, accentColor: 0x1e3a5f, signText: 'PLAZA LOW YAT', signColor: '#1d4ed8', maxHp: 220 },
    { name: 'Grand Millennium KL', x: 90, z: 90, w: 22, d: 22, h: 48, style: 'glass_teal', baseColor: 0xcbe0f2, accentColor: 0x273c52, signText: 'GRAND MILLENNIUM', signColor: '#1e40af', maxHp: 310 },
    { name: 'Raja Chulan Tower', x: -90, z: -36, w: 22, d: 22, h: 58, style: 'glass_bronze', baseColor: 0xe2d4be, accentColor: 0x42352a, signText: 'MENARA R. CHULAN', signColor: '#9a3412', maxHp: 330 },
    { name: 'Pasar Seni Heritage', x: -82, z: 36, w: 20, d: 18, h: 16, style: 'shophouse', baseColor: 0xe4d9c5, accentColor: 0x2d4e4b, signText: 'PASAR SENI', signColor: '#0f766e', maxHp: 145 },
    { name: 'Bukit Nanas Plaza', x: -90, z: -90, w: 20, d: 20, h: 40, style: 'glass_teal', baseColor: 0xcbe0e3, accentColor: 0x21363b, signText: 'NANAS PLAZA', signColor: '#155e75', maxHp: 250 },
    { name: 'Chinatown Gateway', x: -102, z: 194, w: 14, d: 12, h: 15, style: 'shophouse', baseColor: 0xe8d0b8, accentColor: 0x7f1d1d, signText: 'PETALING ST.', signColor: '#991b1b', maxHp: 125 },
    { name: 'KLCC East Cafe', x: 102, z: -15, w: 12, d: 12, h: 14, style: 'shophouse', baseColor: 0xdce4e0, accentColor: 0x264653, signText: 'NASI KANDAR', signColor: '#1d4ed8', maxHp: 120 },

    // West Sentral / Bangsar
    { name: 'Menara CIMB', x: -150, z: 30, w: 22, d: 22, h: 66, style: 'glass_blue', baseColor: 0xd0e2f0, accentColor: 0x7f1d1d, signText: 'MENARA CIMB', signColor: '#991b1b', maxHp: 380 },
    { name: 'KL Eco City Tower', x: -150, z: 90, w: 22, d: 20, h: 56, style: 'glass_teal', baseColor: 0xcbe6e4, accentColor: 0x1e3a38, signText: 'KL ECO CITY', signColor: '#0f766e', maxHp: 320 },
    { name: 'Nu Sentral Mall', x: -270, z: 90, w: 24, d: 22, h: 30, style: 'mall', baseColor: 0xe8eaed, accentColor: 0x2f3b4a, signText: 'NU SENTRAL', signColor: '#1d4ed8', maxHp: 250 },
    { name: 'Brickfields Shophouses', x: -280, z: 140, w: 20, d: 16, h: 16, style: 'shophouse', baseColor: 0xecd8c4, accentColor: 0x9a3412, signText: 'LITTLE INDIA KL', signColor: '#c2410c', maxHp: 150 },
    { name: 'Dang Wangi Suites', x: -270, z: -30, w: 20, d: 22, h: 46, style: 'glass_bronze', baseColor: 0xded3c2, accentColor: 0x3b3026, signText: 'DANG WANGI', signColor: '#92400e', maxHp: 280 },
    { name: 'Kampung Baru Court', x: -270, z: -90, w: 20, d: 20, h: 38, style: 'glass_teal', baseColor: 0xd0e3e6, accentColor: 0x1f363d, signText: 'KG. BARU PLAZA', signColor: '#0f766e', maxHp: 240 },
    { name: 'Quill City Mall', x: -158, z: -140, w: 22, d: 20, h: 28, style: 'mall', baseColor: 0xeae5dc, accentColor: 0x3b424c, signText: 'QUILL CITY MALL', signColor: '#b91c1c', maxHp: 230 },
    { name: 'Chow Kit Market', x: -270, z: -150, w: 20, d: 20, h: 18, style: 'shophouse', baseColor: 0xe6d4be, accentColor: 0x7c2d12, signText: 'CHOW KIT · KL', signColor: '#b91c1c', maxHp: 160 },

    // East TRX & Ampang
    { name: 'HSBC Menara IQ', x: 150, z: 30, w: 22, d: 22, h: 64, style: 'glass_blue', baseColor: 0xc2d8eb, accentColor: 0x991b1b, signText: 'MENARA IQ · TRX', signColor: '#b91c1c', maxHp: 380 },
    { name: 'Affin Bank TRX', x: 98, z: 158, w: 22, d: 20, h: 62, style: 'glass_blue', baseColor: 0xcce0f5, accentColor: 0x1e3a8a, signText: 'AFFIN @ TRX', signColor: '#1d4ed8', maxHp: 360 },
    { name: 'Four Seasons Place', x: 90, z: -150, w: 22, d: 22, h: 86, style: 'glass_teal', baseColor: 0xd0e6ec, accentColor: 0x263842, signText: 'FOUR SEASONS KL', signColor: '#0f172a', maxHp: 460 },
    { name: 'W Hotel KL', x: -90, z: -150, w: 20, d: 22, h: 52, style: 'glass_bronze', baseColor: 0xdfd3c4, accentColor: 0x3b2f24, signText: 'W KUALA LUMPUR', signColor: '#7c2d12', maxHp: 310 },
    { name: 'Avenue K Mall', x: -44, z: -152, w: 18, d: 18, h: 24, style: 'mall', baseColor: 0xe6e8eb, accentColor: 0x29323d, signText: 'AVENUE K', signColor: '#0e7490', maxHp: 210 },
    { name: 'Binjai On The Park', x: 42, z: -152, w: 18, d: 18, h: 54, style: 'glass_blue', baseColor: 0xcbdde8, accentColor: 0x253545, signText: 'BINJAI RESIDENCE', signColor: '#1e3a5f', maxHp: 310 },

    // Greater KL Ring Towers (East / South / North)
    { name: 'Ampang Point Plaza', x: 270, z: -150, w: 24, d: 22, h: 58, style: 'glass_blue', baseColor: 0xc6d8e8, accentColor: 0x2b3a4a, signText: 'AMPANG POINT', signColor: '#1d4ed8', maxHp: 340 },
    { name: 'Pandan Indah Tower', x: 270, z: 30, w: 22, d: 24, h: 54, style: 'glass_teal', baseColor: 0xc8e0e3, accentColor: 0x22363b, signText: 'MENARA PANDAN', signColor: '#0f766e', maxHp: 320 },
    { name: 'Sunway Velocity', x: 270, z: 148, w: 28, d: 22, h: 36, style: 'mall', baseColor: 0xebe6dd, accentColor: 0x4b4237, signText: 'VELOCITY MALL', signColor: '#b91c1c', maxHp: 290 },
    { name: 'Mid Valley Megamall', x: -330, z: 90, w: 28, d: 28, h: 32, style: 'mall', baseColor: 0xeee9df, accentColor: 0x3b444f, signText: 'MID VALLEY KL', signColor: '#0f766e', maxHp: 320 },
    { name: 'KL Gateway Mall', x: -330, z: 150, w: 24, d: 22, h: 48, style: 'glass_teal', baseColor: 0xcce2e4, accentColor: 0x213638, signText: 'KL GATEWAY', signColor: '#0f766e', maxHp: 300 },
    { name: 'Bangsar Village', x: -330, z: -30, w: 22, d: 22, h: 24, style: 'mall', baseColor: 0xf2e9dc, accentColor: 0x5c4b3b, signText: 'BANGSAR VILLAGE', signColor: '#b45309', maxHp: 220 },
    { name: 'MyTown Cheras', x: 90, z: 270, w: 28, d: 22, h: 26, style: 'mall', baseColor: 0xe6e8eb, accentColor: 0x1e3a5f, signText: 'MYTOWN · IKEA', signColor: '#1d4ed8', maxHp: 260 },
    { name: 'Pudu Sentral Tower', x: -30, z: 270, w: 24, d: 22, h: 48, style: 'glass_bronze', baseColor: 0xe2d5c1, accentColor: 0x453526, signText: 'PUDU SENTRAL', signColor: '#92400e', maxHp: 280 },
    { name: 'Titiwangsa Crest', x: -90, z: -270, w: 22, d: 22, h: 58, style: 'glass_bronze', baseColor: 0xe3d6c4, accentColor: 0x423528, signText: 'TITIWANGSA', signColor: '#b45309', maxHp: 340 },
    { name: 'Setiawangsa Tower', x: 90, z: -270, w: 24, d: 22, h: 64, style: 'glass_teal', baseColor: 0xc8e0e4, accentColor: 0x20353a, signText: 'SETIAWANGSA', signColor: '#0e7490', maxHp: 360 },
    { name: 'Wangsa Walk Mall', x: 330, z: -150, w: 26, d: 22, h: 22, style: 'mall', baseColor: 0xf0e9dd, accentColor: 0x3b424c, signText: 'WANGSA WALK', signColor: '#15803d', maxHp: 220 },
    { name: 'KLCC North Exchange', x: -30, z: -270, w: 24, d: 22, h: 70, style: 'glass_blue', baseColor: 0xc6dcf0, accentColor: 0x203244, signText: 'TITIWANGSA TOWER', signColor: '#1e40af', maxHp: 380 },
    { name: 'Salak South Plaza', x: 30, z: 330, w: 26, d: 22, h: 52, style: 'glass_blue', baseColor: 0xd0e0f0, accentColor: 0x26354a, signText: 'SALAK SOUTH', signColor: '#1d4ed8', maxHp: 300 },

    // Dense Street-Front Infill Blocks, Shophouses & Residences (eliminates empty city gaps!)
    // Along Jalan Sultan Ismail / KLCC North-South spine
    { name: 'Mercu Summer Suites', x: -40, z: -17, w: 15, d: 15, h: 38, style: 'glass_blue', baseColor: 0xd1e2ee, accentColor: 0x293b4d, signText: 'SUMMER SUITES', signColor: '#1e3a8a', maxHp: 210 },
    { name: 'Vortex KLCC', x: 40, z: -17, w: 15, d: 15, h: 44, style: 'glass_teal', baseColor: 0xc2dce0, accentColor: 0x1a383e, signText: 'VORTEX KLCC', signColor: '#0e7490', maxHp: 220 },
    { name: 'Wisma Cosway', x: 17, z: -42, w: 16, d: 12, h: 28, style: 'office', baseColor: 0xe3dcd0, accentColor: 0x3b444f, signText: 'WISMA COSWAY', signColor: '#475569', maxHp: 180 },
    { name: 'Menara Weld', x: -17, z: -42, w: 16, d: 12, h: 34, style: 'glass_bronze', baseColor: 0xdcd2c2, accentColor: 0x453528, signText: 'MENARA WELD', signColor: '#92400e', maxHp: 200 },
    { name: 'Restoran Nasi Kandar', x: -14, z: 17, w: 10, d: 11, h: 10, style: 'shophouse', baseColor: 0xf0dfca, accentColor: 0x9a3412, signText: 'NASI KANDAR KL', signColor: '#b91c1c', maxHp: 90 },
    { name: 'Bukit Bintang Corner', x: 14, z: 16, w: 10, d: 10, h: 12, style: 'shophouse', baseColor: 0xe5ebd9, accentColor: 0x14532d, signText: 'KOPITIAM 1968', signColor: '#15803d', maxHp: 95 },
    { name: 'Jalan Nagasari Loft', x: -14, z: 42, w: 10, d: 11, h: 15, style: 'shophouse', baseColor: 0xeedec9, accentColor: 0x7c2d12, signText: 'NAGASARI BAR', signColor: '#b45309', maxHp: 105 },
    { name: 'Changakat Shophouse', x: 15, z: 42, w: 11, d: 12, h: 14, style: 'shophouse', baseColor: 0xe6d8c5, accentColor: 0x4c1d95, signText: 'CHANGKAT KL', signColor: '#6d28d9', maxHp: 105 },
    { name: 'Wisma Boustead', x: -44, z: 17, w: 12, d: 12, h: 24, style: 'office', baseColor: 0xdde2e6, accentColor: 0x334155, signText: 'BOUSTEAD', signColor: '#1e3a5f', maxHp: 160 },
    { name: 'Menara Hap Seng', x: 46, z: 17, w: 11, d: 12, h: 36, style: 'glass_teal', baseColor: 0xc5dde0, accentColor: 0x164e63, signText: 'HAP SENG', signColor: '#0e7490', maxHp: 210 },
    { name: 'Federal Hotel KL', x: -42, z: 191, w: 12, d: 8, h: 28, style: 'office', baseColor: 0xefe2cc, accentColor: 0x7f1d1d, signText: 'FEDERAL HOTEL', signColor: '#b91c1c', maxHp: 190 },
    { name: 'Piccolo Hotel BB', x: 102, z: 136, w: 12, d: 12, h: 22, style: 'glass_bronze', baseColor: 0xe5d6c3, accentColor: 0x4a3b30, signText: 'PICCOLO BB', signColor: '#92400e', maxHp: 160 },
    { name: 'Jalan Imbi Terrace', x: 78, z: 194, w: 14, d: 11, h: 13, style: 'shophouse', baseColor: 0xedd7c2, accentColor: 0x854d0e, signText: 'IMBI HAWKER', signColor: '#d97706', maxHp: 100 },
    { name: 'BB Plaza Residence', x: 46, z: 194, w: 12, d: 11, h: 30, style: 'glass_blue', baseColor: 0xc9dbe8, accentColor: 0x1e3a5f, signText: 'BB SUITES', signColor: '#1d4ed8', maxHp: 185 },

    // Midtown East / Jalan Tun Razak & Ampang dense corridor
    { name: 'Menara Keck Seng', x: 75, z: 15, w: 12, d: 12, h: 32, style: 'office', baseColor: 0xdce1e5, accentColor: 0x334155, signText: 'KECK SENG', signColor: '#334155', maxHp: 200 },
    { name: 'Westin KL Annex', x: 75, z: 44, w: 12, d: 11, h: 36, style: 'glass_bronze', baseColor: 0xe2d4c1, accentColor: 0x453528, signText: 'THE WESTIN KL', signColor: '#92400e', maxHp: 220 },
    { name: 'JW Marriott Side', x: 103, z: 44, w: 12, d: 11, h: 34, style: 'glass_bronze', baseColor: 0xe5d8c6, accentColor: 0x3f3228, signText: 'JW MARRIOTT', signColor: '#78350f', maxHp: 210 },
    { name: 'Menara Darussalam', x: 75, z: -15, w: 12, d: 12, h: 46, style: 'glass_blue', baseColor: 0xc5d8e8, accentColor: 0x1e3a5f, signText: 'DARUSSALAM', signColor: '#1d4ed8', maxHp: 260 },
    { name: 'Integra Tower', x: 136, z: -42, w: 16, d: 14, h: 52, style: 'glass_teal', baseColor: 0xc6dfe3, accentColor: 0x164e63, signText: 'INTEGRA TOWER', signColor: '#0e7490', maxHp: 290 },
    { name: 'Ampang Walk Shops', x: 136, z: -15, w: 15, d: 11, h: 14, style: 'shophouse', baseColor: 0xebdac4, accentColor: 0x7c2d12, signText: 'AMPANG WALK', signColor: '#c2410c', maxHp: 120 },
    { name: 'TRX Residences A', x: 330, z: 90, w: 16, d: 14, h: 58, style: 'glass_blue', baseColor: 0xd0e2f0, accentColor: 0x1e3a5f, signText: 'TRX RESIDENCE', signColor: '#1e40af', maxHp: 310 },
    { name: 'TRX Residences B', x: 330, z: 150, w: 16, d: 14, h: 50, style: 'glass_teal', baseColor: 0xcce2e5, accentColor: 0x155e75, signText: 'TRX SUITES', signColor: '#0e7490', maxHp: 280 },
    { name: 'Ritz-Carlton Imbi', x: 75, z: 136, w: 14, d: 12, h: 42, style: 'glass_bronze', baseColor: 0xe6dac9, accentColor: 0x453528, signText: 'RITZ-CARLTON', signColor: '#92400e', maxHp: 240 },
    { name: 'Pudu Shophouses N', x: 22, z: 194, w: 18, d: 12, h: 14, style: 'shophouse', baseColor: 0xe6d3bc, accentColor: 0x803d2a, signText: 'PUDU MARKET', signColor: '#b91c1c', maxHp: 120 },
    { name: 'Pudu Shophouses S', x: -18, z: 194, w: 18, d: 12, h: 13, style: 'shophouse', baseColor: 0xdfd3be, accentColor: 0x14532d, signText: 'RESTORAN PUDU', signColor: '#15803d', maxHp: 115 },

    // West Raja Chulan / Bukit Nanas / Dang Wangi / Sentral infill
    { name: 'Menara OBYU', x: -75, z: -15, w: 12, d: 12, h: 38, style: 'glass_teal', baseColor: 0xc9dfe3, accentColor: 0x1f3a40, signText: 'MENARA OBYU', signColor: '#0f766e', maxHp: 210 },
    { name: 'AIA Cap Square', x: -103, z: -15, w: 14, d: 12, h: 48, style: 'glass_blue', baseColor: 0xd0ddec, accentColor: 0x7f1d1d, signText: 'AIA TOWER', signColor: '#b91c1c', maxHp: 250 },
    { name: 'Capsquare Retail', x: -102, z: 15, w: 16, d: 11, h: 18, style: 'mall', baseColor: 0xede6da, accentColor: 0x3b424c, signText: 'CAP SQUARE', signColor: '#334155', maxHp: 150 },
    { name: 'Petaling Street Row', x: -78, z: 194, w: 16, d: 12, h: 12, style: 'shophouse', baseColor: 0xedd3b8, accentColor: 0x991b1b, signText: 'CHINATOWN', signColor: '#b91c1c', maxHp: 110 },
    { name: 'Central Market Wing', x: -105, z: 90, w: 14, d: 18, h: 14, style: 'shophouse', baseColor: 0xc8e4f0, accentColor: 0x0369a1, signText: 'CENTRAL MARKET', signColor: '#0284c7', maxHp: 125 },
    { name: 'SOGO KL Mall', x: -270, z: -150, w: 22, d: 18, h: 24, style: 'mall', baseColor: 0xebe6de, accentColor: 0x1e3a5f, signText: 'SOGO KL', signColor: '#1d4ed8', maxHp: 220 },
    { name: 'Dang Wangi Flats', x: -156, z: -30, w: 18, d: 16, h: 26, style: 'office', baseColor: 0xdfe3e6, accentColor: 0x475569, signText: 'DANG WANGI', signColor: '#475569', maxHp: 170 },
    { name: 'Sentral Suites A', x: -150, z: 450, w: 20, d: 16, h: 52, style: 'glass_blue', baseColor: 0xcbdce8, accentColor: 0x1e3a5f, signText: 'SENTRAL SUITES', signColor: '#1e40af', maxHp: 290 },
    { name: 'KL Sentral Tower', x: -270, z: 450, w: 22, d: 18, h: 60, style: 'glass_teal', baseColor: 0xc8e2e6, accentColor: 0x0f766e, signText: 'KL SENTRAL', signColor: '#0f766e', maxHp: 330 },
    { name: 'St Regis KL', x: -258, z: 162, w: 16, d: 16, h: 38, style: 'glass_bronze', baseColor: 0xe4d7c5, accentColor: 0x453528, signText: 'ST. REGIS KL', signColor: '#92400e', maxHp: 220 },

    // North & South outer blocks filling out Greater KL (all clear of highway corridors!)
    { name: 'Setapak Jaya Flats', x: -30, z: -330, w: 18, d: 14, h: 30, style: 'office', baseColor: 0xe3dfd6, accentColor: 0x3b444f, signText: 'SETAPAK JAYA', signColor: '#475569', maxHp: 180 },
    { name: 'Wangsa Condo', x: 30, z: -330, w: 18, d: 14, h: 36, style: 'glass_blue', baseColor: 0xcbdde8, accentColor: 0x1e3a5f, signText: 'WANGSA RESIDENCE', signColor: '#1d4ed8', maxHp: 200 },
    { name: 'Jalan Pahang Row', x: -330, z: -390, w: 18, d: 14, h: 16, style: 'shophouse', baseColor: 0xe8d9c5, accentColor: 0x7c2d12, signText: 'JLN. PAHANG', signColor: '#c2410c', maxHp: 130 },
    { name: 'Hospital KL Annex', x: -138, z: -162, w: 18, d: 16, h: 28, style: 'office', baseColor: 0xedf2f7, accentColor: 0x0f766e, signText: 'HKL MED CENTRE', signColor: '#0f766e', maxHp: 240 },
    { name: 'Ampang Hilir Villas', x: 150, z: -450, w: 18, d: 16, h: 22, style: 'shophouse', baseColor: 0xeee5d8, accentColor: 0x365314, signText: 'AMPANG HILIR', signColor: '#15803d', maxHp: 160 },
    { name: 'Pandah Jaya Shops', x: 330, z: -90, w: 18, d: 16, h: 18, style: 'shophouse', baseColor: 0xebdac4, accentColor: 0x9a3412, signText: 'PANDAN JAYA', signColor: '#b91c1c', maxHp: 140 },
    { name: 'Maluri Suites', x: 150, z: 270, w: 20, d: 16, h: 36, style: 'glass_blue', baseColor: 0xcadce8, accentColor: 0x1e3a5f, signText: 'MALURI SUITES', signColor: '#1d4ed8', maxHp: 210 },
    { name: 'Cheras Sentral', x: 90, z: 330, w: 20, d: 16, h: 24, style: 'mall', baseColor: 0xeee8dd, accentColor: 0x7c2d12, signText: 'CHERAS SENTRAL', signColor: '#b45309', maxHp: 190 },
    { name: 'Salak South Garden', x: -90, z: 270, w: 20, d: 16, h: 28, style: 'office', baseColor: 0xe3dfd6, accentColor: 0x334155, signText: 'SALAK SOUTH', signColor: '#475569', maxHp: 170 },
    { name: 'Seputeh Heights', x: -150, z: 270, w: 20, d: 16, h: 40, style: 'glass_teal', baseColor: 0xc9e0e3, accentColor: 0x164e63, signText: 'SEPUTEH HEIGHTS', signColor: '#0e7490', maxHp: 240 },
    { name: 'Jalan Ipoh Row', x: -330, z: -150, w: 18, d: 14, h: 16, style: 'shophouse', baseColor: 0xe8d5be, accentColor: 0x7f1d1d, signText: 'JALAN IPOH', signColor: '#991b1b', maxHp: 130 },
    { name: 'Sentul Depot', x: -150, z: -274, w: 22, d: 16, h: 15, style: 'shophouse', baseColor: 0xdccbb5, accentColor: 0x5c3c2a, signText: 'SENTUL DEPOT', signColor: '#92400e', maxHp: 150 },
    { name: 'Setiawangsa Mall', x: 270, z: -450, w: 22, d: 16, h: 22, style: 'mall', baseColor: 0xeee8dc, accentColor: 0x14532d, signText: 'SETIAWANGSA', signColor: '#15803d', maxHp: 180 },

    // Newly Expanded Greater KL Outer Districts (clear of rivers, Masjid Jamek & KL Football Field!)
    { name: 'Setapak Sentral', x: -90, z: -390, w: 24, d: 20, h: 28, style: 'mall', baseColor: 0xede6d9, accentColor: 0x3b424c, signText: 'SETAPAK SENTRAL', signColor: '#1d4ed8', maxHp: 210 },
    { name: 'Kepong Metro', x: -270, z: -390, w: 26, d: 22, h: 44, style: 'glass_teal', baseColor: 0xcbe2e6, accentColor: 0x164e63, signText: 'KEPONG METRO', signColor: '#0e7490', maxHp: 260 },
    { name: 'Sentul East Suites', x: 90, z: -390, w: 24, d: 20, h: 52, style: 'glass_blue', baseColor: 0xc9dbe8, accentColor: 0x1e3a5f, signText: 'SENTUL EAST', signColor: '#1e40af', maxHp: 280 },
    { name: 'Melawati Mall', x: 270, z: -390, w: 26, d: 22, h: 26, style: 'mall', baseColor: 0xf0e9dd, accentColor: 0x14532d, signText: 'MELAWATI MALL', signColor: '#15803d', maxHp: 220 },
    { name: 'Ampang Waterfront', x: 390, z: -270, w: 22, d: 24, h: 42, style: 'glass_bronze', baseColor: 0xe3d6c4, accentColor: 0x453528, signText: 'AMPANG WATERFRONT', signColor: '#92400e', maxHp: 260 },
    { name: 'Ulu Kelang Heights', x: 390, z: -150, w: 22, d: 22, h: 56, style: 'glass_blue', baseColor: 0xc8dceb, accentColor: 0x1e3a5f, signText: 'ULU KELANG', signColor: '#1d4ed8', maxHp: 300 },
    { name: 'Pandan Perdana', x: 390, z: -30, w: 22, d: 22, h: 48, style: 'glass_teal', baseColor: 0xc8e0e3, accentColor: 0x0f766e, signText: 'PANDAN PERDANA', signColor: '#0f766e', maxHp: 280 },
    { name: 'Taman Maluri East', x: 390, z: 90, w: 22, d: 22, h: 38, style: 'office', baseColor: 0xe2e6ea, accentColor: 0x334155, signText: 'TAMAN MALURI', signColor: '#475569', maxHp: 230 },
    { name: 'Cheras Perdana', x: 390, z: 270, w: 24, d: 22, h: 46, style: 'glass_bronze', baseColor: 0xe2d4c1, accentColor: 0x453528, signText: 'CHERAS PERDANA', signColor: '#b45309', maxHp: 260 },
    { name: 'Kuchai Lama Plaza', x: 390, z: 330, w: 24, d: 22, h: 34, style: 'mall', baseColor: 0xebe6dd, accentColor: 0x7c2d12, signText: 'KUCHAI LAMA', signColor: '#b91c1c', maxHp: 220 },
    { name: 'Sungai Besi Tower', x: 150, z: 330, w: 24, d: 22, h: 54, style: 'glass_blue', baseColor: 0xcadce8, accentColor: 0x1e3a5f, signText: 'SUNGAI BESI', signColor: '#1d4ed8', maxHp: 290 },
    { name: 'Bangsar South', x: -450, z: 270, w: 24, d: 22, h: 62, style: 'glass_teal', baseColor: 0xc8e2e6, accentColor: 0x155e75, signText: 'BANGSAR SOUTH', signColor: '#0e7490', maxHp: 320 },
    { name: 'Damansara Heights', x: -450, z: -150, w: 22, d: 24, h: 50, style: 'glass_bronze', baseColor: 0xe5d7c4, accentColor: 0x453528, signText: 'DAMANSARA HTS', signColor: '#92400e', maxHp: 270 },
    { name: 'Pantai Hillpark', x: -450, z: 150, w: 22, d: 24, h: 44, style: 'glass_blue', baseColor: 0xcbdde8, accentColor: 0x1e3a5f, signText: 'PANTAI HILLPARK', signColor: '#1e40af', maxHp: 250 },
    { name: 'Bukit Jalil South', x: -90, z: 450, w: 26, d: 22, h: 36, style: 'mall', baseColor: 0xeee8dc, accentColor: 0x15803d, signText: 'BUKIT JALIL', signColor: '#15803d', maxHp: 240 },
    { name: 'Desa Petaling', x: 150, z: 450, w: 24, d: 22, h: 42, style: 'office', baseColor: 0xdfe4e8, accentColor: 0x334155, signText: 'DESA PETALING', signColor: '#334155', maxHp: 230 },
  ];

  defs.forEach((d, idx) => {
    b.push({ ...d, id: `bldg_${idx}`, destructible: true });
  });

  // Procedural dense real-KL urban infill filling every empty block across -570..+570
  // (marked destructible: false so mergeStaticCitySubtree batches ALL infill into minimal draw calls!)
  let seed = 19082027;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const districtSigns = [
    ['BRICKFIELDS', '#c2410c'],
    ['CHOW KIT', '#b91c1c'],
    ['PUDU KL', '#9a3412'],
    ['KG. BARU', '#0f766e'],
    ['AMPANG', '#1d4ed8'],
    ['SETAPAK', '#15803d'],
    ['SENTUL', '#475569'],
    ['KEPONG', '#0e7490'],
    ['CHERAS', '#b45309'],
    ['BANGSAR', '#6d28d9'],
    ['SEPUTEH', '#0369a1'],
    ['BUKIT JALIL', '#15803d'],
    ['MONT KIARA', '#1e3a5f'],
    ['DESA PARKCITY', '#0f766e'],
    ['WANGSA MAJU', '#1d4ed8'],
    ['KUCHAI LAMA', '#b91c1c'],
    ['SEGAMBUT', '#334155'],
    ['DAMANSARA', '#7c2d12'],
    ['SRI PETALING', '#0e7490'],
    ['SUNGAI BESI', '#1e40af'],
    ['TITIWANGSA', '#92400e'],
    ['TAMAN MALURI', '#334155'],
    ['PANTAI DALAM', '#1d4ed8'],
    ['PANDAN INDAH', '#0f766e'],
  ] as const;
  const styles: BuildingDef['style'][] = ['glass_blue', 'glass_teal', 'glass_bronze', 'shophouse', 'office', 'mall'];
  const baseColors = [0xcadce8, 0xc8e0e3, 0xe3d6c4, 0xebdac4, 0xdce2e8, 0xeee9df, 0xd5dfe8, 0xe5d8c8];
  const accentColors = [0x1e3a5f, 0x0f766e, 0x453528, 0x7c2d12, 0x334155, 0x155e75, 0x7f1d1d, 0x14532d];

  const reservedCenters: Array<[number, number, number]> = [
    [PETRONAS_POS.x, PETRONAS_POS.z, 34],
    [KL_TOWER_POS.x, KL_TOWER_POS.z, 30],
    [MERDEKA_118_POS.x, MERDEKA_118_POS.z, 30],
    [EXCHANGE_106_POS.x, EXCHANGE_106_POS.z, 30],
    [TRX_MALL_POS.x, TRX_MALL_POS.z, 26],
    [PAVILION_KL_POS.x, PAVILION_KL_POS.z, 28],
    [LOT_10_POS.x, LOT_10_POS.z, 24],
    [MENARA_MAYBANK_POS.x, MENARA_MAYBANK_POS.z, 24],
    [MENARA_TM_POS.x, MENARA_TM_POS.z, 24],
    [ILHAM_TOWER_POS.x, ILHAM_TOWER_POS.z, 24],
    [BERJAYA_TS_POS.x, BERJAYA_TS_POS.z, 28],
    [OPEN_PARKING_LOT_POS.x, OPEN_PARKING_LOT_POS.z, 30],
    [POLICE_STATION_POS.x, POLICE_STATION_POS.z, 30],
    [FIRE_STATION_POS.x, FIRE_STATION_POS.z, 30],
    [SCHOOL_POS.x, SCHOOL_POS.z, 30],
    [KUEN_CHENG_POS.x, KUEN_CHENG_POS.z, 32],
    [OPRUS_SHOWROOM_POS.x, OPRUS_SHOWROOM_POS.z, 30],
    [RAHMAH_AUTO_POS.x, RAHMAH_AUTO_POS.z, 30],
    [CUSTOM_PLOT_POS.x, CUSTOM_PLOT_POS.z, 32],
    [390, -90, 32],
    [390, 30, 32],
    [450, -30, 32],
    [KL_FOOTBALL_FIELD_POS.x, KL_FOOTBALL_FIELD_POS.z, 32],
    [MASJID_JAMEK_POS.x, MASJID_JAMEK_POS.z, 36],
  ];

  const isBlockOccupied = (cx: number, cz: number): boolean => {
    // Keep the entire KL CNY Race Track apron (-270..270, -920..-520) completely clear of buildings!
    if (cx > -296 && cx < 296 && cz > -945 && cz < -485) return true;
    // Keep KLCC Park & Lake Symphony clear
    if (cx > KLCC_PARK_BOUNDS.minX - 24 && cx < KLCC_PARK_BOUNDS.maxX + 24 && cz > KLCC_PARK_BOUNDS.minZ - 24 && cz < KLCC_PARK_BOUNDS.maxZ + 24) return true;
    // Keep rivers & canal banks completely open
    if (Math.abs(cx - KL_RIVER_KLANG_X) < 30) return true;
    if (cx <= KL_RIVER_KLANG_X && Math.abs(cz - KL_RIVER_GOMBAK_Z) < 28) return true;
    if (cx >= KL_RIVER_KLANG_X && Math.abs(cz - KL_RIVER_SOUTH_Z) < 28) return true;
    // Keep elevated highways, slip-ramps & Plaza Tol corridors completely clear
    for (const h of HIGHWAY_SEGMENTS) {
      if (h.axis === 'x' && Math.abs(cz - h.coord) < 28 && cx > h.min - 48 && cx < h.max + 48) return true;
      if (h.axis === 'z' && Math.abs(cx - h.coord) < 28 && cz > h.min - 48 && cz < h.max + 48) return true;
    }
    for (const r of HIGHWAY_RAMPS) {
      const lo = Math.min(r.lowPos, r.highPos) - 18;
      const hi = Math.max(r.lowPos, r.highPos) + 18;
      if (r.axis === 'x' && Math.abs(cz - r.coord) < r.width * 0.5 + 22 && cx > lo && cx < hi) return true;
      if (r.axis === 'z' && Math.abs(cx - r.coord) < r.width * 0.5 + 22 && cz > lo && cz < hi) return true;
      if (r.mergeBox && cx > r.mergeBox.minX - 20 && cx < r.mergeBox.maxX + 20 && cz > r.mergeBox.minZ - 20 && cz < r.mergeBox.maxZ + 20) return true;
    }
    // Keep Taman-Taman Perumahan compounds clear
    for (const t of TAMAN_SUBURBS) {
      if (Math.abs(cx - t.centerX) < t.width * 0.5 + 22 && Math.abs(cz - t.centerZ) < t.depth * 0.5 + 22) return true;
    }
    // Keep hero landmarks & civic venues clear
    for (const [rx, rz, rad] of reservedCenters) {
      if (Math.hypot(cx - rx, cz - rz) < rad + 18) return true;
    }
    // Keep existing named buildings clear
    for (const d of defs) {
      if (Math.abs(cx - d.x) < d.w * 0.5 + 24 && Math.abs(cz - d.z) < d.d * 0.5 + 24) return true;
    }
    return false;
  };

  let infillIdx = 0;
  for (let bx = -570; bx <= 570; bx += 60) {
    for (let bz = -570; bz <= 570; bz += 60) {
      // Skip corners outside rounded city basin slightly for organic skyline
      if (Math.hypot(bx, bz) > 770) continue;
      if (isBlockOccupied(bx, bz)) continue;
      const distCenter = Math.hypot(bx, bz);
      const isOuter = distCenter > 420;
      const pattern = rand();
      const [signLabel, signCol] = districtSigns[Math.floor(rand() * districtSigns.length)];

      if (pattern < 0.34) {
        // Dense row of 2 wide shophouse/office slabs filling the block edge-to-edge
        for (const ox of [-11.5, 11.5]) {
          const si = Math.floor(rand() * 3) + 3; // shophouse/office/mall
          const ci = Math.floor(rand() * baseColors.length);
          b.push({
            id: `inf_${infillIdx++}`,
            name: `${signLabel} Block`,
            x: bx + ox,
            z: bz + (rand() - 0.5) * 3,
            w: 19 + rand() * 3,
            d: 34 + rand() * 8,
            h: isOuter ? 16 + rand() * 24 : 18 + rand() * 30,
            style: styles[si],
            baseColor: baseColors[ci],
            accentColor: accentColors[ci],
            signText: ox < 0 ? signLabel : undefined,
            signColor: signCol,
            maxHp: 99999,
            destructible: false,
          });
        }
      } else if (pattern < 0.68) {
        // Twin Kuala Lumpur high-rise condo / commercial towers on a podium
        for (const oz of [-11.5, 11.5]) {
          const si = Math.floor(rand() * 3); // glass_blue/teal/bronze
          const ci = Math.floor(rand() * baseColors.length);
          const tall = isOuter ? 28 + rand() * 36 : 36 + rand() * 44;
          b.push({
            id: `inf_${infillIdx++}`,
            name: `${signLabel} Residences`,
            x: bx + (rand() - 0.5) * 4,
            z: bz + oz,
            w: 32 + rand() * 8,
            d: 18 + rand() * 3,
            h: tall,
            style: styles[si],
            baseColor: baseColors[ci],
            accentColor: accentColors[ci],
            signText: oz < 0 ? signLabel : undefined,
            signColor: signCol,
            maxHp: 99999,
            destructible: false,
          });
        }
      } else {
        // 4-corner compact urban KL neighborhood block (bustling realistic density!)
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const si = Math.floor(rand() * styles.length);
            const ci = Math.floor(rand() * baseColors.length);
            const h = si === 3 ? 12 + rand() * 10 : 20 + rand() * (isOuter ? 26 : 38);
            b.push({
              id: `inf_${infillIdx++}`,
              name: `${signLabel} Plaza`,
              x: bx + sx * 11.8,
              z: bz + sz * 11.8,
              w: 18.5 + rand() * 2.5,
              d: 18.5 + rand() * 2.5,
              h,
              style: styles[si],
              baseColor: baseColors[ci],
              accentColor: accentColors[ci],
              signText: sx === -1 && sz === -1 ? signLabel : undefined,
              signColor: signCol,
              maxHp: 99999,
              destructible: false,
            });
          }
        }
      }
    }
  }

  // Distant horizon skyline towers OUTSIDE the Ring Road (±600), roads, highways & framing the KL CNY Race Track perimeter (never on the track!)
  const skylineRing: Array<[number, number, number, number, number, BuildingDef['style']]> = [
    // East outer skyline (x = 655, clear of roads/highways/South Riverwalk)
    [655, -390, 32, 30, 118, 'glass_blue'],
    [655, -145, 34, 30, 146, 'glass_teal'],
    [655, -55, 30, 34, 116, 'glass_bronze'],
    [655, 290, 32, 30, 128, 'glass_blue'],
    // South outer skyline (z = 655, clear of x = 0 outbound road & MEX/SPRINT)
    [335, 655, 32, 28, 112, 'glass_teal'],
    [95, 655, 36, 30, 142, 'glass_blue'],
    [-335, 655, 32, 28, 108, 'glass_bronze'],
    // West outer skyline (x = -655, clear of Sungai Gombak z = -30, z = 0 outbound & AKLEH/Federal)
    [-655, 285, 32, 30, 124, 'glass_teal'],
    [-655, 95, 30, 32, 134, 'glass_blue'],
    [-655, -145, 34, 30, 126, 'glass_teal'],
    [-655, -390, 32, 30, 112, 'glass_bronze'],
    // KL CNY Race Track Perimeter Skyline (surrounding west, east & north strictly outside [-270..270, -920..-520] & clear of x=-300 outbound road!)
    [-345, -670, 30, 28, 92, 'glass_bronze'],
    [-345, -790, 32, 28, 108, 'glass_blue'],
    [-345, -900, 30, 28, 84, 'glass_teal'],
    [315, -660, 32, 28, 114, 'glass_teal'],
    [315, -780, 34, 30, 132, 'glass_blue'],
    [315, -900, 30, 28, 96, 'glass_bronze'],
    [-160, -965, 34, 28, 86, 'glass_teal'],
    [0, -965, 38, 30, 102, 'glass_blue'],
    [160, -965, 34, 28, 88, 'glass_bronze'],
  ];

  skylineRing.forEach(([x, z, w, d, h, style], idx) => {
    b.push({
      id: `sky_${idx}`,
      name: 'Greater KL Tower',
      x, z, w, d, h, style,
      baseColor: 0xd0d8e0,
      accentColor: 0x2f3b48,
      maxHp: 99999,
      destructible: false,
    });
  });

  // Strict final guard: guarantee ZERO buildings overlap any elevated highway deck, ramp, merge apron, or Plaza Tol canopy
  const clearsHighways = (bld: BuildingDef): boolean => {
    const bx0 = bld.x - bld.w * 0.5;
    const bx1 = bld.x + bld.w * 0.5;
    const bz0 = bld.z - bld.d * 0.5;
    const bz1 = bld.z + bld.d * 0.5;
    const hwHalf = HIGHWAY_WIDTH * 0.5 + 1.5; // deck + Jersey barrier clearance
    for (const h of HIGHWAY_SEGMENTS) {
      const hx0 = h.axis === 'x' ? h.min - 48 : h.coord - hwHalf;
      const hx1 = h.axis === 'x' ? h.max + 48 : h.coord + hwHalf;
      const hz0 = h.axis === 'z' ? h.min - 48 : h.coord - hwHalf;
      const hz1 = h.axis === 'z' ? h.max + 48 : h.coord + hwHalf;
      if (bx1 > hx0 && bx0 < hx1 && bz1 > hz0 && bz0 < hz1) return false;
    }
    for (const t of PLAZA_TOLS) {
      const tw = (t.width + 9.5) * 0.5 + 1.0; // real canopy crown + clearance
      const td = 8.5;
      const tx0 = t.axis === 'x' ? t.pos - td : t.coord - tw;
      const tx1 = t.axis === 'x' ? t.pos + td : t.coord + tw;
      const tz0 = t.axis === 'z' ? t.pos - td : t.coord - tw;
      const tz1 = t.axis === 'z' ? t.pos + td : t.coord + tw;
      if (bx1 > tx0 && bx0 < tx1 && bz1 > tz0 && bz0 < tz1) return false;
    }
    for (const r of HIGHWAY_RAMPS) {
      const rw = r.width * 0.5 + 1.5;
      const lo = Math.min(r.lowPos, r.highPos);
      const hi = Math.max(r.lowPos, r.highPos);
      const rx0 = r.axis === 'x' ? lo : r.coord - rw;
      const rx1 = r.axis === 'x' ? hi : r.coord + rw;
      const rz0 = r.axis === 'z' ? lo : r.coord - rw;
      const rz1 = r.axis === 'z' ? hi : r.coord + rw;
      if (bx1 > rx0 && bx0 < rx1 && bz1 > rz0 && bz0 < rz1) return false;
      if (r.mergeBox) {
        const m = r.mergeBox;
        if (bx1 > m.minX - 1.5 && bx0 < m.maxX + 1.5 && bz1 > m.minZ - 1.5 && bz0 < m.maxZ + 1.5) return false;
      }
    }
    return true;
  };

  return b.filter(clearsHighways);
}

export function isOnRoad(x: number, z: number, pad = 0): boolean {
  const half = ROAD_WIDTH * 0.5 + pad;
  for (const rx of ROAD_COORDS_X) {
    if (Math.abs(x - rx) <= half) return true;
  }
  for (const rz of ROAD_COORDS_Z) {
    if (Math.abs(z - rz) <= half) return true;
  }
  return false;
}

export const MONORAIL_LOOP_BOUNDS = {
  minX: -240,
  maxX: 240,
  minZ: -300,
  maxZ: 240,
  cornerR: 16,
  elevatedY: 13.8,
};

export const LRT_LOOP_BOUNDS = {
  minX: -300,
  maxX: 300,
  minZ: -312,
  maxZ: 300,
  cornerR: 18,
  elevatedY: 17.6,
};

export interface MonorailLoopSample {
  x: number;
  z: number;
  y: number;
  tangentX: number;
  tangentZ: number;
  yaw: number;
}

// Grand continuous, non-crossing closed loop running strictly above KL road corridors
// so it clears every skyscraper while touching downtown KL, dealerships, stations & ALL outskirts!
const _ML_CORNERS: Array<[number, number]> = [
  [60, 60],     // 0: SE central (Bukit Bintang / Pavilion KL)
  [-60, 60],    // 1: SW central (Lot 10 / Sungei Wang / Low Yat)
  [-60, -300],  // 2: N central-west (Menara KL / KLCC West / Titiwangsa / Taman Bangsar)
  [-240, -300], // 3: NW outskirt (Taman TTDI)
  [-240, 240],  // 4: SW outskirt (Chow Kit / Rahmah Auto / Nu Sentral / Mid Valley / Taman Seputeh)
  [240, 240],   // 5: SE outskirt (Petaling St / Merdeka 118 / Open Car Park / MyTown / Taman Midah Cheras)
  [240, -300],  // 6: NE outskirt (SMK School / Oprus Showroom / Balai Bomba / Ampang / Taman Sri Hartamas)
  [60, -300],   // 7: N central-east (Taman Melawati / Balai Polis PDRM -> back South past KLCC East!)
];

// Outer Greater KL Ring Loop for the 6-Carriage LRT KL Line — expands across the ENTIRE map
// including all outer suburbs, malls, estates & landmarks without intersecting Monorail tracks!
const _LRT_CORNERS: Array<[number, number]> = [
  [300, 300],   // 0: SE outer (Cheras Sentral / Salak South)
  [-300, 300],  // 1: SW outer (KL Sentral Outer / KL Gateway)
  [-300, -312], // 2: NW outer (Jalan Ipoh / TTDI North) — offset north of Monorail Z=-300
  [300, -312],  // 3: NE outer (Wangsa Walk / Ampang Hilir)
];

interface _MLSeg {
  kind: 'line' | 'arc';
  startD: number;
  len: number;
  // line
  x0?: number;
  z0?: number;
  x1?: number;
  z1?: number;
  tx?: number;
  tz?: number;
  // arc
  cx?: number;
  cz?: number;
  r?: number;
  a0?: number;
  aDir?: 1 | -1;
}

interface _LoopGeom {
  segs: _MLSeg[];
  totalLen: number;
  elevatedY: number;
}

function buildClosedLoopGeom(corners: Array<[number, number]>, cornerR: number, elevatedY: number): _LoopGeom {
  const segs: _MLSeg[] = [];
  let totalLen = 0;
  const N = corners.length;

  const dirVec = (i: number): [number, number] => {
    const a = corners[i];
    const b = corners[(i + 1) % N];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    return [dx / len, dz / len];
  };

  for (let i = 0; i < N; i++) {
    const prev = corners[(i - 1 + N) % N];
    const curr = corners[i];
    const next = corners[(i + 1) % N];

    const [inX, inZ] = dirVec((i - 1 + N) % N);
    const [outX, outZ] = dirVec(i);

    const prevEdgeLen = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    const nextEdgeLen = Math.hypot(next[0] - curr[0], next[1] - curr[1]);
    const rPrev = Math.min(cornerR, prevEdgeLen * 0.35);
    const rCurr = Math.min(cornerR, Math.min(prevEdgeLen, nextEdgeLen) * 0.35);

    const lx0 = prev[0] + inX * rPrev;
    const lz0 = prev[1] + inZ * rPrev;
    const lx1 = curr[0] - inX * rCurr;
    const lz1 = curr[1] - inZ * rCurr;
    const lineLen = Math.hypot(lx1 - lx0, lz1 - lz0);
    if (lineLen > 0.01) {
      segs.push({
        kind: 'line',
        startD: totalLen,
        len: lineLen,
        x0: lx0,
        z0: lz0,
        x1: lx1,
        z1: lz1,
        tx: inX,
        tz: inZ,
      });
      totalLen += lineLen;
    }

    const cross = inX * outZ - inZ * outX;
    const aDir: 1 | -1 = cross >= 0 ? 1 : -1;
    const nx = aDir === 1 ? -inZ : inZ;
    const nz = aDir === 1 ? inX : -inX;
    const cx = lx1 + nx * rCurr;
    const cz = lz1 + nz * rCurr;
    const a0 = Math.atan2(lz1 - cz, lx1 - cx);
    const arcLen = Math.PI * 0.5 * rCurr;

    segs.push({
      kind: 'arc',
      startD: totalLen,
      len: arcLen,
      cx,
      cz,
      r: rCurr,
      a0,
      aDir,
    });
    totalLen += arcLen;
  }

  return { segs, totalLen, elevatedY };
}

const _MONORAIL_GEOM = buildClosedLoopGeom(_ML_CORNERS, MONORAIL_LOOP_BOUNDS.cornerR, MONORAIL_LOOP_BOUNDS.elevatedY);
const _LRT_GEOM = buildClosedLoopGeom(_LRT_CORNERS, LRT_LOOP_BOUNDS.cornerR, LRT_LOOP_BOUNDS.elevatedY);

function getLoopGeom(lineId: TransitLineId): _LoopGeom {
  return lineId === 'lrt_kl' ? _LRT_GEOM : _MONORAIL_GEOM;
}

function sampleLoopGeom(geom: _LoopGeom, uRaw: number): MonorailLoopSample {
  const y = geom.elevatedY;
  const u = ((uRaw % 1) + 1) % 1;
  const d = u * geom.totalLen;

  for (let i = 0; i < geom.segs.length; i++) {
    const seg = geom.segs[i];
    if (d <= seg.startD + seg.len || i === geom.segs.length - 1) {
      const local = Math.max(0, Math.min(seg.len, d - seg.startD));
      if (seg.kind === 'line') {
        const t = seg.len > 0 ? local / seg.len : 0;
        const x = seg.x0! + (seg.x1! - seg.x0!) * t;
        const z = seg.z0! + (seg.z1! - seg.z0!) * t;
        return {
          x,
          z,
          y,
          tangentX: seg.tx!,
          tangentZ: seg.tz!,
          yaw: Math.atan2(seg.tx!, seg.tz!),
        };
      }
      const ang = seg.a0! + seg.aDir! * (local / seg.r!);
      const x = seg.cx! + Math.cos(ang) * seg.r!;
      const z = seg.cz! + Math.sin(ang) * seg.r!;
      const tx = -Math.sin(ang) * seg.aDir!;
      const tz = Math.cos(ang) * seg.aDir!;
      return { x, z, y, tangentX: tx, tangentZ: tz, yaw: Math.atan2(tx, tz) };
    }
  }
  const f = geom.segs[0];
  return { x: f.x0!, z: f.z0!, y, tangentX: f.tx!, tangentZ: f.tz!, yaw: Math.atan2(f.tx!, f.tz!) };
}

export function getTransitLoopLength(lineId: TransitLineId): number {
  return getLoopGeom(lineId).totalLen;
}

export function getTransitLoopPoint(lineId: TransitLineId, uRaw: number): MonorailLoopSample {
  return sampleLoopGeom(getLoopGeom(lineId), uRaw);
}

export function getMonorailLoopLength(): number {
  return _MONORAIL_GEOM.totalLen;
}

/**
 * Exact arc-length parameterization around the grand citywide Monorail KL Line loop.
 * Track beam segments, support piers, stations, and all trains share this exact curve
 * so there are zero gaps and smooth cornering everywhere across KL and its outskirts.
 */
export function getMonorailLoopPoint(uRaw: number): MonorailLoopSample {
  return sampleLoopGeom(_MONORAIL_GEOM, uRaw);
}

/** Find exact loopU closest to a world (x, z) point on a given transit loop */
function findClosestLoopU(lineId: TransitLineId, tx: number, tz: number): number {
  const geom = getLoopGeom(lineId);
  let bestU = 0;
  let bestD = Infinity;
  const samples = 1000;
  for (let i = 0; i < samples; i++) {
    const u = i / samples;
    const p = sampleLoopGeom(geom, u);
    const dd = (p.x - tx) * (p.x - tx) + (p.z - tz) * (p.z - tz);
    if (dd < bestD) {
      bestD = dd;
      bestU = u;
    }
  }
  return bestU;
}

function makeLoopStation(
  lineId: TransitLineId,
  id: string,
  name: string,
  targetX: number,
  targetZ: number,
  doorOffset = 8.4,
): TransitStationDef {
  const loopU = findClosestLoopU(lineId, targetX, targetZ);
  const s = getTransitLoopPoint(lineId, loopU);
  // Platform sits cleanly on the outward side of the loop (negative offset flips inward)
  const outX = s.tangentZ;
  const outZ = -s.tangentX;
  return {
    id,
    lineId,
    name,
    loopU,
    x: s.x,
    z: s.z,
    yaw: s.yaw,
    pos: s.x,
    underground: false,
    doorX: s.x + outX * doorOffset,
    doorZ: s.z + outZ * doorOffset,
  };
}

export interface TransitStationDef {
  id: string;
  lineId: TransitLineId;
  name: string;
  loopU: number;
  x: number;
  z: number;
  yaw: number;
  pos: number;
  underground: boolean;
  doorX: number; // street-level boarding point
  doorZ: number;
}

export interface TransitLineDef {
  id: TransitLineId;
  name: string;
  shortName: string;
  color: string;
  hex: number;
  elevatedY: number;
  carriages: number;
  stations: TransitStationDef[];
}

// 12 well-spaced Monorail stations (~200–280m apart) so full announcements finish before arrival!
const _RAW_MONORAIL_STATIONS: TransitStationDef[] = [
  makeLoopStation('monorail_kl', 'mk_bukit_bintang', 'Bukit Bintang · Pavilion', 0, 60),
  makeLoopStation('monorail_kl', 'mk_kl_tower', 'Menara KL · Raja Chulan', -60, -70),
  makeLoopStation('monorail_kl', 'mk_klcc_w', 'KLCC West · Avenue K', -60, -260),
  makeLoopStation('monorail_kl', 'mk_ttdi', 'Taman TTDI', -240, -225),
  makeLoopStation('monorail_kl', 'mk_rahmah', 'Rahmah Auto · KL Sentral', -240, 20),
  makeLoopStation('monorail_kl', 'mk_seputeh', 'Taman Seputeh', -200, 240),
  makeLoopStation('monorail_kl', 'mk_petaling', 'Petaling St · Merdeka 118', -15, 240),
  makeLoopStation('monorail_kl', 'mk_cheras', 'MyTown · Taman Midah', 195, 240),
  makeLoopStation('monorail_kl', 'mk_school', 'SMK School · TRX East', 240, 65),
  makeLoopStation('monorail_kl', 'mk_oprus', 'Oprus Showroom · Bomba KL', 240, -145),
  makeLoopStation('monorail_kl', 'mk_police', 'Balai Polis · Melawati', 130, -300),
  makeLoopStation('monorail_kl', 'mk_klcc_e', 'KLCC East · Suria KLCC', 60, -145),
].sort((a, b) => a.loopU - b.loopU);

// 12 evenly spaced outer-ring LRT KL stations (~175–230m apart) covering the full map & outskirts!
const _RAW_LRT_STATIONS: TransitStationDef[] = [
  makeLoopStation('lrt_kl', 'lrt_cheras_sentral', 'Cheras Sentral', 120, 300, -8.4),
  makeLoopStation('lrt_kl', 'lrt_salak_south', 'Salak South Plaza', -55, 300, -8.4),
  makeLoopStation('lrt_kl', 'lrt_kl_sentral', 'KL Sentral Outer', -225, 300, -8.4),
  makeLoopStation('lrt_kl', 'lrt_mid_valley', 'Mid Valley Megamall', -300, 120, -8.4),
  makeLoopStation('lrt_kl', 'lrt_menara_tm', 'Menara TM · Bangsar', -300, -50, -8.4),
  makeLoopStation('lrt_kl', 'lrt_jalan_ipoh', 'Jalan Ipoh', -300, -205, -8.4),
  makeLoopStation('lrt_kl', 'lrt_ttdi_north', 'TTDI North', -175, -312, -8.4),
  makeLoopStation('lrt_kl', 'lrt_wangsa_maju', 'Setapak · Wangsa Maju', 10, -312, -8.4),
  makeLoopStation('lrt_kl', 'lrt_ampang_hilir', 'Ampang Hilir', 195, -312, -8.4),
  makeLoopStation('lrt_kl', 'lrt_wangsa_walk', 'Wangsa Walk Mall', 300, -190, -8.4),
  makeLoopStation('lrt_kl', 'lrt_custom_plot', 'Custom Villa Estate', 300, -25, -8.4),
  makeLoopStation('lrt_kl', 'lrt_trx_east', 'TRX Residences', 300, 145, -8.4),
].sort((a, b) => a.loopU - b.loopU);

export const TRANSIT_LINES: TransitLineDef[] = [
  {
    id: 'monorail_kl',
    name: 'Monorail KL Line',
    shortName: 'Monorail KL',
    color: '#84cc16',
    hex: 0x84cc16,
    elevatedY: MONORAIL_LOOP_BOUNDS.elevatedY,
    carriages: 2,
    stations: _RAW_MONORAIL_STATIONS,
  },
  {
    id: 'lrt_kl',
    name: 'LRT KL Line (6-Car)',
    shortName: 'LRT KL',
    color: '#0ea5e9',
    hex: 0x0ea5e9,
    elevatedY: LRT_LOOP_BOUNDS.elevatedY,
    carriages: 6,
    stations: _RAW_LRT_STATIONS,
  },
];

export const ALL_TRANSIT_STATIONS: TransitStationDef[] = TRANSIT_LINES.flatMap((l) => l.stations);

export function getTransitElevation(line: TransitLineDef, _pos: number): { y: number; underground: boolean } {
  return { y: line.elevatedY, underground: false };
}

export interface MissionDef {
  id: string;
  title: string;
  shortDesc: string;
  reward: number;
  startX: number;
  startZ: number;
}

export const MISSIONS_LIST: MissionDef[] = [
  {
    id: 'courier',
    title: 'KLCC Courier Run',
    shortDesc: 'Enter Pavilion KL Mall and collect the briefcase',
    reward: 8000,
    startX: 26,
    startZ: 109,
  },
  {
    id: 'mayhem',
    title: 'Bukit Bintang Mayhem',
    shortDesc: 'Destroy 2 buildings across Kuala Lumpur',
    reward: 15000,
    startX: 28,
    startZ: 26,
  },
  {
    id: 'highway',
    title: 'Highway Midnight Dash',
    shortDesc: 'Hit 110 km/h on AKLEH and reach Exchange 106',
    reward: 12000,
    startX: -80,
    startZ: -206,
  },
  {
    id: 'hartamas',
    title: 'Taman Hartamas Raid',
    shortDesc: 'Steal a car inside Taman Sri Hartamas, reach Menara KL',
    reward: 14000,
    startX: 295,
    startZ: -280,
  },
  {
    id: 'merdeka',
    title: 'Merdeka 118 Heist',
    shortDesc: 'Enter Level 118 Skydeck, steal vault data, exit safely',
    reward: 25000,
    startX: -148,
    startZ: 172,
  },
];

