import * as THREE from 'three';
import { RAUB_ROUNDABOUT_POS, RAUB_TEMPLE_POS, RAUB_TOWN_BOUNDS, RAUB_TOWN_POS } from './cityLayout';
import { optimizeVehicleMeshCount } from './cityOptimizer';
import { buildKampungTemple } from './kampungTemple';
import { buildVehicleModel } from './models';
import type { VehicleType } from './types';

export interface RaubSolidBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

export interface RaubTownBuildResult {
  staticGroup: THREE.Group;
  dynamicGroup: THREE.Group;
  solidBoxes: RaubSolidBox[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  isBlocked: (worldX: number, worldZ: number, pad: number, y?: number) => boolean;
  update: (time: number, dt: number, nightFactor: number, camX: number, camZ: number, cullMinX?: number) => void;
}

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

function createAsphaltTex(rx = 1, ry = 1): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#31363d';
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(7711);
    for (let i = 0; i < 240; i++) {
      const s = 42 + Math.floor(rng() * 24);
      ctx.fillStyle = `rgba(${s},${s},${s + 2},0.3)`;
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 6, 2 + rng() * 8);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(3, 0, 2, h);
    ctx.fillRect(w - 5, 0, 2, h);
  }, rx, ry);
}

function createSignTex(text: string, bg: string, fg: string): THREE.CanvasTexture {
  return makeCanvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = fg;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 1);
  });
}

function createClockFaceTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * 42, h / 2 + Math.sin(a) * 42);
      ctx.lineTo(w / 2 + Math.cos(a) * 50, h / 2 + Math.sin(a) * 50);
      ctx.stroke();
    }
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2, h / 2 - 30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2 + 24, h / 2 + 12);
    ctx.stroke();
  });
}

const SHOPHOUSE_BRANDS: Array<{ name: string; bg: string; fg: string; wall: number }> = [
  { name: 'KOPITIAM RAUB', bg: '#7f1d1d', fg: '#fde047', wall: 0xefe2c6 },
  { name: 'PASAR MINI 88', bg: '#15803d', fg: '#ffffff', wall: 0xdbe7d8 },
  { name: 'MAYBANK', bg: '#facc15', fg: '#09090b', wall: 0xf4ead1 },
  { name: 'PUBLIC BANK', bg: '#b91c1c', fg: '#ffffff', wall: 0xe9dcd0 },
  { name: 'CIMB BANK', bg: '#991b1b', fg: '#fef2f2', wall: 0xe4e0da },
  { name: 'FARMASI RAUB', bg: '#0369a1', fg: '#ffffff', wall: 0xd6e4ed },
  { name: 'KEDAI KEK', bg: '#9a3412', fg: '#fde68a', wall: 0xf2dfd3 },
  { name: 'RESTORAN HAKKA', bg: '#b91c1c', fg: '#fef08a', wall: 0xecd8c4 },
  { name: 'KEDAI TAYAR', bg: '#1e3a8a', fg: '#fde047', wall: 0xd9e0e6 },
  { name: 'NASI KANDAR', bg: '#047857', fg: '#fef08a', wall: 0xe8e0cb },
  { name: 'KEDAI EMAS CNY', bg: '#7f1d1d', fg: '#facc15', wall: 0xf3e4c2 },
  { name: 'PASAR RAYA', bg: '#0f766e', fg: '#ffffff', wall: 0xdce7e4 },
];

export function buildRaubTown(): RaubTownBuildResult {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'BandarRaubStatic';
  const dynamicGroup = new THREE.Group();
  dynamicGroup.name = 'BandarRaubDynamic';

  const solidBoxes: RaubSolidBox[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const rng = mulberry32(882027);
  const tmpObj = new THREE.Object3D();

  const b = RAUB_TOWN_BOUNDS;
  const cx = RAUB_TOWN_POS.x;
  const cz = RAUB_TOWN_POS.z;

  // --- Shared PBR Materials ---
  const townGrassMat = new THREE.MeshStandardMaterial({ color: 0x3b6334, roughness: 0.96 });
  const roadMatH = new THREE.MeshStandardMaterial({ map: createAsphaltTex(16, 1), roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1 });
  const roadMatV = new THREE.MeshStandardMaterial({ map: createAsphaltTex(1, 14), roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xc2bab0, roughness: 0.9 });
  const roofTerraMat = new THREE.MeshStandardMaterial({ color: 0xa44b33, roughness: 0.78 });
  const awningRedMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.72 });
  const trimWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf3f0e8, roughness: 0.6 });
  const petronasTealMat = new THREE.MeshStandardMaterial({ color: 0x00857c, roughness: 0.35, metalness: 0.25 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.5, metalness: 0.65 });
  const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffb347, emissiveIntensity: 1.7 });
  const clockGlowMat = new THREE.MeshStandardMaterial({
    map: createClockFaceTex(),
    emissive: 0xffe4a0,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 1.15, roughness: 0.4 });
  const stoneTerraceMat = new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.86 });
  emissiveMaterials.push(lampBulbMat, clockGlowMat, lanternMat);

  // --- Base Ground Pad for Multi-Block Raub Town Grid (480m x 344m!) ---
  const base = new THREE.Mesh(new THREE.PlaneGeometry(b.halfW * 2, b.halfD * 2), townGrassMat);
  base.rotation.x = -Math.PI / 2;
  base.position.set(cx, 0.015, cz);
  staticGroup.add(base);

  const addRoadH = (z: number, w: number, x0: number, x1: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, w), roadMatH);
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) * 0.5, 0.04, z);
    staticGroup.add(m);
  };
  const addRoadV = (x: number, w: number, z0: number, z1: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, z1 - z0), roadMatV);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.042, (z0 + z1) * 0.5);
    staticGroup.add(m);
  };

  // Town road grid connecting Federal Route 8 (x=3820) -> Roundabout (3938) -> Kampung Baru (4138)
  addRoadH(0, 12.2, b.minX, 4142);       // Jalan Tok Shahrum (Main Street)
  addRoadH(-84, 10.0, b.minX + 10, b.maxX - 10); // North town ring street
  addRoadH(84, 10.0, b.minX + 10, b.maxX - 10);  // South town ring street
  addRoadV(3855, 10.0, -89, 89);         // West town avenue
  addRoadV(3938, 10.5, -162, 162);       // Central Clock Tower avenue
  addRoadV(4025, 10.0, -162, 162);       // East Commercial street
  addRoadV(4128, 9.5, -162, 162);        // Kampung Baru connector avenue

  // --- 1. Iconic Raub Town Roundabout & Heritage Clock Tower (3938, 0) ---
  const rX = RAUB_ROUNDABOUT_POS.x;
  const rZ = RAUB_ROUNDABOUT_POS.z;
  const ringAsphalt = new THREE.Mesh(new THREE.RingGeometry(9.6, 17.6, 28), roadMatH);
  ringAsphalt.rotation.x = -Math.PI / 2;
  ringAsphalt.position.set(rX, 0.048, rZ);
  staticGroup.add(ringAsphalt);
  const islandBase = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 9.8, 0.45, 24), townGrassMat);
  islandBase.position.set(rX, 0.22, rZ);
  staticGroup.add(islandBase);
  const islandKerb = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.3, 6, 28), trimWhiteMat);
  islandKerb.rotation.x = Math.PI / 2;
  islandKerb.position.set(rX, 0.35, rZ);
  staticGroup.add(islandKerb);

  // Heritage Clock Tower (16.5m tall!)
  const ctGrp = new THREE.Group();
  ctGrp.position.set(rX, 0.42, rZ);
  staticGroup.add(ctGrp);
  const ctPlinth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.4, 5.8), stoneTerraceMat);
  ctPlinth.position.y = 0.7;
  ctGrp.add(ctPlinth);
  const ctBody = new THREE.Mesh(new THREE.BoxGeometry(4.0, 10.2, 4.0), trimWhiteMat);
  ctBody.position.y = 6.5;
  ctGrp.add(ctBody);
  const ctBand = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.6, 4.4), awningRedMat);
  ctBand.position.y = 10.2;
  ctGrp.add(ctBand);
  const ctHead = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.0, 4.4), trimWhiteMat);
  ctHead.position.y = 12.1;
  ctGrp.add(ctHead);
  for (const [fx, fz, ry] of [[0, 2.24, 0], [0, -2.24, Math.PI], [2.24, 0, Math.PI / 2], [-2.24, 0, -Math.PI / 2]] as Array<[number, number, number]>) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.12, 18), clockGlowMat);
    face.position.set(fx, 12.15, fz);
    face.rotation.y = ry;
    ctGrp.add(face);
  }
  const ctRoof = new THREE.Mesh(new THREE.ConeGeometry(3.5, 3.6, 4), roofTerraMat);
  ctRoof.position.y = 15.4;
  ctRoof.rotation.y = Math.PI / 4;
  ctGrp.add(ctRoof);
  solidBoxes.push({ minX: rX - 4.2, maxX: rX + 4.2, minZ: rZ - 4.2, maxZ: rZ + 4.2, maxY: 18 });

  // Welcome Town Banner Archway from Federal Route 8 into Bandar Raub (x = 3828)
  const welcomeMat = new THREE.MeshStandardMaterial({
    map: createSignTex('SELAMAT DATANG · BANDAR RAUB', '#991b1b', '#fde047'),
    roughness: 0.4,
    emissive: 0x3f0a0a,
    emissiveIntensity: 0.45,
    side: THREE.DoubleSide,
  });
  for (const sz of [-6.8, 6.8]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 6.8, 8), awningRedMat);
    pil.position.set(3828, 3.4, sz);
    staticGroup.add(pil);
  }
  const archBar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 15.0), welcomeMat);
  archBar.position.set(3828, 6.4, 0);
  staticGroup.add(archBar);

  // --- 2. Classic 2-Story Malaysian Shophouses (Shared Geometries!) ---
  const gShopBody = new THREE.BoxGeometry(11.6, 8.2, 11.4);
  const gShopRoof = new THREE.BoxGeometry(12.2, 0.4, 12.6);
  const gShopAwning = new THREE.BoxGeometry(11.8, 0.22, 2.2);
  const gShopWin = new THREE.BoxGeometry(2.1, 2.2, 0.14);
  const gShopSign = new THREE.PlaneGeometry(9.6, 1.45);
  const gWalk = new THREE.BoxGeometry(12.0, 0.16, 2.4);

  let brandIdx = 0;
  const placeShophouseRow = (xs: number[], zRow: number, faceDirZ: 1 | -1) => {
    for (const sx of xs) {
      const brand = SHOPHOUSE_BRANDS[brandIdx++ % SHOPHOUSE_BRANDS.length];
      const wMat = new THREE.MeshStandardMaterial({ color: brand.wall, roughness: 0.85 });
      const sMat = new THREE.MeshStandardMaterial({
        map: createSignTex(brand.name, brand.bg, brand.fg),
        roughness: 0.4,
        emissive: brand.bg,
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
      });
      const sg = new THREE.Group();
      sg.position.set(sx, 0, zRow);
      sg.rotation.y = faceDirZ === 1 ? 0 : Math.PI;
      staticGroup.add(sg);

      const body = new THREE.Mesh(gShopBody, wMat);
      body.position.y = 4.1;
      sg.add(body);
      const roof = new THREE.Mesh(gShopRoof, roofTerraMat);
      roof.position.set(0, 8.3, 0);
      sg.add(roof);
      const awning = new THREE.Mesh(gShopAwning, awningRedMat);
      awning.position.set(0, 3.65, 6.75);
      awning.rotation.x = 0.22;
      sg.add(awning);
      const walk = new THREE.Mesh(gWalk, sidewalkMat);
      walk.position.set(0, 0.08, 6.85);
      sg.add(walk);
      const sign = new THREE.Mesh(gShopSign, sMat);
      sign.position.set(0, 4.45, 5.82);
      sg.add(sign);
      for (const wx of [-3.4, 0, 3.4]) {
        const win = new THREE.Mesh(gShopWin, shutterMat);
        win.position.set(wx, 6.3, 5.75);
        sg.add(win);
      }
      solidBoxes.push({
        minX: sx - 5.9,
        maxX: sx + 5.9,
        minZ: zRow - 5.9,
        maxZ: zRow + 5.9,
        maxY: 9.0,
      });
    }
  };

  // Main Street rows (flanking Roundabout & leading straight toward CNY Kampung Baru!)
  placeShophouseRow([3874, 3887, 3900], -16, 1);
  placeShophouseRow([3874, 3887, 3900], 16, -1);
  placeShophouseRow([3966, 3979, 3992, 4005], -16, 1);
  placeShophouseRow([3966, 3979, 3992, 4005], 16, -1);
  // North & South town blocks (making Raub feel like a genuine multi-block town!)
  placeShophouseRow([3874, 3887, 3900, 3913], -100, 1);
  placeShophouseRow([3962, 3975, 3988, 4001], -100, 1);
  placeShophouseRow([3874, 3887, 3900, 3913], 100, -1);
  placeShophouseRow([4050, 4063, 4076, 4089, 4102], 100, -1);

  // --- 3. Town Petrol Station (corner plot at x = 3984, z = 48) ---
  {
    const px = 3984;
    const pz = 48;
    const psPad = new THREE.Mesh(new THREE.BoxGeometry(34, 0.14, 24), stoneTerraceMat);
    psPad.position.set(px, 0.07, pz);
    staticGroup.add(psPad);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(19, 0.75, 11), petronasTealMat);
    canopy.position.set(px - 3, 5.4, pz - 1.5);
    staticGroup.add(canopy);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(19.3, 0.3, 11.3), trimWhiteMat);
    fascia.position.set(px - 3, 5.88, pz - 1.5);
    staticGroup.add(fascia);
    for (const dx of [-8.5, -3.0, 2.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5.4, 8), trimWhiteMat);
      col.position.set(px + dx, 2.7, pz - 1.5);
      staticGroup.add(col);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.5, 1.4), petronasTealMat);
      pump.position.set(px + dx, 0.8, pz - 1.5);
      staticGroup.add(pump);
    }
    const mart = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 8.5), trimWhiteMat);
    mart.position.set(px + 10.5, 2.1, pz + 4.5);
    staticGroup.add(mart);
    const psSign = new THREE.Mesh(
      new THREE.PlaneGeometry(11.0, 1.35),
      new THREE.MeshStandardMaterial({
        map: createSignTex('MESRA · PETROL RAUB', '#00857c', '#ffffff'),
        emissive: 0x004d47,
        emissiveIntensity: 0.45,
        side: THREE.DoubleSide,
      }),
    );
    psSign.position.set(px - 3, 5.65, pz - 7.12);
    psSign.rotation.y = Math.PI;
    staticGroup.add(psSign);
    solidBoxes.push({ minX: px + 5.5, maxX: px + 15.5, minZ: pz + 0.2, maxZ: pz + 8.8, maxY: 4.6 });
  }

  // --- 4. Elevated Main Corner Plot Chinese Temple (x = 4088, z = -56, y = +0.9m stone terrace!) ---
  const tX = RAUB_TEMPLE_POS.x;
  const tZ = RAUB_TEMPLE_POS.z;
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(44, 0.9, 36), stoneTerraceMat);
  terrace.position.set(tX, 0.45, tZ);
  staticGroup.add(terrace);
  // Wide ceremonial front granite steps down toward Main Street
  for (let si = 0; si < 3; si++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 1.1), trimWhiteMat);
    step.position.set(tX, 0.15 + si * 0.3, tZ + 20.0 - si * 1.0);
    staticGroup.add(step);
  }
  const temple = buildKampungTemple(tX, tZ);
  temple.group.position.y = 0.9;
  staticGroup.add(temple.group);
  temple.solidBoxes.forEach((tb) => {
    solidBoxes.push({ minX: tb.minX, maxX: tb.maxX, minZ: tb.minZ, maxZ: tb.maxZ, maxY: tb.maxY + 0.9 });
  });
  emissiveMaterials.push(...temple.emissiveMaterials);

  // --- 5. Main Street Lamps & CNY Lantern Garlands (InstancedMesh) ---
  const lampPts: Array<{ x: number; z: number }> = [];
  for (let lx = 3846; lx <= 4116; lx += 30) {
    if (Math.abs(lx - rX) < 16) continue;
    lampPts.push({ x: lx, z: -7.5 }, { x: lx, z: 7.5 });
  }
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 6), steelMat, lampPts.length);
  const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 6, 6), lampBulbMat, lampPts.length);
  lampPts.forEach((lp, i) => {
    tmpObj.position.set(lp.x, 3.1, lp.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    poleInst.setMatrixAt(i, tmpObj.matrix);
    tmpObj.position.set(lp.x, 6.25, lp.z);
    tmpObj.updateMatrix();
    bulbInst.setMatrixAt(i, tmpObj.matrix);
  });
  staticGroup.add(poleInst, bulbInst);

  const lanternPts: Array<{ x: number; y: number; z: number }> = [];
  for (let lx = 3868; lx <= 4108; lx += 24) {
    if (Math.abs(lx - rX) < 16) continue;
    for (let li = 0; li < 5; li++) {
      const f = (li + 0.5) / 5;
      lanternPts.push({ x: lx, y: 6.4 - Math.sin(f * Math.PI) * 0.7, z: -6 + f * 12 });
    }
  }
  const lanternInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 7, 7), lanternMat, lanternPts.length);
  lanternPts.forEach((lp, i) => {
    tmpObj.position.set(lp.x, lp.y, lp.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 0.88, 1);
    tmpObj.updateMatrix();
    lanternInst.setMatrixAt(i, tmpObj.matrix);
  });
  dynamicGroup.add(lanternInst);

  // --- 6. Active Town AI Traffic cruising Bandar Raub loop & Roundabout! ---
  const townLoop = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(3855, 0, -84),
      new THREE.Vector3(4128, 0, -84),
      new THREE.Vector3(4128, 0, 84),
      new THREE.Vector3(3855, 0, 84),
    ],
    true,
    'catmullrom',
    0.22,
  );
  const loopLen = townLoop.getLength();
  const carTypes: VehicleType[] = ['myvi', 'saga', 'axia', 'vios', 'city', 'sedan'];
  const carColors = [0xf8fafc, 0x1d4ed8, 0xdc2626, 0x94a3b8, 0x0f766e, 0xd97706];
  const townCars: Array<{ group: THREE.Group; u: number; speed: number; x: number; z: number; yaw: number; halfW: number; halfL: number }> = [];
  for (let i = 0; i < 6; i++) {
    const rig = buildVehicleModel(carTypes[i % carTypes.length], carColors[i % carColors.length]);
    optimizeVehicleMeshCount(rig.group, undefined, true);
    dynamicGroup.add(rig.group);
    townCars.push({
      group: rig.group,
      u: i / 6,
      speed: 7.2 + (i % 2) * 1.4 + rng() * 0.5,
      x: cx,
      z: cz,
      yaw: 0,
      halfW: Math.max(0.95, rig.width * 0.5),
      halfL: Math.max(2.05, rig.length * 0.5),
    });
  }

  const loopSamples: Array<{ x: number; z: number; yaw: number }> = [];
  const _pt = new THREE.Vector3();
  const _tan = new THREE.Vector3();
  for (let i = 0; i <= 80; i++) {
    const u = i / 80;
    townLoop.getPointAt(u, _pt);
    townLoop.getTangentAt(u, _tan).normalize();
    loopSamples.push({ x: _pt.x, z: _pt.z, yaw: Math.atan2(_tan.x, _tan.z) });
  }
  const update = (time: number, dt: number, nightFactor: number, camX: number, camZ: number, cullMinX = 3350) => {
    const active = camX > cullMinX;
    staticGroup.visible = active;
    dynamicGroup.visible = active;
    if (!active) return;

    temple.update(time, nightFactor);
    lanternMat.emissiveIntensity = 0.95 + nightFactor * 1.1;

    for (let i = 0; i < townCars.length; i++) {
      const tc = townCars[i];
      tc.u = (tc.u + (tc.speed * dt) / loopLen) % 1;
      const idx = Math.floor(tc.u * (loopSamples.length - 1));
      const next = Math.min(loopSamples.length - 1, idx + 1);
      const frac = tc.u * (loopSamples.length - 1) - idx;
      const a = loopSamples[idx];
      const b = loopSamples[next];
      tc.x = a.x + (b.x - a.x) * frac;
      tc.z = a.z + (b.z - a.z) * frac;
      tc.yaw = a.yaw;
      tc.group.visible = (tc.x - camX) ** 2 + (tc.z - camZ) ** 2 < 210 * 210;
      if (tc.group.visible) {
        tc.group.position.set(tc.x, 0.08, tc.z);
        tc.group.rotation.set(0, tc.yaw, 0);
      }
    }
  };

  const isBlocked = (wx: number, wz: number, pad: number, y = 0): boolean => {
    if (wx < b.minX - pad - 2 || wx > b.maxX + pad + 2 || wz < b.minZ - pad - 2 || wz > b.maxZ + pad + 2) return false;
    for (let i = 0; i < solidBoxes.length; i++) {
      const sb = solidBoxes[i];
      if (y > sb.maxY) continue;
      if (wx > sb.minX - pad && wx < sb.maxX + pad && wz > sb.minZ - pad && wz < sb.maxZ + pad) return true;
    }
    if (y <= 3.0) {
      for (let i = 0; i < townCars.length; i++) {
        const c = townCars[i];
        if (!c.group.visible) continue;
        const dx = wx - c.x;
        const dz = wz - c.z;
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

  update(0, 0.016, 0.45, 3938, 0);

  return {
    staticGroup,
    dynamicGroup,
    solidBoxes,
    emissiveMaterials,
    isBlocked,
    update,
  };
}
