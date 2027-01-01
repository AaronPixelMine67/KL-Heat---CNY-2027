import * as THREE from 'three';
import type { KampungSolidBox } from './chineseKampung';

export interface KampungTempleResult {
  group: THREE.Group;
  solidBoxes: KampungSolidBox[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  update: (time: number, nightFactor: number) => void;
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

function createStoneCourtyardTex(): THREE.CanvasTexture {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9b968c';
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(7711);
    const sz = 64;
    for (let y = 0; y < h; y += sz) {
      for (let x = 0; x < w; x += sz) {
        const shade = 142 + Math.floor((rng() - 0.5) * 28);
        ctx.fillStyle = `rgb(${shade},${shade - 6},${shade - 14})`;
        ctx.fillRect(x + 2, y + 2, sz - 4, sz - 4);
      }
    }
    ctx.strokeStyle = 'rgba(55, 50, 44, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += sz) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
  }, 6, 5);
}

function createTerracottaTileTex(): THREE.CanvasTexture {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#a0331e';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const g = ctx.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, '#782214');
      g.addColorStop(0.5, '#c84b2c');
      g.addColorStop(1, '#6e1e12');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 16, h);
    }
    ctx.fillStyle = 'rgba(40, 12, 8, 0.32)';
    for (let y = 0; y < h; y += 22) {
      ctx.fillRect(0, y, w, 3);
    }
  }, 4, 2);
}

function createTemplePlaqueTex(text: string, sub: string): THREE.CanvasTexture {
  return makeCanvasTex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#7f1111';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px "Noto Serif SC", "Microsoft YaHei", serif';
    ctx.fillText(text, w / 2, 52);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(sub, w / 2, 98);
  });
}

function createStallBannerTex(title: string, sub: string, bg: string): THREE.CanvasTexture {
  return makeCanvasTex(384, 80, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 28px "Noto Serif SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(title, w / 2, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(sub, w / 2, 58);
  });
}

function createSmokeTex(): THREE.CanvasTexture {
  return makeCanvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(225, 228, 232, 0.72)');
    g.addColorStop(0.5, 'rgba(185, 190, 198, 0.36)');
    g.addColorStop(1, 'rgba(170, 175, 182, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function createLanternGlowTex(warmYellow: boolean): THREE.CanvasTexture {
  return makeCanvasTex(96, 96, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 3, w / 2, h / 2, w / 2);
    if (warmYellow) {
      g.addColorStop(0, 'rgba(255, 244, 160, 0.85)');
      g.addColorStop(0.4, 'rgba(250, 204, 21, 0.38)');
      g.addColorStop(1, 'rgba(250, 204, 21, 0)');
    } else {
      g.addColorStop(0, 'rgba(255, 180, 100, 0.82)');
      g.addColorStop(0.38, 'rgba(239, 68, 68, 0.42)');
      g.addColorStop(1, 'rgba(220, 38, 38, 0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

interface CrowdActor {
  role: 'pray' | 'walk' | 'chat' | 'wish';
  baseX: number;
  baseZ: number;
  yaw: number;
  phase: number;
  walkSpeed: number;
  shirtHex: number;
  pantsHex: number;
  hasJoss: boolean;
  scale: number;
}

/**
 * Builds a vibrant, crowded Malaysian Chinese Temple inside the Chinese Kampung (CNY Edition).
 * Local space spans ~[-18.5..+18.5] in X and [-17..+17] in Z, facing +Z south toward the village lane.
 */
export function buildKampungTemple(offsetX: number, offsetZ: number): KampungTempleResult {
  const group = new THREE.Group();
  group.name = 'KampungChineseTemple';
  group.position.set(offsetX, 0, offsetZ);

  const solidBoxes: KampungSolidBox[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const rng = mulberry32(20278888);

  const pushSolid = (lx0: number, lx1: number, lz0: number, lz1: number, maxY: number) => {
    solidBoxes.push({
      minX: offsetX + Math.min(lx0, lx1),
      maxX: offsetX + Math.max(lx0, lx1),
      minZ: offsetZ + Math.min(lz0, lz1),
      maxZ: offsetZ + Math.max(lz0, lz1),
      maxY,
    });
  };

  // --- Shared PBR Materials ---
  const courtMat = new THREE.MeshStandardMaterial({
    map: createStoneCourtyardTex(),
    roughness: 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0xb7b2a6, roughness: 0.82, metalness: 0.05 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x6f6a61, roughness: 0.86, metalness: 0.05 });
  const redPillarMat = new THREE.MeshStandardMaterial({ color: 0xc21818, roughness: 0.42, metalness: 0.1 });
  const redWallMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.72, metalness: 0.04 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.25, metalness: 0.86 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x8b6936, roughness: 0.36, metalness: 0.82 });
  const terraRoofMat = new THREE.MeshStandardMaterial({
    map: createTerracottaTileTex(),
    roughness: 0.78,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const eaveJadeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.45, metalness: 0.22 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x452013, roughness: 0.76, metalness: 0.06 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xefe5d0, roughness: 0.85, metalness: 0.02 });
  const altarClothMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.75 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.55 });
  const leafGreenMat = new THREE.MeshStandardMaterial({ color: 0x25682a, roughness: 0.72 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7, side: THREE.DoubleSide });
  const jossBodyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4030, roughness: 0.92 });
  const tentRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65, side: THREE.DoubleSide });
  const tentBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65, side: THREE.DoubleSide });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.35, metalness: 0.8 });

  // Emissive festive yellow & red lanterns + shrine glow + glowing ember tips
  const redLanternMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xff3b18,
    emissiveIntensity: 1.5,
    roughness: 0.5,
  });
  const yellowLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xffb703,
    emissiveIntensity: 1.45,
    roughness: 0.48,
  });
  const shrineGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a1,
    emissive: 0xffa726,
    emissiveIntensity: 1.65,
    roughness: 0.3,
  });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff6b21 });
  emissiveMaterials.push(redLanternMat, yellowLanternMat, shrineGlowMat);

  // --- Stone Courtyard & Low Perimeter Temple Wall ---
  const courtW = 36;
  const courtD = 30;
  const courtSlab = new THREE.Mesh(new THREE.PlaneGeometry(courtW, courtD), courtMat);
  courtSlab.rotation.x = -Math.PI / 2;
  courtSlab.position.set(0, 0.08, 0);
  group.add(courtSlab);

  // Side & back walls with terracotta cap tiles
  addBox(group, courtW, 1.5, 0.45, creamWallMat, 0, 0.75, -courtD * 0.5);
  addBox(group, courtW + 0.4, 0.28, 0.78, terraRoofMat, 0, 1.62, -courtD * 0.5);
  for (const sx of [-1, 1]) {
    addBox(group, 0.45, 1.5, courtD, creamWallMat, sx * courtW * 0.5, 0.75, 0);
    addBox(group, 0.78, 0.28, courtD + 0.4, terraRoofMat, sx * courtW * 0.5, 1.62, 0);
    pushSolid(sx * (courtW * 0.5 - 0.3), sx * (courtW * 0.5 + 0.3), -courtD * 0.5, courtD * 0.5, 2.0);
  }
  pushSolid(-courtW * 0.5, courtW * 0.5, -courtD * 0.5 - 0.3, -courtD * 0.5 + 0.3, 2.0);

  // Front low wall leaving wide 9m ceremonial gateway straight onto village road
  for (const sx of [-1, 1]) {
    const segW = 13.5;
    const cx = sx * (4.5 + segW * 0.5);
    addBox(group, segW, 1.25, 0.45, creamWallMat, cx, 0.625, courtD * 0.5);
    addBox(group, segW + 0.2, 0.26, 0.76, terraRoofMat, cx, 1.36, courtD * 0.5);
    pushSolid(cx - segW * 0.5, cx + segW * 0.5, courtD * 0.5 - 0.35, courtD * 0.5 + 0.35, 1.8);

    // Ornate gateway pillars & carved stone guardian lion pedestals
    const gx = sx * 4.55;
    addBox(group, 0.9, 3.6, 0.9, redPillarMat, gx, 1.8, courtD * 0.5);
    addBox(group, 1.15, 0.25, 1.15, goldMat, gx, 3.65, courtD * 0.5);
    // Lion statue silhouette on granite plinth
    addBox(group, 1.05, 0.85, 1.05, graniteMat, gx + sx * 1.4, 0.425, courtD * 0.5 + 0.75);
    const lionBody = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), darkStoneMat);
    lionBody.position.set(gx + sx * 1.4, 1.2, courtD * 0.5 + 0.75);
    lionBody.scale.set(0.85, 1.05, 1.1);
    group.add(lionBody);
  }
  // Temple entrance crossbeam signboard
  addBox(group, 10.6, 0.52, 0.52, redPillarMat, 0, 3.85, courtD * 0.5);
  addBox(group, 11.2, 0.28, 1.45, terraRoofMat, 0, 4.35, courtD * 0.5);
  const gatePlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.35),
    new THREE.MeshStandardMaterial({
      map: createTemplePlaqueTex('新村天宫 · 迎春祈福', 'KAMPUNG CHINESE TEMPLE'),
      roughness: 0.42,
      side: THREE.DoubleSide,
    }),
  );
  gatePlaque.position.set(0, 3.25, courtD * 0.5 + 0.34);
  group.add(gatePlaque);

  // --- Main Temple Hall (Tiered Terracotta Roof, Dragon Ridges & Red Pillars!) ---
  const hallZ = -9.6;
  const hallW = 19.6;
  const hallD = 9.4;
  const podiumH = 0.78;

  addBox(group, hallW + 2.2, podiumH, hallD + 2.6, graniteMat, 0, podiumH * 0.5, hallZ + 0.5);
  // Central stone entrance steps
  for (let si = 0; si < 4; si++) {
    addBox(group, 6.2, 0.19, 0.46, graniteMat, 0, 0.1 + si * 0.18, hallZ + hallD * 0.5 + 2.45 - si * 0.42);
  }

  // Main shrine interior recessed crimson walls & glowing altar backdrop
  addBox(group, hallW - 1.2, 4.5, hallD - 2.6, redWallMat, 0, podiumH + 2.25, hallZ - 1.1);
  pushSolid(-(hallW - 1.0) * 0.5, (hallW - 1.0) * 0.5, hallZ - hallD * 0.5, hallZ + hallD * 0.5 - 2.0, 6.5);

  const shrineBack = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 3.1), shrineGlowMat);
  shrineBack.position.set(0, podiumH + 2.0, hallZ + hallD * 0.5 - 2.32);
  group.add(shrineBack);

  // Ornate hall header plaque
  const hallSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 1.3),
    new THREE.MeshStandardMaterial({
      map: createTemplePlaqueTex('广福古庙 · 风调雨顺', 'PEACE & PROSPERITY 2027'),
      roughness: 0.4,
      emissive: 0x3b0909,
      emissiveIntensity: 0.45,
    }),
  );
  hallSign.position.set(0, podiumH + 3.85, hallZ + hallD * 0.5 + 0.48);
  group.add(hallSign);

  // 6 Bright Vermilion-Red Front Colonnade Pillars on carved granite lotus bases
  for (const px of [-8.2, -5.0, -2.0, 2.0, 5.0, 8.2]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.38, 10), graniteMat);
    base.position.set(px, podiumH + 0.19, hallZ + hallD * 0.5 - 0.1);
    group.add(base);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 4.4, 10), redPillarMat);
    pillar.position.set(px, podiumH + 2.55, hallZ + hallD * 0.5 - 0.1);
    group.add(pillar);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.18, 10), goldMat);
    collar.position.set(px, podiumH + 4.35, hallZ + hallD * 0.5 - 0.1);
    group.add(collar);
  }

  // Tier 1 Sweeping Terracotta Roof + upturned jade-green eaves
  const r1Y = podiumH + 4.75;
  addBox(group, hallW + 4.2, 0.28, 7.2, terraRoofMat, 0, r1Y + 0.85, hallZ + 2.6, 0.34, 0, 0);
  addBox(group, hallW + 4.2, 0.28, 7.2, terraRoofMat, 0, r1Y + 0.85, hallZ - 2.6, -0.34, 0, 0);
  addBox(group, hallW + 4.5, 0.26, 0.32, eaveJadeMat, 0, r1Y - 0.22, hallZ + 5.9);
  addBox(group, hallW + 4.5, 0.26, 0.32, eaveJadeMat, 0, r1Y - 0.22, hallZ - 5.9);
  // Upturned curved corner finials on lower tier
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(group, 1.4, 0.26, 0.9, goldMat, sx * (hallW * 0.5 + 2.2), r1Y + 0.22, hallZ + sz * 5.7, sz * -0.25, 0, sx * 0.42);
    }
  }

  // Clerestory crimson band between Tier 1 & Tier 2
  addBox(group, 13.6, 1.45, 5.8, redWallMat, 0, r1Y + 2.15, hallZ);

  // Tier 2 Elevated Terracotta Roof + Upturned Dragon-Tail Corners!
  const r2Y = r1Y + 3.0;
  addBox(group, 15.8, 0.26, 5.0, terraRoofMat, 0, r2Y + 0.85, hallZ + 1.8, 0.42, 0, 0);
  addBox(group, 15.8, 0.26, 5.0, terraRoofMat, 0, r2Y + 0.85, hallZ - 1.8, -0.42, 0, 0);
  addBox(group, 16.0, 0.34, 0.46, goldMat, 0, r2Y + 1.9, hallZ);
  for (const sx of [-1, 1]) {
    addBox(group, 1.6, 0.28, 0.46, goldMat, sx * 8.4, r2Y + 2.25, hallZ, 0, 0, sx * 0.45);
  }

  // Twin Carved Dragon Ridges facing the Flaming Golden Pearl (双龙抢珠)!
  for (const side of [-1, 1]) {
    const dragonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 6.8, r2Y + 2.35, hallZ),
      new THREE.Vector3(side * 5.0, r2Y + 2.95, hallZ + side * 0.22),
      new THREE.Vector3(side * 3.1, r2Y + 2.35, hallZ - side * 0.16),
      new THREE.Vector3(side * 1.45, r2Y + 2.98, hallZ),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(dragonCurve, 14, 0.22, 6, false), goldMat));
    // Dragon head
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), redPillarMat);
    head.position.set(side * 1.25, r2Y + 3.05, hallZ);
    group.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.28), goldMat);
    snout.position.set(side * 0.92, r2Y + 3.05, hallZ);
    group.add(snout);
  }
  const flamingPearl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), shrineGlowMat);
  flamingPearl.position.set(0, r2Y + 3.15, hallZ);
  group.add(flamingPearl);

  // --- Entrance Altar Table with Oranges, Pineapples & Candlesticks ---
  const altarZ = hallZ + hallD * 0.5 + 3.6;
  addBox(group, 4.4, 0.98, 1.35, darkWoodMat, 0, 0.5, altarZ);
  addBox(group, 4.5, 0.85, 1.42, altarClothMat, 0, 0.56, altarZ);
  addBox(group, 4.56, 0.12, 1.48, goldMat, 0, 0.98, altarZ);
  pushSolid(-2.25, 2.25, altarZ - 0.72, altarZ + 0.72, 1.4);

  // Offering pyramids of Mandarin Oranges & Golden Pineapples (旺来!)
  for (const ox of [-1.25, 1.25]) {
    addBox(group, 0.75, 0.06, 0.65, goldMat, ox, 1.07, altarZ);
    for (let layer = 0; layer < 2; layer++) {
      const span = layer === 0 ? 1 : 0;
      for (let gx = -span; gx <= span; gx++) {
        for (let gz = -span; gz <= span; gz++) {
          const o = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), orangeMat);
          o.position.set(ox + gx * 0.2, 1.18 + layer * 0.16, altarZ + gz * 0.18);
          group.add(o);
        }
      }
    }
  }
  for (const px of [-0.48, 0.48]) {
    const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.34, 8), pineMat);
    pBody.position.set(px, 1.22, altarZ);
    group.add(pBody);
    const pCrown = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 6), leafGreenMat);
    pCrown.position.set(px, 1.5, altarZ);
    group.add(pCrown);
  }
  // Twin brass candlesticks
  for (const cx of [-1.92, 1.92]) {
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.26, 8), goldMat);
    holder.position.set(cx, 1.17, altarZ - 0.25);
    group.add(holder);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 6), redPillarMat);
    candle.position.set(cx, 1.44, altarZ - 0.25);
    group.add(candle);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), emberMat);
    flame.position.set(cx, 1.65, altarZ - 0.25);
    group.add(flame);
  }

  // --- Large Ornate Bronze Incense Burner (Joss Urn / 香炉) in Center of Courtyard ---
  const urnZ = 3.8;
  const urnBase = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 0.35, 12), graniteMat);
  urnBase.position.set(0, 0.18, urnZ);
  group.add(urnBase);
  const urnProfile = [
    new THREE.Vector2(0.0, 0.35),
    new THREE.Vector2(0.75, 0.35),
    new THREE.Vector2(1.18, 0.85),
    new THREE.Vector2(1.26, 1.38),
    new THREE.Vector2(0.95, 1.82),
    new THREE.Vector2(1.12, 2.02),
    new THREE.Vector2(0.88, 2.05),
  ];
  const urnMesh = new THREE.Mesh(new THREE.LatheGeometry(urnProfile, 14), bronzeMat);
  urnMesh.position.set(0, 0, urnZ);
  group.add(urnMesh);
  const urnGoldBand = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.075, 6, 16), goldMat);
  urnGoldBand.rotation.x = Math.PI / 2;
  urnGoldBand.position.set(0, 1.36, urnZ);
  group.add(urnGoldBand);
  // Twin curved bronze dragon ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.075, 6, 10, Math.PI * 1.4), goldMat);
    ear.position.set(sx * 1.24, 1.56, urnZ);
    ear.rotation.z = sx === -1 ? Math.PI * 0.45 : -Math.PI * 0.45;
    group.add(ear);
  }
  // Glowing incense ash bed + bristling cluster of joss sticks inside urn
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 10), emberMat);
  ash.position.set(0, 1.98, urnZ);
  group.add(ash);
  for (let ji = 0; ji < 18; ji++) {
    const ang = rng() * Math.PI * 2;
    const rad = rng() * 0.65;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.7 + rng() * 0.45, 5), jossBodyMat);
    stick.position.set(Math.cos(ang) * rad, 2.32, urnZ + Math.sin(ang) * rad);
    stick.rotation.set((rng() - 0.5) * 0.25, 0, (rng() - 0.5) * 0.25);
    group.add(stick);
  }
  pushSolid(-1.55, 1.55, urnZ - 1.55, urnZ + 1.55, 2.5);

  // --- Tall Dragon Joss Sticks (龙香) Flanking Urn & Steps ---
  const dragonJossCoords: Array<[number, number, number]> = [
    [-3.1, 3.8, 3.2], [3.1, 3.8, 3.2],
    [-3.5, 0.2, 2.75], [3.5, 0.2, 2.75],
    [-4.2, 7.6, 2.9], [4.2, 7.6, 2.9],
  ];
  for (const [jx, jz, jh] of dragonJossCoords) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.42, 8), bronzeMat);
    stand.position.set(jx, 0.21, jz);
    group.add(stand);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, jh, 8), jossBodyMat);
    pole.position.set(jx, 0.42 + jh * 0.5, jz);
    group.add(pole);
    // Gold sculpted dragon spiral band
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 12), goldMat);
    coil.position.set(jx, 0.42 + jh * 0.62, jz);
    coil.rotation.x = Math.PI * 0.42;
    group.add(coil);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), emberMat);
    tip.position.set(jx, 0.44 + jh, jz);
    group.add(tip);
  }

  // --- Gentle Rising Grey Smoke Particles from Bronze Incense Burner ---
  const smokeCount = 26;
  const smokeMat = new THREE.MeshBasicMaterial({
    map: createSmokeTex(),
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const smokeInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.4, 1.4), smokeMat, smokeCount);
  smokeInst.frustumCulled = false;
  const smokeSeeds = Array.from({ length: smokeCount }, () => ({
    offset: rng(),
    driftX: (rng() - 0.5) * 1.4,
    driftZ: (rng() - 0.5) * 1.4,
    speed: 0.16 + rng() * 0.11,
  }));
  group.add(smokeInst);

  // --- Red Wishing Tree (许愿树) with Fluttering Red Ribbons (West Courtyard) ---
  const treeX = -12.4;
  const treeZ = 2.6;
  const treeTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(treeX, 0, treeZ),
    new THREE.Vector3(treeX + 0.4, 2.1, treeZ + 0.2),
    new THREE.Vector3(treeX - 0.2, 4.1, treeZ - 0.1),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(treeTrunkCurve, 8, 0.48, 7, false), trunkMat));
  const branchTips: Array<[number, number, number]> = [
    [treeX - 2.3, 4.8, treeZ - 0.8],
    [treeX + 2.4, 4.9, treeZ - 0.5],
    [treeX + 0.4, 5.5, treeZ + 1.8],
    [treeX - 1.2, 5.3, treeZ + 1.4],
    [treeX + 1.6, 4.4, treeZ + 1.2],
  ];
  for (const [bx, by, bz] of branchTips) {
    const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(1.95, 0), leafGreenMat);
    foliage.position.set(bx, by, bz);
    foliage.scale.set(1.2, 0.72, 1.1);
    group.add(foliage);
  }
  pushSolid(treeX - 0.7, treeX + 0.7, treeZ - 0.7, treeZ + 0.7, 4.0);

  // Hanging red silk wishing ribbons (InstancedMesh!)
  const ribbonCount = 60;
  const ribbonInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.85), ribbonMat, ribbonCount);
  const tmpObj = new THREE.Object3D();
  for (let i = 0; i < ribbonCount; i++) {
    const bt = branchTips[i % branchTips.length];
    tmpObj.position.set(
      bt[0] + (rng() - 0.5) * 2.8,
      bt[1] - 0.85 - rng() * 0.9,
      bt[2] + (rng() - 0.5) * 2.4,
    );
    tmpObj.rotation.set(0, rng() * Math.PI, (rng() - 0.5) * 0.2);
    tmpObj.scale.set(1, 0.7 + rng() * 0.7, 1);
    tmpObj.updateMatrix();
    ribbonInst.setMatrixAt(i, tmpObj.matrix);
  }
  ribbonInst.computeBoundingSphere();
  group.add(ribbonInst);

  // --- Crimson Wishing Plaque Board (East Courtyard) ---
  const boardX = 12.2;
  const boardZ = 2.6;
  addBox(group, 0.22, 3.2, 0.22, redPillarMat, boardX - 2.3, 1.6, boardZ);
  addBox(group, 0.22, 3.2, 0.22, redPillarMat, boardX + 2.3, 1.6, boardZ);
  addBox(group, 5.2, 0.24, 1.1, terraRoofMat, boardX, 3.3, boardZ);
  addBox(group, 4.6, 1.9, 0.14, darkWoodMat, boardX, 2.0, boardZ);
  const plaqueInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.32, 0.05), goldMat, 24);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 8; c++) {
      tmpObj.position.set(boardX - 1.75 + c * 0.5, 1.42 + r * 0.56, boardZ + 0.11);
      tmpObj.rotation.set(0, 0, (rng() - 0.5) * 0.16);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      plaqueInst.setMatrixAt(r * 8 + c, tmpObj.matrix);
    }
  }
  plaqueInst.computeBoundingSphere();
  group.add(plaqueInst);
  pushSolid(boardX - 2.5, boardX + 2.5, boardZ - 0.4, boardZ + 0.4, 3.2);

  // --- Alternating Yellow & Red Hanging Lantern Rows Across Courtyard & Eaves ---
  const redPts: Array<{ x: number; y: number; z: number; s: number }> = [];
  const yellowPts: Array<{ x: number; y: number; z: number; s: number }> = [];
  const pushLantern = (x: number, y: number, z: number, s: number, yellow: boolean) => {
    (yellow ? yellowPts : redPts).push({ x, y, z, s });
  };
  // Eave lanterns under Tier 1 roof
  for (let i = 0; i < 9; i++) {
    pushLantern(-8.8 + i * 2.2, r1Y - 0.65, hallZ + 5.75, 1.12, i % 2 === 1);
  }
  // Overhead courtyard festive rows
  for (const lz of [-0.6, 8.6, 12.6]) {
    for (let i = 0; i < 9; i++) {
      const sag = Math.sin((i / 8) * Math.PI) * 0.35;
      pushLantern(-10.4 + i * 2.6, 5.15 - sag, lz, 1.0, (i + Math.round(lz)) % 2 === 0);
    }
  }
  const lanternGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0, -0.26),
    new THREE.Vector2(0.14, -0.22),
    new THREE.Vector2(0.28, 0),
    new THREE.Vector2(0.14, 0.22),
    new THREE.Vector2(0, 0.26),
  ], 10);
  const redLantInst = new THREE.InstancedMesh(lanternGeo, redLanternMat, redPts.length);
  const yelLantInst = new THREE.InstancedMesh(lanternGeo, yellowLanternMat, yellowPts.length);
  redPts.forEach((p, i) => {
    tmpObj.position.set(p.x, p.y, p.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(p.s, p.s, p.s);
    tmpObj.updateMatrix();
    redLantInst.setMatrixAt(i, tmpObj.matrix);
  });
  yellowPts.forEach((p, i) => {
    tmpObj.position.set(p.x, p.y, p.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(p.s, p.s, p.s);
    tmpObj.updateMatrix();
    yelLantInst.setMatrixAt(i, tmpObj.matrix);
  });
  redLantInst.computeBoundingSphere();
  yelLantInst.computeBoundingSphere();
  group.add(redLantInst, yelLantInst);

  // Crossed warm glow halos around yellow & red lanterns
  const rGlowMat = new THREE.MeshBasicMaterial({ map: createLanternGlowTex(false), transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const yGlowMat = new THREE.MeshBasicMaterial({ map: createLanternGlowTex(true), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const rGlowInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.5), rGlowMat, redPts.length * 2);
  const yGlowInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.5), yGlowMat, yellowPts.length * 2);
  redPts.forEach((p, i) => {
    tmpObj.position.set(p.x, p.y, p.z);
    tmpObj.scale.set(p.s, p.s, p.s);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.updateMatrix();
    rGlowInst.setMatrixAt(i * 2, tmpObj.matrix);
    tmpObj.rotation.set(0, Math.PI / 2, 0);
    tmpObj.updateMatrix();
    rGlowInst.setMatrixAt(i * 2 + 1, tmpObj.matrix);
  });
  yellowPts.forEach((p, i) => {
    tmpObj.position.set(p.x, p.y, p.z);
    tmpObj.scale.set(p.s, p.s, p.s);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.updateMatrix();
    yGlowInst.setMatrixAt(i * 2, tmpObj.matrix);
    tmpObj.rotation.set(0, Math.PI / 2, 0);
    tmpObj.updateMatrix();
    yGlowInst.setMatrixAt(i * 2 + 1, tmpObj.matrix);
  });
  group.add(rGlowInst, yGlowInst);

  // --- 2 Bustling Pop-Up Canopy Stalls Outside Temple Entrance ---
  const stalls: Array<{ x: number; z: number; title: string; sub: string; bg: string; isRed: boolean }> = [
    { x: -9.8, z: 17.6, title: '灯笼春联摊', sub: 'RED LANTERNS & CHARMS', bg: '#b91c1c', isRed: true },
    { x: 9.8, z: 17.6, title: '新春茶饮小吃', sub: 'DRINKS & CNY SNACKS', bg: '#1d4ed8', isRed: false },
  ];
  for (const st of stalls) {
    const tMat = st.isRed ? tentRedMat : tentBlueMat;
    // 4 steel legs
    for (const lx of [-2.2, 2.2]) {
      for (const lz of [-1.4, 1.4]) {
        addBox(group, 0.08, 2.7, 0.08, steelMat, st.x + lx, 1.35, st.z + lz);
      }
    }
    // Pyramid pop-up canopy roof
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.15, 4), tMat);
    canopy.position.set(st.x, 3.22, st.z);
    canopy.rotation.y = Math.PI / 4;
    canopy.scale.set(1.12, 1, 0.85);
    group.add(canopy);
    // Stall banner
    const bMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.86),
      new THREE.MeshStandardMaterial({ map: createStallBannerTex(st.title, st.sub, st.bg), roughness: 0.5, side: THREE.DoubleSide }),
    );
    bMesh.position.set(st.x, 2.48, st.z + 1.45);
    group.add(bMesh);
    // Display table + festive goods
    addBox(group, 4.1, 0.86, 1.15, darkWoodMat, st.x, 0.43, st.z + 0.55);
    addBox(group, 4.18, 0.08, 1.22, st.isRed ? altarClothMat : orangeMat, st.x, 0.88, st.z + 0.55);
    for (let gi = -2; gi <= 2; gi++) {
      if (st.isRed) {
        const mini = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), redLanternMat);
        mini.position.set(st.x + gi * 0.72, 1.12, st.z + 0.55);
        group.add(mini);
      } else {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 8), gi % 2 === 0 ? pineMat : orangeMat);
        jar.position.set(st.x + gi * 0.72, 1.09, st.z + 0.55);
        group.add(jar);
      }
    }
    pushSolid(st.x - 2.3, st.x + 2.3, st.z - 0.1, st.z + 1.25, 1.6);
  }

  // --- 42 Lively Animated Temple NPCs (Festive Red & Gold Outfits + Lit Joss Sticks!) ---
  const actors: CrowdActor[] = [];
  const festiveShirts = [0xdc2626, 0xb91c1c, 0xef4444, 0xf59e0b, 0xfbbf24, 0x991b1b, 0xd97706, 0xf87171];
  const pantsPalette = [0x1e293b, 0x334155, 0x292524, 0x451a03, 0x172554];

  // 16 Praying worshipers facing the bronze urn & main shrine, bowing with lit joss sticks
  for (let i = 0; i < 16; i++) {
    const ring = i < 9 ? 3.2 : 5.4;
    const ang = -Math.PI * 0.42 + ((i % 9) / 8) * Math.PI * 0.84 + (i >= 9 ? 0.18 : 0);
    actors.push({
      role: 'pray',
      baseX: Math.sin(ang) * ring + (rng() - 0.5) * 0.4,
      baseZ: urnZ + Math.cos(ang) * ring + (rng() - 0.5) * 0.4,
      yaw: Math.PI + ang,
      phase: rng() * Math.PI * 2,
      walkSpeed: 0,
      shirtHex: festiveShirts[Math.floor(rng() * festiveShirts.length)],
      pantsHex: pantsPalette[Math.floor(rng() * pantsPalette.length)],
      hasJoss: true,
      scale: 0.92 + rng() * 0.16,
    });
  }
  // 12 Walking visitors strolling in & out through the front gateway
  for (let i = 0; i < 12; i++) {
    actors.push({
      role: 'walk',
      baseX: (rng() - 0.5) * 5.8,
      baseZ: 10.5 + (rng() - 0.5) * 14,
      yaw: i % 2 === 0 ? Math.PI : 0,
      phase: rng() * Math.PI * 2,
      walkSpeed: 0.75 + rng() * 0.55,
      shirtHex: festiveShirts[Math.floor(rng() * festiveShirts.length)],
      pantsHex: pantsPalette[Math.floor(rng() * pantsPalette.length)],
      hasJoss: i % 3 === 0,
      scale: 0.92 + rng() * 0.16,
    });
  }
  // 8 Chatting clusters near entrance & pop-up canopy stalls
  const chatCoords: Array<[number, number]> = [
    [-7.8, 14.5], [-8.8, 15.2], [-7.2, 15.5],
    [7.8, 14.5], [8.8, 15.2], [7.2, 15.5],
    [-3.8, 12.6], [3.8, 12.6],
  ];
  for (const [cx, cz] of chatCoords) {
    actors.push({
      role: 'chat',
      baseX: cx,
      baseZ: cz,
      yaw: rng() * Math.PI * 2,
      phase: rng() * Math.PI * 2,
      walkSpeed: 0,
      shirtHex: festiveShirts[Math.floor(rng() * festiveShirts.length)],
      pantsHex: pantsPalette[Math.floor(rng() * pantsPalette.length)],
      hasJoss: false,
      scale: 0.92 + rng() * 0.14,
    });
  }
  // 6 Wishing-tree visitors tying red silk ribbons
  for (let i = 0; i < 6; i++) {
    const wa = (i / 6) * Math.PI * 1.6 - 0.5;
    actors.push({
      role: 'wish',
      baseX: treeX + Math.cos(wa) * (2.2 + rng() * 0.8),
      baseZ: treeZ + Math.sin(wa) * (2.2 + rng() * 0.8),
      yaw: Math.atan2(treeX - (treeX + Math.cos(wa) * 2), treeZ - (treeZ + Math.sin(wa) * 2)),
      phase: rng() * Math.PI * 2,
      walkSpeed: 0,
      shirtHex: festiveShirts[Math.floor(rng() * festiveShirts.length)],
      pantsHex: pantsPalette[Math.floor(rng() * pantsPalette.length)],
      hasJoss: false,
      scale: 0.92 + rng() * 0.14,
    });
  }

  const nCount = actors.length;
  const torsoInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.62, 0.24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }), nCount);
  const headInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 7, 7), new THREE.MeshStandardMaterial({ color: 0xe6be98, roughness: 0.65 }), nCount);
  const hairInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 7, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 }), nCount);
  const legsInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.72, 0.2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }), nCount);
  const armInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.48, 0.14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), nCount * 2);
  const jossStickCount = actors.filter((a) => a.hasJoss).length;
  const jossWandInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.48, 5), jossBodyMat, jossStickCount);
  const jossTipInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.032, 5, 5), emberMat, jossStickCount);

  torsoInst.frustumCulled = false;
  headInst.frustumCulled = false;
  hairInst.frustumCulled = false;
  legsInst.frustumCulled = false;
  armInst.frustumCulled = false;
  jossWandInst.frustumCulled = false;
  jossTipInst.frustumCulled = false;

  const _c = new THREE.Color();
  actors.forEach((a, i) => {
    _c.setHex(a.shirtHex);
    torsoInst.setColorAt(i, _c);
    armInst.setColorAt(i * 2, _c);
    armInst.setColorAt(i * 2 + 1, _c);
    _c.setHex(a.pantsHex);
    legsInst.setColorAt(i, _c);
  });
  if (torsoInst.instanceColor) torsoInst.instanceColor.needsUpdate = true;
  if (armInst.instanceColor) armInst.instanceColor.needsUpdate = true;
  if (legsInst.instanceColor) legsInst.instanceColor.needsUpdate = true;
  group.add(torsoInst, headInst, hairInst, legsInst, armInst, jossWandInst, jossTipInst);

  // Reusable animation transforms
  const _body = new THREE.Object3D();
  const _part = new THREE.Object3D();
  const _matA = new THREE.Matrix4();
  const _matB = new THREE.Matrix4();

  const update = (time: number, nightFactor: number) => {
    // Update lantern glow strength across sunset/evening
    rGlowMat.opacity = 0.28 + Math.max(0.28, nightFactor) * 0.56;
    yGlowMat.opacity = 0.26 + Math.max(0.28, nightFactor) * 0.54;
    redLanternMat.emissiveIntensity = 0.95 + nightFactor * 1.15;
    yellowLanternMat.emissiveIntensity = 0.92 + nightFactor * 1.1;

    // 1. Animate rising grey incense smoke curls from bronze burner
    for (let i = 0; i < smokeCount; i++) {
      const s = smokeSeeds[i];
      const life = (time * s.speed + s.offset) % 1;
      const sx = Math.sin(time * 0.65 + i * 0.9) * (0.35 + life * 1.45) + s.driftX * life;
      const sz = urnZ + Math.cos(time * 0.55 + i * 1.1) * (0.35 + life * 1.2) + s.driftZ * life;
      const sy = 2.15 + life * 4.8;
      const sc = 0.55 + life * 1.85;
      tmpObj.position.set(sx, sy, sz);
      tmpObj.rotation.set(0, time * 0.25 + i, 0);
      tmpObj.scale.set(sc, sc, sc);
      tmpObj.updateMatrix();
      smokeInst.setMatrixAt(i, tmpObj.matrix);
    }
    smokeInst.instanceMatrix.needsUpdate = true;

    // 2. Animate all 42 festive CNY temple crowd actors
    let jIdx = 0;
    for (let i = 0; i < nCount; i++) {
      const a = actors[i];
      let px = a.baseX;
      let pz = a.baseZ;
      let yaw = a.yaw;
      let bow = 0;
      let armRaise = 0;

      if (a.role === 'pray') {
        bow = Math.max(0, Math.sin(time * 1.55 + a.phase)) * 0.34;
        armRaise = 0.88 + bow * 0.4;
      } else if (a.role === 'walk') {
        const patrol = Math.sin(time * 0.28 * a.walkSpeed + a.phase);
        pz = 11.2 + patrol * 7.2;
        yaw = Math.cos(time * 0.28 * a.walkSpeed + a.phase) >= 0 ? 0 : Math.PI;
        px = a.baseX + Math.sin(time * 0.35 + a.phase) * 0.45;
        armRaise = a.hasJoss ? 0.68 : Math.sin(time * 5.2 + a.phase) * 0.25;
      } else if (a.role === 'wish') {
        armRaise = 1.65 + Math.sin(time * 2.2 + a.phase) * 0.22;
      } else {
        bow = Math.sin(time * 2.1 + a.phase) * 0.06;
        armRaise = 0.22 + Math.sin(time * 2.8 + a.phase) * 0.14;
      }

      _body.position.set(px, 0.08, pz);
      _body.rotation.set(0, yaw, 0);
      _body.scale.set(a.scale, a.scale, a.scale);
      _body.updateMatrix();
      _matA.copy(_body.matrix);

      // Legs
      _part.position.set(0, 0.36, 0);
      _part.rotation.set(0, 0, 0);
      _part.scale.set(1, 1, 1);
      _part.updateMatrix();
      legsInst.setMatrixAt(i, _matB.multiplyMatrices(_matA, _part.matrix));

      // Torso (leans forward smoothly during prayer bows!)
      _part.position.set(0, 1.02, Math.sin(bow) * 0.16);
      _part.rotation.set(bow, 0, 0);
      _part.updateMatrix();
      torsoInst.setMatrixAt(i, _matB.multiplyMatrices(_matA, _part.matrix));

      // Head & Hair
      _part.position.set(0, 1.48 - bow * 0.12, Math.sin(bow) * 0.38);
      _part.rotation.set(bow * 0.8, 0, 0);
      _part.updateMatrix();
      headInst.setMatrixAt(i, _matB.multiplyMatrices(_matA, _part.matrix));
      hairInst.setMatrixAt(i, _matB);

      // Left & Right Arms
      for (let side = 0; side < 2; side++) {
        const sx = side === 0 ? -0.29 : 0.29;
        _part.position.set(sx, 1.15, Math.sin(armRaise) * 0.18 + Math.sin(bow) * 0.15);
        _part.rotation.set(a.role === 'walk' && !a.hasJoss ? (side === 0 ? armRaise : -armRaise) : -armRaise, 0, 0);
        _part.updateMatrix();
        armInst.setMatrixAt(i * 2 + side, _matB.multiplyMatrices(_matA, _part.matrix));
      }

      // Lit joss stick wand + glowing orange ember tip in praying hands
      if (a.hasJoss) {
        _part.position.set(0, 1.42 - bow * 0.08, 0.42 + Math.sin(bow) * 0.22);
        _part.rotation.set(0.32 + bow * 0.65, 0, 0);
        _part.updateMatrix();
        jossWandInst.setMatrixAt(jIdx, _matB.multiplyMatrices(_matA, _part.matrix));

        _part.position.set(0, 1.66 - bow * 0.1, 0.5 + Math.sin(bow) * 0.32);
        _part.rotation.set(0, 0, 0);
        _part.updateMatrix();
        jossTipInst.setMatrixAt(jIdx, _matB.multiplyMatrices(_matA, _part.matrix));
        jIdx++;
      }
    }
    torsoInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
    hairInst.instanceMatrix.needsUpdate = true;
    legsInst.instanceMatrix.needsUpdate = true;
    armInst.instanceMatrix.needsUpdate = true;
    jossWandInst.instanceMatrix.needsUpdate = true;
    jossTipInst.instanceMatrix.needsUpdate = true;
  };

  update(0, 0.45);

  return { group, solidBoxes, emissiveMaterials, update };
}
