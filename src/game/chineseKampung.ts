import * as THREE from 'three';
import { optimizeVehicleMeshCount } from './cityOptimizer';
import { buildVehicleModel } from './models';
import type { GraphicsQuality, VehicleType } from './types';

export interface KampungSolidBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

export interface KampungUpdateCallbacks {
  onDoubleHorn?: (distance: number) => void;
  onFirecrackerPop?: (distance: number) => void;
}

export interface ChineseKampungBuildResult {
  group: THREE.Group;
  /** Moving gates, distance-culled interiors, lanterns, AI cars, NPCs & firecracker VFX (skip static batching!). */
  dynamicGroup: THREE.Group;
  solidBoxes: KampungSolidBox[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  /** Unified collision check (static walls/fences + closed interactive gates + moving kampung AI cars). */
  isBlocked: (localX: number, localZ: number, pad: number, y?: number) => boolean;
  /** Returns prompt text if player (or vehicle) is near any interactive house gate. */
  getNearestGatePrompt: (localX: number, localZ: number, maxDist?: number) => string | null;
  /** Toggle open/closed state of nearest interactive house gate. Returns status message or null. */
  toggleNearestGate: (localX: number, localZ: number, maxDist?: number) => string | null;
  update: (
    time: number,
    dt: number,
    nightFactor: number,
    playerLocalX: number,
    playerLocalZ: number,
    camLocalX: number,
    camLocalZ: number,
    callbacks?: KampungUpdateCallbacks,
    quality?: GraphicsQuality,
  ) => void;
}

const VILLAGE_HALF_W = 82;
const VILLAGE_HALF_D = 70;
const MAIN_ROAD_W = 7.0;
const SUB_ROAD_W = 6.0;

type PastelVariant = 'mint' | 'cream' | 'yellow' | 'blue' | 'pink';

interface HouseSpec {
  id: number;
  cx: number;
  cz: number;
  /** 0 = faces south (+Z), PI = faces north (-Z) */
  facing: 0 | typeof Math.PI;
  pastel: PastelVariant;
  roof: 'zinc' | 'terracotta';
  gateStyle: 'slide' | 'swing';
  carSide: -1 | 1;
  houseNumber: string;
  couplet: [string, string, string];
  parkedCar?: { type: VehicleType; color: number };
}

const PASTEL_PALETTES: Record<PastelVariant, { wall: string; brick: string; hex: number; roofTrim: number }> = {
  mint: { wall: '#a3c8b2', brick: '#d7e0d6', hex: 0xa3c8b2, roofTrim: 0x2f483b },
  cream: { wall: '#ece0c7', brick: '#dfd4c1', hex: 0xece0c7, roofTrim: 0x5d4332 },
  yellow: { wall: '#eedb9a', brick: '#e3dbc5', hex: 0xeedb9a, roofTrim: 0x624a2b },
  blue: { wall: '#9fc0d4', brick: '#d5dde4', hex: 0x9fc0d4, roofTrim: 0x2c4254 },
  pink: { wall: '#e8b4bc', brick: '#e5d4d7', hex: 0xe8b4bc, roofTrim: 0x6a3540 },
};

const PASTEL_ORDER: PastelVariant[] = ['mint', 'cream', 'yellow', 'blue', 'pink'];

const COUPLETS: Array<[string, string, string]> = [
  ['迎春接福', '四季平安', '恭喜发财'],
  ['万事如意', '合家平安', '新年快乐'],
  ['步步高升', '吉星高照', '新春大吉'],
  ['财源广进', '出入平安', '福满人间'],
  ['春回大地', '笑口常开', '马到成功'],
  ['岁岁平安', '年年有余', '合家欢乐'],
];

const PARKED_TYPES: VehicleType[] = ['myvi', 'saga', 'axia', 'vios', 'city', 'sedan', 's70'];
const PARKED_COLORS = [0x1d4ed8, 0xe2e8f0, 0xdc2626, 0x94a3b8, 0x0f766e, 0xd97706, 0x1e293b, 0xf8fafc];

// 20 neatly arranged Kampung Baru houses along 3 narrow intersecting lanes (z = -36, 0, +36)
const HOUSE_SPECS: HouseSpec[] = (() => {
  const list: HouseSpec[] = [];
  const rows: Array<{ xs: number[]; cz: number; facing: 0 | typeof Math.PI; startNum: number }> = [
    // Row A: Main lane north side (facing south onto z = 0)
    { xs: [-54, -36, -18, 14, 32], cz: -16.5, facing: 0, startNum: 2 },
    // Row B: Main lane south side (facing north onto z = 0)
    { xs: [-54, -36, -18, 14, 32, 50], cz: 16.5, facing: Math.PI, startNum: 1 },
    // Row C: North lane north side (facing south onto z = -36)
    { xs: [-54, -36, -18, 14], cz: -52.5, facing: 0, startNum: 14 },
    // Row D: South lane south side (facing north onto z = +36)
    { xs: [-54, -36, -18, 14, 32], cz: 52.5, facing: Math.PI, startNum: 15 },
  ];
  let idx = 0;
  for (const row of rows) {
    row.xs.forEach((cx, ri) => {
      const hasCar = idx % 3 !== 1; // leave some open driveways for visiting AI cars & player parking!
      list.push({
        id: idx,
        cx,
        cz: row.cz,
        facing: row.facing,
        pastel: PASTEL_ORDER[(idx + ri) % PASTEL_ORDER.length],
        roof: idx % 2 === 0 ? 'zinc' : 'terracotta',
        gateStyle: idx % 2 === 0 ? 'slide' : 'swing',
        carSide: idx % 2 === 0 ? -1 : 1,
        houseNumber: `NO. ${row.startNum + ri * 2}`,
        couplet: COUPLETS[idx % COUPLETS.length],
        parkedCar: hasCar
          ? {
              type: PARKED_TYPES[idx % PARKED_TYPES.length],
              color: PARKED_COLORS[(idx * 3) % PARKED_COLORS.length],
            }
          : undefined,
      });
      idx++;
    });
  }
  return list;
})();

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
  rx = 1,
  ry = 1,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = rx > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = ry > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (rx > 1 || ry > 1) tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  return tex;
}

function createWallTex(upperHex: string, lowerHex: string): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = upperHex;
    ctx.fillRect(0, 0, w, h * 0.6);
    // Horizontal timber slats on upper wall
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < h * 0.6; y += 10) {
      ctx.fillRect(0, y, w, 2);
    }
    ctx.fillStyle = lowerHex;
    ctx.fillRect(0, h * 0.6, w, h * 0.4);
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let y = Math.floor(h * 0.6); y < h; y += 12) {
      ctx.fillRect(0, y, w, 2);
    }
  });
}

function createTileFloorTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e7dfd1';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c2b59f';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      const p = (i / 4) * w;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(180, 120, 90, 0.14)';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillRect(64, 64, 32, 32);
  }, 3, 2);
}

function createRoadTex(rx = 1, ry = 1): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#383c42';
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(4109);
    for (let i = 0; i < 240; i++) {
      const s = 48 + Math.floor(rng() * 24);
      ctx.fillStyle = `rgba(${s},${s},${s + 2},0.3)`;
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 2 + rng() * 5);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(3, 0, 2, h);
    ctx.fillRect(w - 5, 0, 2, h);
  }, rx, ry);
}

function createArchBannerTex(text: string): THREE.CanvasTexture {
  return makeCanvasTex(512, 112, (ctx, w, h) => {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  });
}

function createCoupletTex(text: string, horizontal: boolean): THREE.CanvasTexture {
  return makeCanvasTex(horizontal ? 256 : 64, horizontal ? 64 : 256, (ctx, w, h) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (horizontal) {
      ctx.font = 'bold 34px serif';
      ctx.fillText(text, w / 2, h / 2 + 2);
    } else {
      ctx.font = 'bold 38px serif';
      [...text].forEach((ch, idx) => {
        ctx.fillText(ch, w / 2, 38 + idx * 58);
      });
    }
  });
}

function createFuTex(): THREE.CanvasTexture {
  return makeCanvasTex(96, 96, (ctx, w, h) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(Math.PI); // upside-down 福 (福到!)
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 52px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('福', 0, 4);
    ctx.restore();
  });
}

function createLanternGlowTex(): THREE.CanvasTexture {
  return makeCanvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 110, 60, 0.92)');
    g.addColorStop(0.45, 'rgba(220, 38, 38, 0.42)');
    g.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function createSparkTex(): THREE.CanvasTexture {
  return makeCanvasTex(32, 32, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 255, 220, 1)');
    g.addColorStop(0.45, 'rgba(255, 175, 45, 0.8)');
    g.addColorStop(1, 'rgba(255, 70, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function createRedSmokeTex(): THREE.CanvasTexture {
  return makeCanvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(248, 130, 130, 0.55)');
    g.addColorStop(0.55, 'rgba(220, 140, 140, 0.22)');
    g.addColorStop(1, 'rgba(220, 140, 140, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

interface GateRuntime {
  house: HouseSpec;
  gateLocalX: number;
  gateLocalZ: number;
  gateWorldX: number;
  gateWorldZ: number;
  open: boolean;
  progress: number; // 0 closed .. 1 open
  slideMesh?: THREE.Mesh;
  swingLeft?: THREE.Group;
  swingRight?: THREE.Group;
  closedBox: KampungSolidBox;
  interiorGroup: THREE.Group;
}

interface KampungAiCar {
  group: THREE.Group;
  route: Array<[number, number]>;
  segIdx: number;
  segT: number;
  speed: number;
  baseSpeed: number;
  pauseTimer: number;
  hornCooldown: number;
  x: number;
  z: number;
  yaw: number;
  halfW: number;
  halfL: number;
}

export function buildChineseKampung(): ChineseKampungBuildResult {
  const group = new THREE.Group();
  group.name = 'RaubCNYKampungStatic';
  const dynamicGroup = new THREE.Group();
  dynamicGroup.name = 'RaubCNYKampungDynamic';
  group.add(dynamicGroup);

  const solidBoxes: KampungSolidBox[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const gates: GateRuntime[] = [];
  const rng = mulberry32(202708);

  // --- Shared procedural PBR materials & geometries (reused across ALL 20 houses!) ---
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x3f6b35, roughness: 0.96 });
  const roadMatH = new THREE.MeshStandardMaterial({ map: createRoadTex(12, 1), roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1 });
  const roadMatV = new THREE.MeshStandardMaterial({ map: createRoadTex(1, 10), roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1 });
  const porchFloorMat = new THREE.MeshStandardMaterial({ color: 0xcbc2b3, roughness: 0.85 });
  const tileFloorMat = new THREE.MeshStandardMaterial({ map: createTileFloorTex(), roughness: 0.55, metalness: 0.06 });
  const zincRoofMat = new THREE.MeshStandardMaterial({ color: 0x8d959e, roughness: 0.58, metalness: 0.52 });
  const terraRoofMat = new THREE.MeshStandardMaterial({ color: 0xa64e36, roughness: 0.78, metalness: 0.05 });
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.85 });
  const gateSteelMat = new THREE.MeshStandardMaterial({ color: 0x2f3e46, roughness: 0.48, metalness: 0.68 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1f, roughness: 0.72 });
  const woodSofaMat = new THREE.MeshStandardMaterial({ color: 0x7a4224, roughness: 0.62 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.82 });
  const tableClothMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.75 });
  const plasticRedMat = new THREE.MeshStandardMaterial({ color: 0xe11d2a, roughness: 0.38 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6e33, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a42f, roughness: 0.3, metalness: 0.78 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x6d503a, roughness: 0.9 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.7 });
  const indoorBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffb347, emissiveIntensity: 1.65 });
  const lanternBodyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 1.15, roughness: 0.42 });
  const lanternGlowMat = new THREE.MeshBasicMaterial({ map: createLanternGlowTex(), transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const fuMat = new THREE.MeshStandardMaterial({ map: createFuTex(), roughness: 0.48 });
  const coupletMats = COUPLETS.map(([l, r, top]) => ({
    left: new THREE.MeshStandardMaterial({ map: createCoupletTex(l, false), roughness: 0.45 }),
    right: new THREE.MeshStandardMaterial({ map: createCoupletTex(r, false), roughness: 0.45 }),
    top: new THREE.MeshStandardMaterial({ map: createCoupletTex(top, true), roughness: 0.45 }),
  }));
  const wallMats: Record<PastelVariant, THREE.MeshStandardMaterial> = {
    mint: new THREE.MeshStandardMaterial({ map: createWallTex(PASTEL_PALETTES.mint.wall, PASTEL_PALETTES.mint.brick), roughness: 0.85 }),
    cream: new THREE.MeshStandardMaterial({ map: createWallTex(PASTEL_PALETTES.cream.wall, PASTEL_PALETTES.cream.brick), roughness: 0.85 }),
    yellow: new THREE.MeshStandardMaterial({ map: createWallTex(PASTEL_PALETTES.yellow.wall, PASTEL_PALETTES.yellow.brick), roughness: 0.85 }),
    blue: new THREE.MeshStandardMaterial({ map: createWallTex(PASTEL_PALETTES.blue.wall, PASTEL_PALETTES.blue.brick), roughness: 0.85 }),
    pink: new THREE.MeshStandardMaterial({ map: createWallTex(PASTEL_PALETTES.pink.wall, PASTEL_PALETTES.pink.brick), roughness: 0.85 }),
  };
  emissiveMaterials.push(indoorBulbMat, lanternBodyMat);

  // Shared Reusable Geometries
  const gHouseBodyBack = new THREE.BoxGeometry(8.8, 3.25, 0.25);
  const gHouseSideWall = new THREE.BoxGeometry(0.25, 3.25, 6.2);
  const gHouseFrontSeg = new THREE.BoxGeometry(3.3, 3.25, 0.25);
  const gHouseDoorLintel = new THREE.BoxGeometry(2.2, 0.9, 0.25);
  const gRoofSlope = new THREE.BoxGeometry(10.0, 0.14, 4.9);
  const gPorchRoof = new THREE.BoxGeometry(10.0, 0.12, 3.4);
  const gPorchSlab = new THREE.BoxGeometry(9.6, 0.22, 3.3);
  const gCarportRoof = new THREE.BoxGeometry(4.4, 0.12, 6.2);
  const gFenceSide = new THREE.BoxGeometry(0.22, 1.05, 13.8);
  const gFenceBack = new THREE.BoxGeometry(15.0, 1.05, 0.22);
  const gFenceFrontFlank = new THREE.BoxGeometry(5.1, 1.05, 0.26);
  const gGatePillar = new THREE.BoxGeometry(0.45, 1.55, 0.45);
  const gSlideGate = new THREE.BoxGeometry(4.4, 1.25, 0.1);
  const gSwingLeaf = new THREE.BoxGeometry(2.16, 1.25, 0.1);
  const gUnitBox = new THREE.BoxGeometry(1, 1, 1);
  const gCylinder = new THREE.CylinderGeometry(1, 1, 1, 10);
  const gSphere = new THREE.SphereGeometry(1, 8, 8);
  const gDoorPlane = new THREE.PlaneGeometry(0.75, 0.75);
  const gCoupletV = new THREE.PlaneGeometry(0.28, 1.75);
  const gCoupletH = new THREE.PlaneGeometry(1.9, 0.34);

  // --- Base Village Ground & 3 Narrow Intersecting Lanes ---
  const base = new THREE.Mesh(new THREE.PlaneGeometry(VILLAGE_HALF_W * 2, VILLAGE_HALF_D * 2), groundMat);
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.01;
  group.add(base);

  const addLaneH = (z: number, w: number, x0: number, x1: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, w), roadMatH);
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) * 0.5, 0.04, z);
    group.add(m);
  };
  const addLaneV = (x: number, w: number, z0: number, z1: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, z1 - z0), roadMatV);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.042, (z0 + z1) * 0.5);
    group.add(m);
  };
  // Main central lane + North lane + South lane + Cross connectors
  addLaneH(0, MAIN_ROAD_W, -VILLAGE_HALF_W, VILLAGE_HALF_W);
  addLaneH(-36, SUB_ROAD_W, -71, 38);
  addLaneH(36, SUB_ROAD_W, -71, 69);
  addLaneV(-68, SUB_ROAD_W, -39, 39);
  addLaneV(0, SUB_ROAD_W, -VILLAGE_HALF_D, VILLAGE_HALF_D);
  addLaneV(66, SUB_ROAD_W, -3, 39);

  // Village West Welcome Archway (facing Bentong rural road!)
  const archTex = createArchBannerTex('劳勿华人新村 · 恭贺新禧');
  const archMat = new THREE.MeshStandardMaterial({ map: archTex, roughness: 0.45, side: THREE.DoubleSide });
  const aGrp = new THREE.Group();
  aGrp.position.set(-78, 0, 0);
  aGrp.rotation.y = Math.PI / 2;
  group.add(aGrp);
  for (const sx of [-4.6, 4.6]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 8), tableClothMat);
    p.position.set(sx, 3.1, 0);
    aGrp.add(p);
  }
  const archBar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.35, 0.5), archMat);
  archBar.position.set(0, 5.7, 0);
  aGrp.add(archBar);
  const archRoof = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.32, 1.8), terraRoofMat);
  archRoof.position.set(0, 6.5, 0);
  aGrp.add(archRoof);

  // Collect instanced props across the whole village
  const lanternPositions: Array<{ x: number; y: number; z: number; s: number }> = [];
  const npcActors: Array<{ x: number; z: number; yaw: number; phase: number; role: 'porch' | 'gate' | 'kid'; shirt: number; pants: number; scale: number }> = [];
  const scrapMatrices: THREE.Matrix4[] = [];
  const tmpObj = new THREE.Object3D();

  const festiveShirts = [0xdc2626, 0xb91c1c, 0xef4444, 0xf59e0b, 0xfbbf24, 0x991b1b, 0xf87171];
  const pantsPalette = [0x1e293b, 0x334155, 0x292524, 0x451a03];

  const pushRotatedBox = (cx: number, cz: number, facing: number, lx0: number, lx1: number, lz0: number, lz1: number, maxY: number) => {
    const cos = Math.cos(facing);
    const sin = Math.sin(facing);
    const pts: Array<[number, number]> = [
      [lx0, lz0], [lx1, lz0], [lx0, lz1], [lx1, lz1],
    ];
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [px, pz] of pts) {
      const wx = cx + px * cos + pz * sin;
      const wz = cz - px * sin + pz * cos;
      if (wx < minX) minX = wx;
      if (wx > maxX) maxX = wx;
      if (wz < minZ) minZ = wz;
      if (wz > maxZ) maxZ = wz;
    }
    solidBoxes.push({ minX, maxX, minZ, maxZ, maxY });
  };

  // --- Build All 20 Houses with Interactive Gates, Cozy Enterable Interiors & Family Gatherings ---
  for (const spec of HOUSE_SPECS) {
    const hGrp = new THREE.Group();
    hGrp.position.set(spec.cx, 0, spec.cz);
    hGrp.rotation.y = spec.facing;
    group.add(hGrp);

    const wMat = wallMats[spec.pastel];
    const rMat = spec.roof === 'zinc' ? zincRoofMat : terraRoofMat;
    const cp = coupletMats[spec.id % coupletMats.length];

    // Yard pad + Porch slab + Tiled interior floor (y = 0.08)
    const intFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 6.0), tileFloorMat);
    intFloor.rotation.x = -Math.PI / 2;
    intFloor.position.set(-0.6 * spec.carSide, 0.09, -2.5);
    hGrp.add(intFloor);

    const bodyX = -0.6 * spec.carSide;
    const bodyZ = -2.5;
    // Open front wall with WIDE 2.2m doorway so player walks smoothly inside!
    const backWall = new THREE.Mesh(gHouseBodyBack, wMat);
    backWall.position.set(bodyX, 1.63, bodyZ - 3.0);
    hGrp.add(backWall);
    const leftWall = new THREE.Mesh(gHouseSideWall, wMat);
    leftWall.position.set(bodyX - 4.28, 1.63, bodyZ);
    hGrp.add(leftWall);
    const rightWall = new THREE.Mesh(gHouseSideWall, wMat);
    rightWall.position.set(bodyX + 4.28, 1.63, bodyZ);
    hGrp.add(rightWall);
    const fLeft = new THREE.Mesh(gHouseFrontSeg, wMat);
    fLeft.position.set(bodyX - 2.75, 1.63, bodyZ + 3.0);
    hGrp.add(fLeft);
    const fRight = new THREE.Mesh(gHouseFrontSeg, wMat);
    fRight.position.set(bodyX + 2.75, 1.63, bodyZ + 3.0);
    hGrp.add(fRight);
    const lintel = new THREE.Mesh(gHouseDoorLintel, wMat);
    lintel.position.set(bodyX, 2.8, bodyZ + 3.0);
    hGrp.add(lintel);

    // Windows (front louvered trim)
    for (const wx of [-2.9, 2.9]) {
      const win = new THREE.Mesh(gUnitBox, windowMat);
      win.position.set(bodyX + wx, 1.65, bodyZ + 3.16);
      win.scale.set(1.35, 1.15, 0.06);
      hGrp.add(win);
    }

    // Chunlian Spring Festival couplets flanking front door + upside-down Fu scroll
    const cL = new THREE.Mesh(gCoupletV, cp.left);
    cL.position.set(bodyX - 1.28, 1.45, bodyZ + 3.16);
    hGrp.add(cL);
    const cR = new THREE.Mesh(gCoupletV, cp.right);
    cR.position.set(bodyX + 1.28, 1.45, bodyZ + 3.16);
    hGrp.add(cR);
    const cT = new THREE.Mesh(gCoupletH, cp.top);
    cT.position.set(bodyX, 2.52, bodyZ + 3.16);
    hGrp.add(cT);
    const fu = new THREE.Mesh(gDoorPlane, fuMat);
    fu.position.set(bodyX, 1.55, bodyZ + 3.16);
    hGrp.add(fu);

    // Pitched main roof + Front veranda porch + Side carport roof
    const rfF = new THREE.Mesh(gRoofSlope, rMat);
    rfF.position.set(bodyX, 3.85, bodyZ + 1.9);
    rfF.rotation.x = 0.34;
    hGrp.add(rfF);
    const rfB = new THREE.Mesh(gRoofSlope, rMat);
    rfB.position.set(bodyX, 3.85, bodyZ - 1.9);
    rfB.rotation.x = -0.34;
    hGrp.add(rfB);
    const porchSlab = new THREE.Mesh(gPorchSlab, porchFloorMat);
    porchSlab.position.set(bodyX, 0.11, bodyZ + 4.75);
    hGrp.add(porchSlab);
    const porchRoof = new THREE.Mesh(gPorchRoof, rMat);
    porchRoof.position.set(bodyX, 2.95, bodyZ + 4.75);
    porchRoof.rotation.x = 0.08;
    hGrp.add(porchRoof);
    for (const px of [-4.2, 4.2]) {
      const col = new THREE.Mesh(gUnitBox, fenceMat);
      col.position.set(bodyX + px, 1.48, bodyZ + 6.1);
      col.scale.set(0.22, 2.95, 0.22);
      hGrp.add(col);
    }

    // Covered Carport driveway on spec.carSide (leave wide open so player can park inside!)
    const cpX = spec.carSide * 4.4;
    const cpRoof = new THREE.Mesh(gCarportRoof, zincRoofMat);
    cpRoof.position.set(cpX, 2.75, 4.2);
    cpRoof.rotation.z = spec.carSide * -0.05;
    hGrp.add(cpRoof);
    // Optional parked Malaysian car in driveway
    if (spec.parkedCar) {
      const rig = buildVehicleModel(spec.parkedCar.type, spec.parkedCar.color);
      optimizeVehicleMeshCount(rig.group, undefined, true);
      rig.group.position.set(cpX, 0.08, 4.4);
      rig.group.rotation.y = 0;
      hGrp.add(rig.group);
    }

    // Perimeter fences (front flanking walls leave wide 4.4m driveway gate opening centered at x = 0, z = +8.8!)
    const fSideL = new THREE.Mesh(gFenceSide, fenceMat);
    fSideL.position.set(-7.4, 0.52, 1.9);
    hGrp.add(fSideL);
    const fSideR = new THREE.Mesh(gFenceSide, fenceMat);
    fSideR.position.set(7.4, 0.52, 1.9);
    hGrp.add(fSideR);
    const fBack = new THREE.Mesh(gFenceBack, fenceMat);
    fBack.position.set(0, 0.52, -5.0);
    hGrp.add(fBack);
    const fFL = new THREE.Mesh(gFenceFrontFlank, fenceMat);
    fFL.position.set(-4.9, 0.52, 8.8);
    hGrp.add(fFL);
    const fFR = new THREE.Mesh(gFenceFrontFlank, fenceMat);
    fFR.position.set(4.9, 0.52, 8.8);
    hGrp.add(fFR);
    for (const gx of [-2.25, 2.25]) {
      const pil = new THREE.Mesh(gGatePillar, fenceMat);
      pil.position.set(gx, 0.78, 8.8);
      hGrp.add(pil);
    }

    // Potted kumquat trees flanking entrance gate
    for (const kx of [-2.9, 2.9]) {
      const pot = new THREE.Mesh(gCylinder, potMat);
      pot.position.set(kx, 0.28, 8.1);
      pot.scale.set(0.32, 0.52, 0.32);
      hGrp.add(pot);
      const bush = new THREE.Mesh(gSphere, leafMat);
      bush.position.set(kx, 0.85, 8.1);
      bush.scale.set(0.45, 0.5, 0.45);
      hGrp.add(bush);
      const orange = new THREE.Mesh(gSphere, orangeMat);
      orange.position.set(kx + 0.22, 0.95, 8.32);
      orange.scale.set(0.08, 0.08, 0.08);
      hGrp.add(orange);
    }

    // Front porch round reunion table + red plastic chairs
    const pTab = new THREE.Mesh(gCylinder, tableClothMat);
    pTab.position.set(bodyX - spec.carSide * 1.6, 0.72, bodyZ + 4.9);
    pTab.scale.set(0.68, 0.08, 0.68);
    hGrp.add(pTab);
    const pLeg = new THREE.Mesh(gCylinder, darkWoodMat);
    pLeg.position.set(bodyX - spec.carSide * 1.6, 0.35, bodyZ + 4.9);
    pLeg.scale.set(0.12, 0.7, 0.12);
    hGrp.add(pLeg);
    for (let ci = 0; ci < 3; ci++) {
      const a = ci * ((Math.PI * 2) / 3) + 0.4;
      const ch = new THREE.Mesh(gUnitBox, plasticRedMat);
      ch.position.set(bodyX - spec.carSide * 1.6 + Math.cos(a) * 1.0, 0.25, bodyZ + 4.9 + Math.sin(a) * 1.0);
      ch.scale.set(0.38, 0.5, 0.38);
      hGrp.add(ch);
    }

    // Red porch hanging lanterns (world coords inside village)
    for (const lx of [-2.8, 0, 2.8]) {
      const cos = Math.cos(spec.facing);
      const sin = Math.sin(spec.facing);
      const pZ = bodyZ + 6.15;
      const wx = spec.cx + (bodyX + lx) * cos + pZ * sin;
      const wz = spec.cz - (bodyX + lx) * sin + pZ * cos;
      lanternPositions.push({ x: wx, y: 2.55, z: wz, s: 0.92 });
    }

    // Solid house walls & perimeter fences (leaves front doorway & driveway gate open when gateOpen!)
    pushRotatedBox(spec.cx, spec.cz, spec.facing, bodyX - 4.4, bodyX + 4.4, bodyZ - 3.15, bodyZ - 2.85, 3.6); // back wall
    pushRotatedBox(spec.cx, spec.cz, spec.facing, bodyX - 4.42, bodyX - 4.12, bodyZ - 3.0, bodyZ + 3.0, 3.6); // left wall
    pushRotatedBox(spec.cx, spec.cz, spec.facing, bodyX + 4.12, bodyX + 4.42, bodyZ - 3.0, bodyZ + 3.0, 3.6); // right wall
    pushRotatedBox(spec.cx, spec.cz, spec.facing, bodyX - 4.4, bodyX - 1.15, bodyZ + 2.85, bodyZ + 3.15, 3.6); // front-left wall (leaves 2.3m door!)
    pushRotatedBox(spec.cx, spec.cz, spec.facing, bodyX + 1.15, bodyX + 4.4, bodyZ + 2.85, bodyZ + 3.15, 3.6); // front-right wall
    pushRotatedBox(spec.cx, spec.cz, spec.facing, -7.55, -7.25, -5.0, 8.8, 1.4); // left fence
    pushRotatedBox(spec.cx, spec.cz, spec.facing, 7.25, 7.55, -5.0, 8.8, 1.4); // right fence
    pushRotatedBox(spec.cx, spec.cz, spec.facing, -7.5, 7.5, -5.15, -4.85, 1.4); // back fence
    pushRotatedBox(spec.cx, spec.cz, spec.facing, -7.5, -2.35, 8.65, 8.95, 1.4); // front-left fence
    pushRotatedBox(spec.cx, spec.cz, spec.facing, 2.35, 7.5, 8.65, 8.95, 1.4); // front-right fence

    // --- Interactive Front Metal Gate (animated inside dynamicGroup!) ---
    const dynHouseGrp = new THREE.Group();
    dynHouseGrp.position.set(spec.cx, 0, spec.cz);
    dynHouseGrp.rotation.y = spec.facing;
    dynamicGroup.add(dynHouseGrp);

    const cosF = Math.cos(spec.facing);
    const sinF = Math.sin(spec.facing);
    const gateWorldX = spec.cx + 0 * cosF + 8.8 * sinF;
    const gateWorldZ = spec.cz - 0 * sinF + 8.8 * cosF;

    const gateBoxPts: Array<[number, number]> = [[-2.2, 8.62], [2.2, 8.62], [-2.2, 8.98], [2.2, 8.98]];
    let gMinX = Infinity, gMaxX = -Infinity, gMinZ = Infinity, gMaxZ = -Infinity;
    for (const [px, pz] of gateBoxPts) {
      const wx = spec.cx + px * cosF + pz * sinF;
      const wz = spec.cz - px * sinF + pz * cosF;
      gMinX = Math.min(gMinX, wx);
      gMaxX = Math.max(gMaxX, wx);
      gMinZ = Math.min(gMinZ, wz);
      gMaxZ = Math.max(gMaxZ, wz);
    }

    const gateRuntime: GateRuntime = {
      house: spec,
      gateLocalX: 0,
      gateLocalZ: 8.8,
      gateWorldX,
      gateWorldZ,
      open: spec.id % 4 === 0, // a few houses start open so AI cars can drive right in!
      progress: spec.id % 4 === 0 ? 1 : 0,
      closedBox: { minX: gMinX, maxX: gMaxX, minZ: gMinZ, maxZ: gMaxZ, maxY: 1.55 },
      interiorGroup: new THREE.Group(),
    };

    if (spec.gateStyle === 'slide') {
      const sm = new THREE.Mesh(gSlideGate, gateSteelMat);
      sm.position.set(gateRuntime.open ? 3.8 : 0, 0.72, 8.8);
      dynHouseGrp.add(sm);
      gateRuntime.slideMesh = sm;
    } else {
      const pL = new THREE.Group();
      pL.position.set(-2.18, 0.72, 8.8);
      const leafL = new THREE.Mesh(gSwingLeaf, gateSteelMat);
      leafL.position.set(1.08, 0, 0);
      pL.add(leafL);
      pL.rotation.y = gateRuntime.open ? -1.35 : 0;
      dynHouseGrp.add(pL);

      const pR = new THREE.Group();
      pR.position.set(2.18, 0.72, 8.8);
      const leafR = new THREE.Mesh(gSwingLeaf, gateSteelMat);
      leafR.position.set(-1.08, 0, 0);
      pR.add(leafR);
      pR.rotation.y = gateRuntime.open ? 1.35 : 0;
      dynHouseGrp.add(pR);

      gateRuntime.swingLeft = pL;
      gateRuntime.swingRight = pR;
    }

    // --- Cozy Lightweight Enterable Interior (DISTANCE-CULLED beyond 26m!) ---
    const ig = gateRuntime.interiorGroup;
    ig.position.set(bodyX, 0, bodyZ);
    // Warm ceiling bulb
    const bulb = new THREE.Mesh(gSphere, indoorBulbMat);
    bulb.position.set(0, 3.02, 0.2);
    bulb.scale.set(0.18, 0.14, 0.18);
    ig.add(bulb);
    // Wooden Sofa Set + Coffee Table (living room left)
    const sofaBase = new THREE.Mesh(gUnitBox, woodSofaMat);
    sofaBase.position.set(-2.85, 0.28, 0.2);
    sofaBase.scale.set(1.05, 0.42, 2.3);
    ig.add(sofaBase);
    const sofaCush = new THREE.Mesh(gUnitBox, cushionMat);
    sofaCush.position.set(-2.85, 0.56, 0.2);
    sofaCush.scale.set(0.95, 0.18, 2.15);
    ig.add(sofaCush);
    const sofaBack = new THREE.Mesh(gUnitBox, woodSofaMat);
    sofaBack.position.set(-3.32, 0.78, 0.2);
    sofaBack.scale.set(0.16, 0.65, 2.3);
    ig.add(sofaBack);
    const cTable = new THREE.Mesh(gUnitBox, darkWoodMat);
    cTable.position.set(-1.55, 0.34, 0.2);
    cTable.scale.set(0.85, 0.45, 1.35);
    ig.add(cTable);
    // Round Reunion-Dinner Dining Table covered in festive dishes & mandarin oranges (right side)
    const dTop = new THREE.Mesh(gCylinder, tableClothMat);
    dTop.position.set(1.85, 0.76, -0.15);
    dTop.scale.set(1.12, 0.08, 1.12);
    ig.add(dTop);
    const dPed = new THREE.Mesh(gCylinder, darkWoodMat);
    dPed.position.set(1.85, 0.38, -0.15);
    dPed.scale.set(0.22, 0.72, 0.22);
    ig.add(dPed);
    for (let di = 0; di < 5; di++) {
      const da = (di / 5) * Math.PI * 2;
      const dish = new THREE.Mesh(gCylinder, di === 0 ? orangeMat : dishMat);
      dish.position.set(1.85 + Math.cos(da) * 0.52, 0.85, -0.15 + Math.sin(da) * 0.52);
      dish.scale.set(0.2, 0.05, 0.2);
      ig.add(dish);
    }
    for (let si = 0; si < 4; si++) {
      const sa = (si / 4) * Math.PI * 2 + 0.4;
      const stool = new THREE.Mesh(gCylinder, plasticRedMat);
      stool.position.set(1.85 + Math.cos(sa) * 1.38, 0.26, -0.15 + Math.sin(sa) * 1.38);
      stool.scale.set(0.22, 0.48, 0.22);
      ig.add(stool);
      // Indoor family NPC seated around the reunion table!
      const famCol = festiveShirts[(spec.id + si) % festiveShirts.length];
      const fTorso = new THREE.Mesh(gUnitBox, new THREE.MeshStandardMaterial({ color: famCol, roughness: 0.75 }));
      fTorso.position.set(1.85 + Math.cos(sa) * 1.4, 0.78, -0.15 + Math.sin(sa) * 1.4);
      fTorso.scale.set(0.42, 0.58, 0.24);
      fTorso.rotation.y = Math.atan2(-Math.cos(sa), -Math.sin(sa));
      ig.add(fTorso);
      const fHead = new THREE.Mesh(gSphere, new THREE.MeshStandardMaterial({ color: 0xe6be98, roughness: 0.65 }));
      fHead.position.set(1.85 + Math.cos(sa) * 1.4, 1.24, -0.15 + Math.sin(sa) * 1.4);
      fHead.scale.set(0.15, 0.16, 0.15);
      ig.add(fHead);
    }
    // Traditional Ancestral Altar against back wall
    const altar = new THREE.Mesh(gUnitBox, darkWoodMat);
    altar.position.set(0, 0.56, -2.55);
    altar.scale.set(1.75, 1.05, 0.62);
    ig.add(altar);
    const censer = new THREE.Mesh(gCylinder, goldMat);
    censer.position.set(0, 1.22, -2.48);
    censer.scale.set(0.16, 0.22, 0.16);
    ig.add(censer);
    const wallHang = new THREE.Mesh(gDoorPlane, fuMat);
    wallHang.position.set(0, 2.08, -2.84);
    ig.add(wallHang);

    ig.visible = false; // culled initially until player approaches!
    dynHouseGrp.add(ig);
    gates.push(gateRuntime);

    // Outdoor Porch & Gate Family Gatherings (3 festive NPCs per house -> 60 family members across 20 houses!)
    const porchWx = spec.cx + (bodyX - spec.carSide * 0.8) * cosF + (bodyZ + 4.9) * sinF;
    const porchWz = spec.cz - (bodyX - spec.carSide * 0.8) * sinF + (bodyZ + 4.9) * cosF;
    npcActors.push(
      {
        x: porchWx + (rng() - 0.5) * 0.9,
        z: porchWz + (rng() - 0.5) * 0.8,
        yaw: spec.facing + (rng() - 0.5) * 1.2,
        phase: rng() * Math.PI * 2,
        role: 'porch',
        shirt: festiveShirts[spec.id % festiveShirts.length],
        pants: pantsPalette[spec.id % pantsPalette.length],
        scale: 0.92 + rng() * 0.14,
      },
      {
        x: gateWorldX + (rng() - 0.5) * 1.4,
        z: gateWorldZ + (spec.facing === 0 ? 1.05 : -1.05),
        yaw: spec.facing,
        phase: rng() * Math.PI * 2,
        role: 'gate',
        shirt: festiveShirts[(spec.id + 2) % festiveShirts.length],
        pants: pantsPalette[(spec.id + 1) % pantsPalette.length],
        scale: 0.92 + rng() * 0.14,
      },
    );
  }

  // Chinese Temple now stands prominently on its elevated main corner plot in Bandar Raub Town (raubTown.ts)!

  // --- Hanging Street Lantern Garlands Across Main Lane (InstancedMesh) ---
  for (let gx = -64; gx <= 48; gx += 22) {
    for (let li = 0; li < 5; li++) {
      const f = (li + 0.5) / 5;
      const z = -4.2 + f * 8.4;
      const sag = Math.sin(f * Math.PI) * 0.72;
      lanternPositions.push({ x: gx, y: 5.5 - sag, z, s: 1.02 });
    }
  }
  const lanternBodyInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 8, 8), lanternBodyMat, lanternPositions.length);
  const lanternGlowInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.4, 1.4), lanternGlowMat, lanternPositions.length * 2);
  lanternBodyInst.frustumCulled = false;
  lanternGlowInst.frustumCulled = false;
  const baseLanternMats: THREE.Matrix4[] = [];
  lanternPositions.forEach((lp, i) => {
    tmpObj.position.set(lp.x, lp.y, lp.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(lp.s, lp.s * 0.9, lp.s);
    tmpObj.updateMatrix();
    lanternBodyInst.setMatrixAt(i, tmpObj.matrix);
    baseLanternMats.push(tmpObj.matrix.clone());

    tmpObj.scale.set(lp.s, lp.s, lp.s);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.updateMatrix();
    lanternGlowInst.setMatrixAt(i * 2, tmpObj.matrix);
    tmpObj.rotation.set(0, Math.PI / 2, 0);
    tmpObj.updateMatrix();
    lanternGlowInst.setMatrixAt(i * 2 + 1, tmpObj.matrix);
  });
  dynamicGroup.add(lanternBodyInst, lanternGlowInst);

  // --- 6 Groups of Animated Kids Playing Firecrackers & Sparklers! ---
  const kidSpots: Array<[number, number]> = [
    [-46, -4.4], [-22, 4.4], [8, -4.4], [38, 4.4], [-34, -31.8], [18, 31.8],
  ];
  for (const [kx, kz] of kidSpots) {
    for (let ki = 0; ki < 2 + (Math.abs(kx) % 2 === 0 ? 1 : 0); ki++) {
      npcActors.push({
        x: kx + (ki - 1) * 1.15,
        z: kz + (rng() - 0.5) * 0.7,
        yaw: ki % 2 === 0 ? 0.6 : -0.6,
        phase: rng() * Math.PI * 2,
        role: 'kid',
        shirt: festiveShirts[Math.floor(rng() * festiveShirts.length)],
        pants: pantsPalette[Math.floor(rng() * pantsPalette.length)],
        scale: 0.64 + rng() * 0.08, // cheerful smaller kid proportions!
      });
    }
    // Red firecracker paper scraps scattered right around each kid group
    for (let si = 0; si < 26; si++) {
      tmpObj.position.set(kx + (rng() - 0.5) * 4.4, 0.075, kz + (rng() - 0.5) * 3.0);
      tmpObj.rotation.set(-Math.PI / 2, 0, rng() * Math.PI * 2);
      const sc = 0.8 + rng() * 0.8;
      tmpObj.scale.set(sc, sc, 1);
      tmpObj.updateMatrix();
      scrapMatrices.push(tmpObj.matrix.clone());
    }
  }
  const scrapMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.86, side: THREE.DoubleSide });
  const scrapInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.1), scrapMat, scrapMatrices.length);
  scrapMatrices.forEach((m, i) => scrapInst.setMatrixAt(i, m));
  group.add(scrapInst);

  // Firecracker Spark/Flash + Red Smoke Puff InstancedMeshes
  const sparkMat = new THREE.MeshBasicMaterial({ map: createSparkTex(), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const smokeMat = new THREE.MeshBasicMaterial({ map: createRedSmokeTex(), transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  const sparkCount = kidSpots.length * 6;
  const smokeCount = kidSpots.length * 4;
  const sparkInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.55, 0.55), sparkMat, sparkCount);
  const smokeInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.4, 1.4), smokeMat, smokeCount);
  sparkInst.frustumCulled = false;
  smokeInst.frustumCulled = false;
  dynamicGroup.add(sparkInst, smokeInst);

  // --- Instanced Outdoor Family & Kids Crowd ---
  const nCount = npcActors.length;
  const torsoInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.6, 0.24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }), nCount);
  const headInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 7, 7), new THREE.MeshStandardMaterial({ color: 0xe6be98, roughness: 0.65 }), nCount);
  const legsInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.7, 0.2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), nCount);
  torsoInst.frustumCulled = false;
  headInst.frustumCulled = false;
  legsInst.frustumCulled = false;
  const _col = new THREE.Color();
  npcActors.forEach((a, i) => {
    _col.setHex(a.shirt);
    torsoInst.setColorAt(i, _col);
    _col.setHex(a.pants);
    legsInst.setColorAt(i, _col);
  });
  if (torsoInst.instanceColor) torsoInst.instanceColor.needsUpdate = true;
  if (legsInst.instanceColor) legsInst.instanceColor.needsUpdate = true;
  dynamicGroup.add(torsoInst, headInst, legsInst);

  // --- 8 Active In-and-Out Malaysian AI Kampung Cars (with friendly double-honk!) ---
  const routes: Array<Array<[number, number]>> = [
    [[-80, -1.6], [64, -1.6], [64, 34.4], [-68, 34.4], [-68, 1.6], [-80, 1.6]],
    [[-80, 1.6], [0, 1.6], [0, -34.4], [-68, -34.4], [-68, -1.6], [-80, -1.6]],
    [[0, 34.4], [0, -34.4], [32, -34.4], [32, -25.5], [0, -25.5]],
    [[-54, -1.6], [-54, -7.2], [-54, -1.6], [30, -1.6], [30, 34.4], [-54, 34.4]],
  ];
  const aiCars: KampungAiCar[] = [];
  for (let i = 0; i < 8; i++) {
    const r = routes[i % routes.length];
    const rig = buildVehicleModel(PARKED_TYPES[i % PARKED_TYPES.length], PARKED_COLORS[(i * 2 + 1) % PARKED_COLORS.length]);
    optimizeVehicleMeshCount(rig.group, undefined, true);
    dynamicGroup.add(rig.group);
    aiCars.push({
      group: rig.group,
      route: r,
      segIdx: i % r.length,
      segT: (i * 0.31) % 1,
      speed: 4.0,
      baseSpeed: 3.4 + (i % 3) * 0.85,
      pauseTimer: 0,
      hornCooldown: 2 + i * 0.7,
      x: r[0][0],
      z: r[0][1],
      yaw: Math.PI / 2,
      halfW: Math.max(0.95, rig.width * 0.5),
      halfL: Math.max(2.05, rig.length * 0.5),
    });
  }

  // --- Helpers: Unified Solid Collision + Interactive Gate Prompt / Toggle ---
  const isBlocked = (lx: number, lz: number, pad: number, y = 0): boolean => {
    if (Math.abs(lx) > VILLAGE_HALF_W + pad + 1 || Math.abs(lz) > VILLAGE_HALF_D + pad + 1) return false;
    for (let i = 0; i < solidBoxes.length; i++) {
      const b = solidBoxes[i];
      if (y > b.maxY) continue;
      if (lx > b.minX - pad && lx < b.maxX + pad && lz > b.minZ - pad && lz < b.maxZ + pad) {
        return true;
      }
    }
    // Check CLOSED interactive gates only (open gates toggle cleanly so players can drive inside!)
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      if (g.open || g.progress > 0.45) continue;
      const b = g.closedBox;
      if (y > b.maxY) continue;
      if (lx > b.minX - pad && lx < b.maxX + pad && lz > b.minZ - pad && lz < b.maxZ + pad) {
        return true;
      }
    }
    // Check moving kampung AI cars
    if (y <= 3.0) {
      for (let i = 0; i < aiCars.length; i++) {
        const c = aiCars[i];
        const dx = lx - c.x;
        const dz = lz - c.z;
        if (Math.abs(dx) > c.halfL + pad + 1 || Math.abs(dz) > c.halfL + pad + 1) continue;
        const sY = Math.sin(c.yaw);
        const cY = Math.cos(c.yaw);
        const localZ = dx * sY + dz * cY;
        const localX = dx * cY - dz * sY;
        if (Math.abs(localX) < c.halfW + pad && Math.abs(localZ) < c.halfL + pad) return true;
      }
    }
    return false;
  };

  const findNearestGate = (lx: number, lz: number, maxDist = 7.5): GateRuntime | null => {
    let best: GateRuntime | null = null;
    let bestD = maxDist;
    for (let i = 0; i < gates.length; i++) {
      const d = Math.hypot(lx - gates[i].gateWorldX, lz - gates[i].gateWorldZ);
      if (d < bestD) {
        bestD = d;
        best = gates[i];
      }
    }
    return best;
  };

  const getNearestGatePrompt = (lx: number, lz: number, maxDist = 7.5): string | null => {
    const g = findNearestGate(lx, lz, maxDist);
    if (!g) return null;
    return `Press E to ${g.open ? 'Close' : 'Open'} ${g.house.houseNumber} Gate`;
  };

  const toggleNearestGate = (lx: number, lz: number, maxDist = 7.5): string | null => {
    const g = findNearestGate(lx, lz, maxDist);
    if (!g) return null;
    g.open = !g.open;
    return `${g.house.houseNumber} Gate ${g.open ? 'OPEN — Drive/Walk In!' : 'CLOSED'}`;
  };

  // --- Reusable update helpers ---
  const _swayMat = new THREE.Matrix4();
  const _rotZ = new THREE.Matrix4();
  const _body = new THREE.Object3D();
  const _part = new THREE.Object3D();
  const _matA = new THREE.Matrix4();
  const _matB = new THREE.Matrix4();
  let popTimer = 0.6;
  let lanternAccum = 0;
  let npcAccum = 0;
  let sparkAccum = 0;

  const update = (
    time: number,
    dt: number,
    nightFactor: number,
    playerLocalX: number,
    playerLocalZ: number,
    camLocalX: number,
    camLocalZ: number,
    callbacks?: KampungUpdateCallbacks,
    quality: GraphicsQuality = 'low',
  ) => {
    const villageRange = quality === 'low' ? 240 : quality === 'medium' ? 320 : 380;
    const inVillageRange = Math.hypot(camLocalX, camLocalZ) < villageRange;
    dynamicGroup.visible = inVillageRange;
    if (!inVillageRange) {
      for (let i = 0; i < gates.length; i++) gates[i].interiorGroup.visible = false;
      aiCars.forEach((c) => { c.group.visible = false; });
      return;
    }

    // 1. Animate interactive gates + distance-based interior culling (18m Low / 25m Med-High!)
    const interiorDist = quality === 'low' ? 18 : 25;
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      const tgt = g.open ? 1 : 0;
      if (Math.abs(g.progress - tgt) > 0.004) {
        g.progress = THREE.MathUtils.damp(g.progress, tgt, 5.5, dt);
        if (g.slideMesh) {
          g.slideMesh.position.x = THREE.MathUtils.lerp(0, 3.85, g.progress);
        } else if (g.swingLeft && g.swingRight) {
          g.swingLeft.rotation.y = THREE.MathUtils.lerp(0, -1.35, g.progress);
          g.swingRight.rotation.y = THREE.MathUtils.lerp(0, 1.35, g.progress);
        }
      }
      const dPlayer = Math.hypot(playerLocalX - g.house.cx, playerLocalZ - g.house.cz);
      g.interiorGroup.visible = dPlayer < interiorDist;
    }

    // 2. Lantern glow & throttled breeze sway (~12 Hz)
    lanternGlowMat.opacity = 0.28 + Math.max(0.25, nightFactor) * 0.56;
    lanternBodyMat.emissiveIntensity = 0.95 + nightFactor * 1.15;
    lanternAccum += dt;
    if (lanternAccum >= 0.08 && quality !== 'low') {
      lanternAccum = 0;
      for (let i = 0; i < baseLanternMats.length; i++) {
        _rotZ.makeRotationZ(Math.sin(time * 1.45 + i * 0.72) * 0.05);
        _swayMat.multiplyMatrices(baseLanternMats[i], _rotZ);
        lanternBodyInst.setMatrixAt(i, _swayMat);
      }
      lanternBodyInst.instanceMatrix.needsUpdate = true;
    }

    // 3. Throttled outdoor family gatherings & hopping kids (~14 Hz)
    npcAccum += dt;
    if (npcAccum >= 0.07) {
      npcAccum = 0;
      for (let i = 0; i < nCount; i++) {
        const a = npcActors[i];
        const bounce = a.role === 'kid' ? Math.abs(Math.sin(time * 5.2 + a.phase)) * 0.14 : Math.sin(time * 1.6 + a.phase) * 0.02;
        _body.position.set(a.x, 0.08 + bounce, a.z);
        _body.rotation.set(0, a.yaw + Math.sin(time * 1.1 + a.phase) * (a.role === 'kid' ? 0.35 : 0.12), 0);
        _body.scale.set(a.scale, a.scale, a.scale);
        _body.updateMatrix();
        _matA.copy(_body.matrix);

        _part.position.set(0, 0.35, 0);
        _part.rotation.set(0, 0, 0);
        _part.scale.set(1, 1, 1);
        _part.updateMatrix();
        legsInst.setMatrixAt(i, _matB.multiplyMatrices(_matA, _part.matrix));

        _part.position.set(0, 0.98, 0);
        _part.updateMatrix();
        torsoInst.setMatrixAt(i, _matB.multiplyMatrices(_matA, _part.matrix));

        _part.position.set(0, 1.42, 0);
        _part.updateMatrix();
        headInst.setMatrixAt(i, _matB.multiplyMatrices(_matA, _part.matrix));
      }
      torsoInst.instanceMatrix.needsUpdate = true;
      headInst.instanceMatrix.needsUpdate = true;
      legsInst.instanceMatrix.needsUpdate = true;
    }

    // 4. Kids firecracker sparks/smoke (culled on Low or when far, throttled ~18 Hz)
    let nearestKidDist = Infinity;
    for (let ki = 0; ki < kidSpots.length; ki++) {
      const [kx, kz] = kidSpots[ki];
      const d = Math.hypot(playerLocalX - kx, playerLocalZ - kz);
      if (d < nearestKidDist) nearestKidDist = d;
    }
    const showSparks = quality !== 'low' && nearestKidDist < 75;
    sparkInst.visible = showSparks;
    smokeInst.visible = showSparks;
    if (showSparks) {
      sparkAccum += dt;
      if (sparkAccum >= 0.055) {
        sparkAccum = 0;
        let spIdx = 0;
        let smIdx = 0;
        for (let ki = 0; ki < kidSpots.length; ki++) {
          const [kx, kz] = kidSpots[ki];
          for (let s = 0; s < 6; s++) {
            const life = (time * 3.8 + ki * 0.4 + s * 0.17) % 1;
            const ang = (s / 6) * Math.PI * 2 + time * 1.8;
            tmpObj.position.set(
              kx + Math.cos(ang) * (0.2 + life * 1.3),
              0.22 + Math.sin(life * Math.PI) * 1.15,
              kz + Math.sin(ang) * (0.2 + life * 1.3),
            );
            tmpObj.rotation.set(0, Math.atan2(camLocalX - kx, camLocalZ - kz), 0);
            const sc = (1 - life * 0.65) * (s % 2 === 0 ? 1.25 : 0.72);
            tmpObj.scale.set(sc, sc, 1);
            tmpObj.updateMatrix();
            sparkInst.setMatrixAt(spIdx++, tmpObj.matrix);
          }
          for (let sm = 0; sm < 4; sm++) {
            const life = (time * 0.65 + ki * 0.31 + sm * 0.25) % 1;
            tmpObj.position.set(
              kx + Math.sin(time + sm) * 0.5,
              0.35 + life * 2.1,
              kz + Math.cos(time + sm) * 0.5,
            );
            tmpObj.rotation.set(0, Math.atan2(camLocalX - kx, camLocalZ - kz), 0);
            const sc = 0.6 + life * 1.45;
            tmpObj.scale.set(sc, sc, 1);
            tmpObj.updateMatrix();
            smokeInst.setMatrixAt(smIdx++, tmpObj.matrix);
          }
        }
        sparkInst.instanceMatrix.needsUpdate = true;
        smokeInst.instanceMatrix.needsUpdate = true;
      }
    }

    popTimer -= dt;
    if (popTimer <= 0 && nearestKidDist < 48) {
      callbacks?.onFirecrackerPop?.(nearestKidDist);
      popTimer = 0.45 + Math.random() * 0.9;
    }

    // 5. Continuous Active AI Kampung Traffic + Friendly CNY "honk-honk!"
    for (let i = 0; i < aiCars.length; i++) {
      const c = aiCars[i];
      c.hornCooldown = Math.max(0, c.hornCooldown - dt);
      const p0 = c.route[c.segIdx];
      const nextIdx = (c.segIdx + 1) % c.route.length;
      const p1 = c.route[nextIdx];
      const segLen = Math.max(0.5, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]));

      if (c.pauseTimer > 0) {
        c.pauseTimer -= dt;
        c.speed = 0;
      } else {
        c.speed = THREE.MathUtils.damp(c.speed, c.baseSpeed, 3.0, dt);
        c.segT += (c.speed * dt) / segLen;
        if (c.segT >= 1) {
          c.segT = 0;
          c.segIdx = nextIdx;
          if (Math.random() < 0.45) {
            c.pauseTimer = 1.6 + Math.random() * 1.8;
            const dPlayer = Math.hypot(playerLocalX - c.x, playerLocalZ - c.z);
            if (dPlayer < 65 && c.hornCooldown <= 0) {
              callbacks?.onDoubleHorn?.(dPlayer);
              c.hornCooldown = 6.5 + Math.random() * 4;
            }
          }
        }
      }

      const a0 = c.route[c.segIdx];
      const a1 = c.route[(c.segIdx + 1) % c.route.length];
      c.x = THREE.MathUtils.lerp(a0[0], a1[0], c.segT);
      c.z = THREE.MathUtils.lerp(a0[1], a1[1], c.segT);
      c.yaw = Math.atan2(a1[0] - a0[0], a1[1] - a0[1]);

      const dCam = Math.hypot(c.x - camLocalX, c.z - camLocalZ);
      c.group.visible = dCam < 240;
      if (c.group.visible) {
        c.group.position.set(c.x, 0.08, c.z);
        c.group.rotation.y = c.yaw;
      }

      // Friendly double-honk when passing close to the player in narrow kampung lanes
      const dPlayer = Math.hypot(playerLocalX - c.x, playerLocalZ - c.z);
      if (dPlayer < 16 && c.hornCooldown <= 0) {
        callbacks?.onDoubleHorn?.(dPlayer);
        c.hornCooldown = 8.0 + Math.random() * 4;
      }
    }
  };

  return {
    group,
    dynamicGroup,
    solidBoxes,
    emissiveMaterials,
    isBlocked,
    getNearestGatePrompt,
    toggleNearestGate,
    update,
  };
}
