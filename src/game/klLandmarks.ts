import * as THREE from 'three';
import {
  KL_RIVER_GOMBAK_HALF_W,
  KL_RIVER_GOMBAK_Z,
  KL_RIVER_KLANG_HALF_W,
  KL_RIVER_KLANG_X,
  KL_RIVER_SOUTH_HALF_W,
  KL_RIVER_SOUTH_Z,
  MASJID_JAMEK_POS,
  RING_ROAD_COORD,
  ROAD_COORDS_X,
  ROAD_COORDS_Z,
  ROAD_WIDTH,
  WORLD_HALF_SIZE,
} from './cityLayout';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mergeStaticCitySubtree } from './cityOptimizer';

export interface KlLandmarksHandle {
  group: THREE.Group;
  update(t: number, nightFactor: number): void;
  dispose(): void;
}

function makeRiverWaterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#0c4a6e');
  g.addColorStop(0.5, '#0369a1');
  g.addColorStop(1, '#075985');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle flowing shimmer ripples
  for (let i = 0; i < 60; i++) {
    const x = (i * 47) % 256;
    const y = (i * 83) % 256;
    const len = 18 + (i % 5) * 10;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(125,211,252,0.28)' : 'rgba(56,189,248,0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + 6);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 24);
  return tex;
}

function makeMoorishBrickTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const stripeH = 16;
  for (let y = 0; y < 128; y += stripeH) {
    const red = (y / stripeH) % 2 === 0;
    ctx.fillStyle = red ? '#9b3a2b' : '#f0e5d2';
    ctx.fillRect(0, y, 128, stripeH);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y + stripeH - 1, 128, 1);
    if (red) {
      for (let x = 0; x < 128; x += 24) {
        ctx.fillRect(x + ((y / stripeH) % 4 === 0 ? 0 : 12), y, 1, stripeH);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function makeSignTex(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 104);
  ctx.fillStyle = fg;
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addBridge(
  group: THREE.Group,
  cx: number,
  cz: number,
  spanLen: number,
  deckW: number,
  alongX: boolean,
  bridgeMat: THREE.Material,
  parapetMat: THREE.Material,
  lampGlowMat: THREE.MeshBasicMaterial,
  accentMat: THREE.Material,
): void {
  const bg = new THREE.Group();
  bg.position.set(cx, 0, cz);
  if (!alongX) bg.rotation.y = Math.PI / 2;

  // Raised road deck matching road surface height (avoids Z-fighting)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.42, deckW), bridgeMat);
  deck.position.y = 0.02;
  bg.add(deck);

  // Twin heritage concrete parapets & River of Life cobalt accent strip
  const railGeo = new THREE.BoxGeometry(spanLen, 1.05, 0.48);
  const stripGeo = new THREE.BoxGeometry(spanLen - 0.6, 0.16, 0.56);
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, parapetMat);
    rail.position.set(0, 0.62, s * (deckW * 0.5 + 0.14));
    bg.add(rail);
    const strip = new THREE.Mesh(stripGeo, accentMat);
    strip.position.set(0, 0.85, s * (deckW * 0.5 + 0.16));
    bg.add(strip);
    // Decorative bridge lamp posts at ends
    for (const ex of [-spanLen * 0.36, spanLen * 0.36]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.6, 8), parapetMat);
      post.position.set(ex, 2.2, s * (deckW * 0.5 + 0.16));
      bg.add(post);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), lampGlowMat);
      globe.position.set(ex, 4.15, s * (deckW * 0.5 + 0.16));
      bg.add(globe);
    }
  }
  group.add(bg);
}

function addPalmTree(group: THREE.Group, x: number, y: number, z: number, scale = 1): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f5138, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.78 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 5.4 * scale, 7), trunkMat);
  trunk.position.y = 2.7 * scale;
  g.add(trunk);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.55 * scale, 0.1 * scale, 2.7 * scale), leafMat);
    frond.position.set(Math.sin(ang) * 1.15 * scale, 5.4 * scale, Math.cos(ang) * 1.15 * scale);
    frond.rotation.y = ang;
    frond.rotation.x = 0.35;
    g.add(frond);
  }
  group.add(g);
}

/**
 * Builds Kuala Lumpur's River of Life confluence (Sungai Klang + Sungai Gombak + South Riverwalk Canal),
 * road bridges, and the iconic Moorish-style Masjid Jamek sitting on the confluence peninsula.
 */
export function buildKlRiverAndMasjidJamek(): KlLandmarksHandle {
  const group = new THREE.Group();
  group.name = 'kl_river_and_masjid_jamek';

  const waterTex = makeRiverWaterTexture();
  const waterTexCross = waterTex.clone();
  waterTexCross.needsUpdate = true;
  waterTexCross.repeat.set(22, 3);

  const brickTex = makeMoorishBrickTexture();

  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.15,
    roughness: 0.14,
    metalness: 0.35,
  });

  const waterMatCross = waterMat.clone();
  waterMatCross.map = waterTexCross;

  const bankWallMat = new THREE.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.85, metalness: 0.05 });
  const promenadeMat = new THREE.MeshStandardMaterial({ color: 0xd8d1c5, roughness: 0.78 });
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.88 });
  const parapetMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.65 });
  const riverGlowStripMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

  const riverLenNS = WORLD_HALF_SIZE * 2;
  // 1. Sungai Klang (North-South channel at x = -390)
  const klangWater = new THREE.Mesh(
    new THREE.PlaneGeometry(KL_RIVER_KLANG_HALF_W * 2, riverLenNS),
    waterMat,
  );
  klangWater.rotation.x = -Math.PI / 2;
  klangWater.position.set(KL_RIVER_KLANG_X, 0.09, 0);
  group.add(klangWater);

  // Raised embankments & blue River-of-Life night edge strips along Sungai Klang
  const bankNSGeo = new THREE.BoxGeometry(1.1, 0.34, riverLenNS);
  const promNSGeo = new THREE.BoxGeometry(3.2, 0.14, riverLenNS);
  for (const s of [-1, 1]) {
    const bx = KL_RIVER_KLANG_X + s * (KL_RIVER_KLANG_HALF_W + 0.5);
    const wall = new THREE.Mesh(bankNSGeo, bankWallMat);
    wall.position.set(bx, 0.16, 0);
    group.add(wall);
    const prom = new THREE.Mesh(promNSGeo, promenadeMat);
    prom.position.set(KL_RIVER_KLANG_X + s * (KL_RIVER_KLANG_HALF_W + 2.4), 0.07, 0);
    group.add(prom);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, riverLenNS), riverGlowStripMat);
    led.position.set(KL_RIVER_KLANG_X + s * (KL_RIVER_KLANG_HALF_W + 0.05), 0.34, 0);
    group.add(led);
  }

  // 2. Sungai Gombak (West tributary feeding into Masjid Jamek confluence)
  const gombakLen = Math.abs(-WORLD_HALF_SIZE - KL_RIVER_KLANG_X);
  const gombakCenterX = (-WORLD_HALF_SIZE + KL_RIVER_KLANG_X) * 0.5;
  const gombakWater = new THREE.Mesh(
    new THREE.PlaneGeometry(gombakLen, KL_RIVER_GOMBAK_HALF_W * 2),
    waterMatCross,
  );
  gombakWater.rotation.x = -Math.PI / 2;
  gombakWater.position.set(gombakCenterX, 0.095, KL_RIVER_GOMBAK_Z);
  group.add(gombakWater);

  const bankGombakGeo = new THREE.BoxGeometry(gombakLen, 0.34, 1.0);
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(bankGombakGeo, bankWallMat);
    wall.position.set(gombakCenterX, 0.16, KL_RIVER_GOMBAK_Z + s * (KL_RIVER_GOMBAK_HALF_W + 0.4));
    group.add(wall);
    const led = new THREE.Mesh(new THREE.BoxGeometry(gombakLen, 0.1, 0.18), riverGlowStripMat);
    led.position.set(gombakCenterX, 0.34, KL_RIVER_GOMBAK_Z + s * (KL_RIVER_GOMBAK_HALF_W + 0.05));
    group.add(led);
  }

  // 3. South KL Riverwalk Canal (east–west along z = 390 from Sungai Klang to eastern basin edge)
  const southLen = WORLD_HALF_SIZE - KL_RIVER_KLANG_X;
  const southCenterX = (KL_RIVER_KLANG_X + WORLD_HALF_SIZE) * 0.5;
  const southWater = new THREE.Mesh(
    new THREE.PlaneGeometry(southLen, KL_RIVER_SOUTH_HALF_W * 2),
    waterMatCross,
  );
  southWater.rotation.x = -Math.PI / 2;
  southWater.position.set(southCenterX, 0.095, KL_RIVER_SOUTH_Z);
  group.add(southWater);

  const bankSouthGeo = new THREE.BoxGeometry(southLen, 0.34, 1.0);
  const promSouthGeo = new THREE.BoxGeometry(southLen, 0.14, 3.4);
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(bankSouthGeo, bankWallMat);
    wall.position.set(southCenterX, 0.16, KL_RIVER_SOUTH_Z + s * (KL_RIVER_SOUTH_HALF_W + 0.4));
    group.add(wall);
    const prom = new THREE.Mesh(promSouthGeo, promenadeMat);
    prom.position.set(southCenterX, 0.07, KL_RIVER_SOUTH_Z + s * (KL_RIVER_SOUTH_HALF_W + 2.4));
    group.add(prom);
    const led = new THREE.Mesh(new THREE.BoxGeometry(southLen, 0.1, 0.18), riverGlowStripMat);
    led.position.set(southCenterX, 0.34, KL_RIVER_SOUTH_Z + s * (KL_RIVER_SOUTH_HALF_W + 0.05));
    group.add(led);
  }

  // 4. River of Life Confluence Blue Lagoon around Masjid Jamek
  const lagoon = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), waterMat);
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.set(MASJID_JAMEK_POS.x, 0.1, MASJID_JAMEK_POS.z);
  group.add(lagoon);

  // Subtle glowing mist ring framing the confluence at night (River of Life signature!)
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistRing = new THREE.Mesh(new THREE.RingGeometry(17.2, 23.5, 40), mistMat);
  mistRing.rotation.x = -Math.PI / 2;
  mistRing.position.set(MASJID_JAMEK_POS.x, 0.22, MASJID_JAMEK_POS.z);
  group.add(mistRing);

  // 5. Road Bridges at every grid road & outer Ring Road crossing over the rivers
  for (const rz of [...ROAD_COORDS_Z, -RING_ROAD_COORD, RING_ROAD_COORD]) {
    addBridge(
      group,
      KL_RIVER_KLANG_X,
      rz,
      KL_RIVER_KLANG_HALF_W * 2 + 6,
      ROAD_WIDTH + 1.2,
      true,
      bridgeMat,
      parapetMat,
      lampGlowMat,
      riverGlowStripMat,
    );
  }
  for (const rxGombak of [-420, -RING_ROAD_COORD]) {
    addBridge(
      group,
      rxGombak,
      KL_RIVER_GOMBAK_Z,
      KL_RIVER_GOMBAK_HALF_W * 2 + 6,
      ROAD_WIDTH + 1.2,
      false,
      bridgeMat,
      parapetMat,
      lampGlowMat,
      riverGlowStripMat,
    );
  }
  for (const rx of [...ROAD_COORDS_X, RING_ROAD_COORD]) {
    if (rx >= -360) {
      addBridge(
        group,
        rx,
        KL_RIVER_SOUTH_Z,
        KL_RIVER_SOUTH_HALF_W * 2 + 6,
        ROAD_WIDTH + 1.2,
        false,
        bridgeMat,
        parapetMat,
        lampGlowMat,
        riverGlowStripMat,
      );
    }
  }

  // 6. Iconic Moorish Masjid Jamek Sultan Abdul Samad on the Confluence Peninsula
  const mj = new THREE.Group();
  mj.position.set(MASJID_JAMEK_POS.x, 0, MASJID_JAMEK_POS.z);

  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.72, metalness: 0.05 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4ede0, roughness: 0.58 });
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0xfbf8f2,
    roughness: 0.28,
    metalness: 0.08,
    emissive: 0x3b2f1e,
    emissiveIntensity: 0.06,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c542,
    roughness: 0.2,
    metalness: 0.88,
    emissive: 0xd97706,
    emissiveIntensity: 0.22,
  });
  const archVoidMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.92 });
  const tileMat = new THREE.MeshStandardMaterial({ color: 0xe8dfd1, roughness: 0.52 });
  const upliftMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.22 });

  // Raised heritage marble/brick peninsula plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(31, 0.85, 31), bankWallMat);
  plinth.position.y = 0.22;
  mj.add(plinth);
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(29.2, 0.14, 29.2), tileMat);
  courtyard.position.y = 0.68;
  mj.add(courtyard);

  // Decorative perimeter courtyard wall with arched parapet
  const cWallMat = brickMat;
  for (const [wx, wz, ww, wd] of [
    [0, -14.2, 29, 0.6],
    [0, 14.2, 29, 0.6],
    [-14.2, -7.8, 0.6, 12.2],
    [-14.2, 7.8, 0.6, 12.2],
    [14.2, -7.8, 0.6, 12.2],
    [14.2, 7.8, 0.6, 12.2],
  ] as const) {
    const cw = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.8, wd), cWallMat);
    cw.position.set(wx, 1.55, wz);
    mj.add(cw);
  }

  // Main Prayer Hall (striped red-cream Moorish brick, facing east toward KL)
  const hall = new THREE.Mesh(new THREE.BoxGeometry(14.5, 7.6, 17.6), brickMat);
  hall.position.set(-2.5, 4.5, 0);
  mj.add(hall);
  const hallRoof = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.8, 18.4), creamMat);
  hallRoof.position.set(-2.5, 8.6, 0);
  mj.add(hallRoof);

  // Decorative corner chhatri turrets on prayer hall roof
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 2.2, 10), brickMat);
      cap.position.set(-2.5 + sx * 6.9, 9.9, sz * 8.4);
      mj.add(cap);
      const miniDome = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), domeMat);
      miniDome.position.set(-2.5 + sx * 6.9, 11.4, sz * 8.4);
      mj.add(miniDome);
    }
  }

  // Front arched serambi colonnade (facing east courtyard)
  const serambi = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 17.2), creamMat);
  serambi.position.set(6.4, 3.3, 0);
  mj.add(serambi);
  for (const az of [-6.0, -2.0, 2.0, 6.0]) {
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.8, 2.5), archVoidMat);
    arch.position.set(8.4, 2.6, az);
    mj.add(arch);
    const archTop = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.6, 12, 1, false, 0, Math.PI), archVoidMat);
    archTop.rotation.z = Math.PI / 2;
    archTop.rotation.x = Math.PI / 2;
    archTop.position.set(8.4, 4.5, az);
    mj.add(archTop);
  }

  // 3 Iconic White Onion Domes (LatheGeometry silhouette!) with gold crescent finials
  const onionPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.85, 0.05),
    new THREE.Vector2(1.08, 0.45),
    new THREE.Vector2(0.95, 0.92),
    new THREE.Vector2(0.55, 1.38),
    new THREE.Vector2(0.18, 1.72),
    new THREE.Vector2(0.01, 1.92),
  ];
  const onionGeo = new THREE.LatheGeometry(onionPts, 20);
  const addDome = (x: number, y: number, z: number, scale: number) => {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.92 * scale, 0.96 * scale, 1.2 * scale, 16), creamMat);
    drum.position.set(x, y + 0.6 * scale, z);
    mj.add(drum);
    const d = new THREE.Mesh(onionGeo, domeMat);
    d.scale.setScalar(scale);
    d.position.set(x, y + 1.05 * scale, z);
    mj.add(d);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * scale, 0.08 * scale, 0.72 * scale, 8), goldMat);
    spire.position.set(x, y + 3.05 * scale, z);
    mj.add(spire);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.18 * scale, 0.045 * scale, 8, 14, Math.PI * 1.45), goldMat);
    crescent.position.set(x, y + 3.45 * scale, z);
    crescent.rotation.z = Math.PI * 0.25;
    mj.add(crescent);
  };
  addDome(-2.5, 8.95, 0, 3.6);
  addDome(-2.5, 8.95, -5.6, 2.15);
  addDome(-2.5, 8.95, 5.6, 2.15);

  // 2 Soaring Red-and-White Banded Moorish Minarets (26m tall)
  for (const sz of [-1, 1]) {
    const mx = 5.6;
    const mz = sz * 10.6;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 5.2, 8), brickMat);
    base.position.set(mx, 3.3, mz);
    mj.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.62, 14.5, 16), brickMat);
    shaft.position.set(mx, 13.0, mz);
    mj.add(shaft);
    // Twin cream gallery balconies
    for (const gy of [10.4, 19.6]) {
      const gal = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.55, 0.85, 16), creamMat);
      gal.position.set(mx, gy, mz);
      mj.add(gal);
    }
    addDome(mx, 19.9, mz, 1.38);
    // Subtle warm uplight aura halo
    const aura = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.6, 6.5, 12, 1, true), upliftMat);
    aura.position.set(mx, 4.0, mz);
    mj.add(aura);
  }

  // Courtyard ablution fountain pool
  const fRim = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.55, 16), creamMat);
  fRim.position.set(11.1, 0.95, 0);
  mj.add(fRim);
  const fPool = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.4, 16), waterMat);
  fPool.position.set(11.1, 1.08, 0);
  mj.add(fPool);

  // Palm trees flanking the heritage courtyard
  addPalmTree(mj, 11.4, 0.72, -10.5, 1.05);
  addPalmTree(mj, 11.4, 0.72, 10.5, 1.05);
  addPalmTree(mj, -11.4, 0.72, -10.8, 0.95);
  addPalmTree(mj, -11.4, 0.72, 10.8, 0.95);

  // Heritage signage arch facing east footbridge
  const signTex = makeSignTex('MASJID JAMEK · KL', '#064e3b', '#fef3c7');
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.7, 7.6), signMat);
  signBoard.position.set(14.6, 4.9, 0);
  mj.add(signBoard);
  for (const sz of [-3.6, 3.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.2, 0.55), creamMat);
    col.position.set(14.6, 2.6, sz);
    mj.add(col);
  }

  // East & West Pedestrian Footbridges connecting Masjid Jamek peninsula to riverbanks
  for (const side of [-1, 1]) {
    const fb = new THREE.Group();
    fb.position.set(side * 22.8, 0.68, 0);
    const fDeck = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.35, 5.6), promenadeMat);
    fb.add(fDeck);
    for (const rz of [-2.6, 2.6]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.95, 0.25), parapetMat);
      rail.position.set(0, 0.6, rz);
      fb.add(rail);
      const led = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.12, 0.3), riverGlowStripMat);
      led.position.set(0, 0.86, rz);
      fb.add(led);
    }
    mj.add(fb);
  }

  group.add(mj);

  // Add riverwalk palm trees along South canal promenade for lush KL vibe
  for (let px = -330; px <= 330; px += 90) {
    if (Math.abs(px % 60) < 10) continue;
    addPalmTree(group, px, 0.08, KL_RIVER_SOUTH_Z - KL_RIVER_SOUTH_HALF_W - 2.6, 0.92);
    addPalmTree(group, px + 30, 0.08, KL_RIVER_SOUTH_Z + KL_RIVER_SOUTH_HALF_W + 2.6, 0.88);
  }

  // Batch meshes sharing animated materials (1 draw call per animated material)
  const animatedMats = new Set<THREE.Material>([
    waterMat,
    waterMatCross,
    mistMat,
    upliftMat,
    lampGlowMat,
    riverGlowStripMat,
    domeMat,
    goldMat,
  ]);

  group.updateMatrixWorld(true);
  const animBuckets = new Map<THREE.Material, { geoms: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
  const skipSet = new Set<THREE.Object3D>();
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material) || !mesh.geometry) return;
    if (!animatedMats.has(mesh.material)) return;
    skipSet.add(mesh);
    // Skip mistRing (single mesh)
    if (mesh.material === mistMat) return;
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    g.applyMatrix4(mesh.matrixWorld);
    // Normalize attributes so mergeGeometries never fails
    const keep = new Set(['position', 'normal', 'uv']);
    for (const k of Object.keys(g.attributes)) {
      if (!keep.has(k)) g.deleteAttribute(k);
    }
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.getAttribute('uv')) {
      const cnt = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
    }
    let b = animBuckets.get(mesh.material);
    if (!b) {
      b = { geoms: [], meshes: [] };
      animBuckets.set(mesh.material, b);
    }
    b.geoms.push(g);
    b.meshes.push(mesh);
  });

  // Merge static opaque geometry (banks, promenades, bridges, Masjid Jamek walls/arches/palms/footbridges)
  mergeStaticCitySubtree(group, {
    skipObject: (obj) => skipSet.has(obj),
    targetParent: group,
  });

  // Replace each animated material group with 1 merged mesh
  for (const [mat, b] of animBuckets.entries()) {
    if (b.geoms.length > 1) {
      const merged = mergeGeometries(b.geoms, false);
      for (const g of b.geoms) g.dispose();
      if (merged) {
        merged.computeBoundingSphere();
        const m = new THREE.Mesh(merged, mat);
        m.castShadow = false;
        m.receiveShadow = false;
        m.matrixAutoUpdate = false;
        m.updateMatrix();
        group.add(m);
        for (const orig of b.meshes) orig.parent?.remove(orig);
      }
    } else {
      for (const g of b.geoms) g.dispose();
    }
  }

  const update = (t: number, nightFactor: number) => {
    // Gentle river flow UV scroll
    waterTex.offset.y = -(t * 0.055) % 1;
    waterTexCross.offset.x = (t * 0.06) % 1;

    // Iconic River of Life cobalt night glow & Masjid Jamek warm uplighting
    const n = Math.max(0, Math.min(1, nightFactor));
    waterMat.emissiveIntensity = 0.08 + n * 0.62;
    waterMatCross.emissiveIntensity = 0.08 + n * 0.52;
    mistMat.opacity = 0.05 + n * (0.3 + Math.sin(t * 1.4) * 0.06);
    mistMat.color.setHex(n > 0.35 ? 0x38bdf8 : 0xbae6fd);
    domeMat.emissiveIntensity = 0.04 + n * 0.32;
    goldMat.emissiveIntensity = 0.14 + n * 0.62;
    upliftMat.opacity = n * 0.34;
    lampGlowMat.color.setHex(n > 0.3 ? 0xfef08a : 0xfff7ed);
    riverGlowStripMat.color.setHex(n > 0.3 ? 0x38bdf8 : 0x7dd3fc);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material?.dispose();
      }
    });
    waterTex.dispose();
    waterTexCross.dispose();
    brickTex.dispose();
    signTex.dispose();
  };

  return { group, update, dispose };
}
