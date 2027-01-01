import * as THREE from 'three';
import type { ProceduralTexturePack } from './textures';
import type { PropertyType } from './types';
import type { InteriorRoomRig, MallEscalatorDef, MallLandingDeck } from './models';

/** Crisp procedural CanvasTexture helper for architectural signage & floors */
function makeSignTexture(
  text: string,
  subText: string,
  bg: string,
  fg: string,
  accent: string,
  width = 512,
  height = 160,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, width - 16, height - 16);
  ctx.fillStyle = fg;
  ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, subText ? height * 0.4 : height * 0.5);
  if (subText) {
    ctx.fillStyle = accent;
    ctx.font = '600 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(subText, width / 2, height * 0.72);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMarbleTileTexture(base: string, grout: string, vein: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = vein;
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * 512, 0);
    ctx.bezierCurveTo(
      Math.random() * 512,
      170,
      Math.random() * 512,
      340,
      Math.random() * 512,
      512,
    );
    ctx.stroke();
  }
  ctx.strokeStyle = grout;
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePoolTileTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const shade = 0.85 + Math.random() * 0.25;
      ctx.fillStyle = `rgba(12, 185, 224, ${shade})`;
      ctx.fillRect(x + 1, y + 1, 30, 30);
      ctx.strokeStyle = 'rgba(207, 250, 254, 0.35)';
      ctx.strokeRect(x, y, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeParkingFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#31363f';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const v = 38 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.45)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkylineBackdropTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 360;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 360);
  grad.addColorStop(0, '#091224');
  grad.addColorStop(0.55, '#192a48');
  grad.addColorStop(1, '#313b5a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 360);

  // Subtle stars
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.55})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 150, 2, 2);
  }

  // KL-inspired skyline silhouettes with glowing windows
  let x = 0;
  while (x < 1024) {
    const w = 26 + Math.random() * 44;
    const h = 90 + Math.random() * 190;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, 360 - h, w, h);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
    for (let wy = 360 - h + 10; wy < 350; wy += 12) {
      for (let wx = x + 5; wx < x + w - 6; wx += 9) {
        if (Math.random() > 0.35) ctx.fillRect(wx, wy, 4, 6);
      }
    }
    x += w + 4;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Stylized sculpted palm tree for luxury yards & pool decks */
function makePalm(height = 6.5): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5a3c, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.65, side: THREE.DoubleSide });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, height, 8), trunkMat);
  trunk.position.y = height * 0.5;
  trunk.castShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.position.y = height;
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.3, 4), leafMat);
    frond.scale.set(1, 1, 0.22);
    frond.rotation.z = Math.PI * 0.38;
    frond.rotation.y = ang;
    frond.position.set(Math.cos(ang) * 1.15, 0.15, Math.sin(ang) * 1.15);
    frond.castShadow = true;
    crown.add(frond);
  }
  g.add(crown);
  return g;
}

/** Sleek rounded park car silhouette for multi-storey car park decks */
function makeParkedCarProp(colorHex: number): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.72, roughness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x162230, metalness: 0.85, roughness: 0.12 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.2 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.66, 4.25), bodyMat);
  lower.position.y = 0.58;
  lower.castShadow = true;
  car.add(lower);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.22, 1.35), bodyMat);
  hood.position.set(0, 0.9, 1.2);
  hood.rotation.x = 0.08;
  car.add(hood);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.56, 2.05), glassMat);
  cabin.position.set(0, 1.16, -0.2);
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 1.72), bodyMat);
  roof.position.set(0, 1.46, -0.24);
  car.add(roof);

  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  [-0.64, 0.64].forEach((x) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.06), hlMat);
    hl.position.set(x, 0.68, 2.13);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.06), tlMat);
    tl.position.set(x, 0.72, -2.13);
    car.add(tl);
  });

  const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12);
  [
    [-0.92, 1.32],
    [0.92, 1.32],
    [-0.92, -1.32],
    [0.92, -1.32],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.33, wz);
    car.add(w);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.rotation.z = Math.PI / 2;
    r.position.set(wx, 0.33, wz);
    car.add(r);
  });

  return car;
}

/** Cozy sun lounger for pool decks & balconies */
function makeSunLounger(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x8d6340, roughness: 0.72 });
  const pad = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 2.0), wood);
  frame.position.y = 0.26;
  g.add(frame);
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 1.35), pad);
  cushion.position.set(0, 0.38, 0.28);
  g.add(cushion);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.65), pad);
  back.position.set(0, 0.56, -0.62);
  back.rotation.x = 0.55;
  g.add(back);
  return g;
}

/** Resort pool umbrella */
function makeUmbrella(colorHex = 0xf5f5f4): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 2.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 }),
  );
  pole.position.y = 1.25;
  g.add(pole);
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.75, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 }),
  );
  canopy.position.y = 2.5;
  canopy.castShadow = true;
  g.add(canopy);
  return g;
}

/** Sofa module for furnished home interiors */
function makeSofa(width = 4.2, colorHex = 0xe7dfd3): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x3d2f24, roughness: 0.65 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.24, 1.2), baseMat);
  base.position.y = 0.14;
  g.add(base);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.32, 1.1), mat);
  seat.position.set(0, 0.4, 0.04);
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.62, 0.24), mat);
  back.position.set(0, 0.72, -0.45);
  g.add(back);
  [-width * 0.5 + 0.16, width * 0.5 - 0.16].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 1.14), mat);
    arm.position.set(ax, 0.56, 0);
    g.add(arm);
  });
  return g;
}

/** Gold tiered chandelier for grand foyers and dining rooms */
function makeChandelier(radius = 1.6, glowColor = 0xffe4b5): THREE.Group {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });
  const glow = new THREE.MeshBasicMaterial({ color: glowColor });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), gold);
  rod.position.y = 1.1;
  g.add(rod);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.07, 8, 28), gold);
  ring1.rotation.x = Math.PI / 2;
  g.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.62, 0.055, 8, 24), gold);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = -0.48;
  g.add(ring2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glow);
    bulb.position.set(Math.cos(a) * radius, -0.05, Math.sin(a) * radius);
    g.add(bulb);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), glow);
    bulb.position.set(Math.cos(a) * radius * 0.62, -0.52, Math.sin(a) * radius * 0.62);
    g.add(bulb);
  }
  return g;
}

/** Shared festive CNY red lantern + gold tassel builder for house eaves & interiors */
function makeLanternString(count: number, spanX: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(
    new THREE.BoxGeometry(spanX, 0.04, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x7f1d1d }),
  );
  g.add(cord);
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: new THREE.Color(0xef4444),
    emissiveIntensity: 0.65,
    roughness: 0.45,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.25 });
  for (let i = 0; i < count; i++) {
    const x = count === 1 ? 0 : -spanX * 0.45 + (i / (count - 1)) * spanX * 0.9;
    const lg = new THREE.Group();
    lg.position.set(x, -0.58 * scale, 0);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42 * scale, 10, 8), redMat);
    body.scale.set(1.08, 0.85, 1.08);
    lg.add(body);
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.2 * scale, 0.1 * scale, 8), goldMat);
    topCap.position.y = 0.36 * scale;
    lg.add(topCap);
    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.14 * scale, 0.1 * scale, 8), goldMat);
    botCap.position.y = -0.36 * scale;
    lg.add(botCap);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * scale, 0.05 * scale, 0.45 * scale, 6), goldMat);
    tassel.position.y = -0.64 * scale;
    lg.add(tassel);
    g.add(lg);
  }
  return g;
}

/** Festive Hengfu (横幅) red-gold spring banner texture & panel */
function makeHengfuBanner(text: string, width = 5.4, height = 1.15, vertical = false): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = vertical ? 160 : 512;
  c.height = vertical ? 512 : 140;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (vertical) {
    ctx.font = 'bold 74px serif';
    const chars = Array.from(text);
    const step = (c.height - 80) / Math.max(1, chars.length);
    chars.forEach((ch, idx) => ctx.fillText(ch, c.width / 2, 48 + step * (idx + 0.5)));
  } else {
    ctx.font = 'bold 68px serif';
    ctx.fillText(text, c.width / 2, c.height / 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.08),
    new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.34,
      roughness: 0.5,
    }),
  );
}

/** Potted Cherry Blossom (Mei Hua) CNY festive tree */
function makeBlossomTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: new THREE.Color(0xec4899),
    emissiveIntensity: 0.18,
    roughness: 0.72,
  });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.65, 10), potMat);
  pot.position.y = 0.32;
  g.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 6, 12), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.63;
  g.add(rim);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.9, 6), woodMat);
  trunk.position.y = 1.5;
  g.add(trunk);
  [
    [0, 2.55, 0, 0.85],
    [-0.55, 2.2, 0.3, 0.62],
    [0.55, 2.3, -0.2, 0.6],
    [0.15, 2.95, 0.35, 0.55],
  ].forEach(([bx, by, bz, r]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), pinkMat);
    puff.position.set(bx, by, bz);
    g.add(puff);
  });
  g.scale.setScalar(scale);
  return g;
}

/** Potted Mandarin Orange (Kumquat) CNY prosperity tree */
function makeMandarinTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.3, 0.55, 10),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 }),
  );
  pot.position.y = 0.28;
  g.add(pot);
  const leaf = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.75, 0),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 }),
  );
  leaf.position.y = 1.38;
  g.add(leaf);
  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: new THREE.Color(0xea580c),
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });
  [
    [0.45, 1.45, 0.42],
    [-0.48, 1.3, 0.35],
    [0.1, 1.85, 0.38],
    [-0.35, 1.68, -0.4],
    [0.5, 1.15, -0.25],
    [0, 1.25, 0.62],
  ].forEach(([ox, oy, oz]) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), orangeMat);
    o.position.set(ox, oy, oz);
    g.add(o);
  });
  g.scale.setScalar(scale);
  return g;
}

export interface PropertyExteriorOptions {
  lotLabel?: string;
  forSalePrice?: number;
  gateOpen?: boolean;
}

/** Build the exterior 3D structure placed on any custom property plot */
export function buildPropertyExterior(type: PropertyType, options?: PropertyExteriorOptions): THREE.Group {
  const g = new THREE.Group();
  const lotLabel = options?.lotLabel ?? 'MY PROPERTY PLOT';
  const forSalePrice = options?.forSalePrice ?? 0;
  const gateOpen = options?.gateOpen ?? false;
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x3b7a3d, roughness: 0.92 });
  const paveMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.78 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.68 });
  const wallDarkMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.55 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.62 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2d343e, roughness: 0.58 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.22 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x67a7c9,
    metalness: 0.15,
    roughness: 0.08,
    transmission: 0.35,
    transparent: true,
    opacity: 0.68,
  });
  const warmGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });

  // Base manicured lot slab (48x46m centered at local 0,0)
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(48, 0.22, 46), grassMat);
  lawn.position.y = 0.05;
  lawn.receiveShadow = true;
  g.add(lawn);

  // Subtle paved sidewalk curb apron on south entrance facing road
  const apron = new THREE.Mesh(new THREE.BoxGeometry(48, 0.24, 3.2), paveMat);
  apron.position.set(0, 0.06, 22.0);
  apron.receiveShadow = true;
  g.add(apron);

  if (type === 'empty') {
    // Corner stone plinths with warm amber cap lamps
    const postGeo = new THREE.BoxGeometry(1.1, 1.5, 1.1);
    const capGeo = new THREE.BoxGeometry(0.9, 0.28, 0.9);
    const amber = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    [
      [-22, -21],
      [22, -21],
      [-22, 20],
      [22, 20],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(postGeo, stoneMat);
      p.position.set(px, 0.85, pz);
      p.castShadow = true;
      g.add(p);
      const lamp = new THREE.Mesh(capGeo, amber);
      lamp.position.set(px, 1.72, pz);
      g.add(lamp);
    });

    // Subtle white perimeter plot border strips
    const borderMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.72 });
    const north = new THREE.Mesh(new THREE.BoxGeometry(44, 0.08, 0.35), borderMat);
    north.position.set(0, 0.2, -20.5);
    g.add(north);
    const west = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 41), borderMat);
    west.position.set(-21.8, 0.2, 0);
    g.add(west);
    const east = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 41), borderMat);
    east.position.set(21.8, 0.2, 0);
    g.add(east);

    // Big welcoming "AVAILABLE LOT · BUILD HERE" or "FOR SALE" sign
    const signTitle = forSalePrice > 0 ? `${lotLabel.toUpperCase()} · FOR SALE` : lotLabel.toUpperCase();
    const signSub = forSalePrice > 0
      ? `RM ${forSalePrice.toLocaleString()} · PRESS [F] TO BUY`
      : 'PRESS [F] TO SPAWN A HOUSE';
    const signTex = makeSignTexture(
      signTitle,
      signSub,
      forSalePrice > 0 ? '#1e1b4b' : '#0f172a',
      '#f8fafc',
      forSalePrice > 0 ? '#22c55e' : '#f59e0b',
      640,
      200,
    );
    const signLegMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 });
    [-3.6, 3.6].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.2, 10), signLegMat);
      leg.position.set(lx, 2.6, 12.5);
      leg.castShadow = true;
      g.add(leg);
    });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 3.1, 0.28),
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: signTex,
        emissiveIntensity: 0.42,
        roughness: 0.4,
      }),
    );
    board.position.set(0, 4.4, 12.5);
    g.add(board);

    // Ornamental plot palms
    const p1 = makePalm(5.5);
    p1.position.set(-18, 0.15, -16);
    g.add(p1);
    const p2 = makePalm(6.2);
    p2.position.set(18, 0.15, -16);
    g.add(p2);
    return g;
  }

  if (type === 'double_storey') {
    // 1. Perimeter wall + wide motorized sliding gate (open left leaf for drive-in!)
    const wallH = 2.4;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(40, wallH, 0.65), stoneMat);
    backWall.position.set(0, wallH * 0.5, -18.5);
    backWall.castShadow = true;
    g.add(backWall);

    [-19.7, 19.7].forEach((wx) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.65, wallH, 36.6), stoneMat);
      side.position.set(wx, wallH * 0.5, -0.5);
      side.castShadow = true;
      g.add(side);
    });

    // Front fence walls flanking the wide motorized gate
    const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(11.5, wallH, 0.7), stoneMat);
    frontLeft.position.set(-14.2, wallH * 0.5, 17.6);
    frontLeft.castShadow = true;
    g.add(frontLeft);
    const frontRight = new THREE.Mesh(new THREE.BoxGeometry(11.5, wallH, 0.7), stoneMat);
    frontRight.position.set(14.2, wallH * 0.5, 17.6);
    frontRight.castShadow = true;
    g.add(frontRight);

    // Gate pillars with warm lamps & house number "88"
    [-8.2, 8.2].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.1, 1.4), wallDarkMat);
      pillar.position.set(px, 1.55, 17.6);
      pillar.castShadow = true;
      g.add(pillar);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 1.1), warmGlowMat);
      lamp.position.set(px, 3.24, 17.6);
      g.add(lamp);
    });
    const numTex = makeSignTexture('NO. 88', 'VILLA SENTOSA', '#18181b', '#fbbf24', '#d4af37', 256, 128);
    const numPlate = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.0, 0.12),
      new THREE.MeshStandardMaterial({ map: numTex, emissive: 0xffffff, emissiveMap: numTex, emissiveIntensity: 0.3 }),
    );
    numPlate.position.set(10.6, 1.65, 18.0);
    g.add(numPlate);

    // Motorized black-and-gold slatted sliding gate (solid when closed, slides cleanly open!)
    const gateLeaf = new THREE.Group();
    const closedX = 0;
    const openX = -10.8;
    gateLeaf.position.set(gateOpen ? openX : closedX, 0, 17.55);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.3, 0.18), wallDarkMat);
    frame.position.y = 1.2;
    gateLeaf.add(frame);
    for (let s = -7.0; s <= 7.0; s += 0.65) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 0.22), goldMat);
      slat.position.set(s, 1.2, 0);
      gateLeaf.add(slat);
    }
    g.add(gateLeaf);
    g.userData.gateAnim = { kind: 'slide', node: gateLeaf, closedX, openX };

    // Paved travertine driveway & covered car porch
    const drive = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.18, 26), paveMat);
    drive.position.set(-2.2, 0.16, 7.6);
    drive.receiveShadow = true;
    g.add(drive);

    // Ground floor main modern mass
    const gf = new THREE.Mesh(new THREE.BoxGeometry(24, 4.6, 17), stoneMat);
    gf.position.set(1, 2.45, -5.5);
    gf.castShadow = true;
    gf.receiveShadow = true;
    g.add(gf);

    // Dark accent entrance portal
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.8, 0.9), wallDarkMat);
    doorFrame.position.set(0, 2.05, 3.1);
    g.add(doorFrame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 0.25), timberMat);
    door.position.set(0, 1.8, 3.4);
    g.add(door);

    // Ground-floor wide glass patio sliders
    const gfGlass = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.4, 0.22), glassMat);
    gfGlass.position.set(7.6, 1.95, 3.02);
    g.add(gfGlass);

    // Covered car porch canopy on left
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.55, 11.5), wallDarkMat);
    porchRoof.position.set(-4.8, 4.6, 6.2);
    porchRoof.castShadow = true;
    g.add(porchRoof);
    const porchSoffit = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.12, 10.9), timberMat);
    porchSoffit.position.set(-4.8, 4.28, 6.2);
    g.add(porchSoffit);
    [-10.1, -0.1].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.4, 0.65), wallDarkMat);
      col.position.set(px, 2.3, 11.1);
      col.castShadow = true;
      g.add(col);
    });

    // Upper storey cantilevered volume
    const uf = new THREE.Mesh(new THREE.BoxGeometry(25.5, 4.5, 18.5), stoneMat);
    uf.position.set(1.2, 7.05, -4.8);
    uf.castShadow = true;
    uf.receiveShadow = true;
    g.add(uf);

    // Timber louver feature cladding on upper left facade
    for (let i = 0; i < 8; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.1, 0.45), timberMat);
      slat.position.set(-9.5 + i * 0.68, 7.05, 4.65);
      g.add(slat);
    }

    // Hero 2nd-floor cantilevered BALCONY over the porch & entry!
    const balDeck = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.42, 6.6), wallDarkMat);
    balDeck.position.set(5.2, 4.92, 6.4);
    balDeck.castShadow = true;
    g.add(balDeck);
    const balFloor = new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.08, 6.0), timberMat);
    balFloor.position.set(5.2, 5.18, 6.4);
    g.add(balFloor);
    // Frameless glass balcony balustrades + stainless handrail
    const railFront = new THREE.Mesh(new THREE.BoxGeometry(15.1, 1.15, 0.12), glassMat);
    railFront.position.set(5.2, 5.75, 9.55);
    g.add(railFront);
    const railSide = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 6.2), glassMat);
    railSide.position.set(12.75, 5.75, 6.4);
    g.add(railSide);
    const railSideL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 6.2), glassMat);
    railSideL.position.set(-2.35, 5.75, 6.4);
    g.add(railSideL);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.09, 0.16), goldMat);
    topBar.position.set(5.2, 6.34, 9.55);
    g.add(topBar);
    // Balcony glass sliding doors & outdoor chairs
    const balDoor = new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.6, 0.24), glassMat);
    balDoor.position.set(5.2, 7.0, 4.46);
    g.add(balDoor);
    const ch1 = makeSunLounger();
    ch1.position.set(2.4, 5.2, 7.0);
    ch1.rotation.y = Math.PI;
    g.add(ch1);
    const ch2 = makeSunLounger();
    ch2.position.set(8.2, 5.2, 7.0);
    ch2.rotation.y = Math.PI;
    g.add(ch2);

    // Warm LED eave strip along roof overhang
    const roofBase = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.55, 22.0), wallDarkMat);
    roofBase.position.set(1.2, 9.5, -4.5);
    roofBase.castShadow = true;
    g.add(roofBase);
    const roofLed = new THREE.Mesh(new THREE.BoxGeometry(27.8, 0.12, 0.18), warmGlowMat);
    roofLed.position.set(1.2, 9.2, 6.35);
    g.add(roofLed);
    const hipRoof = new THREE.Mesh(new THREE.ConeGeometry(19.5, 4.8, 4), roofMat);
    hipRoof.rotation.y = Math.PI / 4;
    hipRoof.scale.set(1.06, 1, 0.84);
    hipRoof.position.set(1.2, 12.1, -4.5);
    hipRoof.castShadow = true;
    g.add(hipRoof);

    // Courtyard palms & CNY festive deco (lanterns, hengfu, blossom & mandarin trees!)
    // Real drivable vehicle is spawned right inside the covered car porch by KLGameEngine!
    const p1 = makePalm(6.4);
    p1.position.set(-15.5, 0.15, 11.5);
    g.add(p1);
    const p2 = makePalm(5.8);
    p2.position.set(15.2, 0.15, 10.5);
    g.add(p2);

    const dsLanterns = makeLanternString(6, 15.0, 0.92);
    dsLanterns.position.set(5.2, 4.78, 9.75);
    g.add(dsLanterns);
    const gateLanterns = makeLanternString(4, 15.6, 0.88);
    gateLanterns.position.set(0, 3.0, 18.0);
    g.add(gateLanterns);
    const hengfuTop = makeHengfuBanner('迎春接福', 4.6, 0.95);
    hengfuTop.position.set(0, 3.92, 3.56);
    g.add(hengfuTop);
    const clL = makeHengfuBanner('出入平安', 0.65, 2.7, true);
    clL.position.set(-2.3, 1.9, 3.58);
    g.add(clL);
    const clR = makeHengfuBanner('万事如意', 0.65, 2.7, true);
    clR.position.set(2.3, 1.9, 3.58);
    g.add(clR);
    const bt1 = makeBlossomTree(1.25);
    bt1.position.set(-10.5, 0.16, 15.8);
    g.add(bt1);
    const mt1 = makeMandarinTree(1.1);
    mt1.position.set(10.5, 0.16, 15.8);
    g.add(mt1);
    return g;
  }

  if (type === 'bungalow') {
    // Wider grand estate compound with HUGE monumental arched wrought-iron gate!
    const wallH = 3.0;
    const cream = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.65 });
    const terracotta = new THREE.MeshStandardMaterial({ color: 0x8b3a2b, roughness: 0.65 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x17191e, metalness: 0.85, roughness: 0.3 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(46, wallH, 0.8), cream);
    backWall.position.set(0, wallH * 0.5, -21.6);
    backWall.castShadow = true;
    g.add(backWall);
    [-22.6, 22.6].forEach((wx) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.8, wallH, 42.6), cream);
      side.position.set(wx, wallH * 0.5, -0.5);
      side.castShadow = true;
      g.add(side);
    });
    // Front estate wall segments flanking huge 14m wide gate opening
    [-15.1, 15.1].forEach((fx) => {
      const fw = new THREE.Mesh(new THREE.BoxGeometry(15.8, wallH, 0.85), cream);
      fw.position.set(fx, wallH * 0.5, 20.3);
      fw.castShadow = true;
      g.add(fw);
    });

    // HUGE monumental stone gate pillars + overhead gilded estate arch!
    [-7.1, 7.1].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(2.1, 6.2, 2.1), cream);
      p.position.set(px, 3.1, 20.3);
      p.castShadow = true;
      g.add(p);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.45, 2.5), goldMat);
      cap.position.set(px, 6.3, 20.3);
      g.add(cap);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 12), goldMat);
      finial.position.set(px, 7.0, 20.3);
      g.add(finial);
    });
    const archBeam = new THREE.Mesh(new THREE.TorusGeometry(7.1, 0.34, 10, 32, Math.PI), ironMat);
    archBeam.position.set(0, 5.2, 20.3);
    g.add(archBeam);
    const gateSignTex = makeSignTexture('ISTANA VILLA', 'GRAND BUNGALOW ESTATE', '#1c1917', '#fef3c7', '#d4af37', 512, 128);
    const gateSign = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.35, 0.2),
      new THREE.MeshStandardMaterial({ map: gateSignTex, emissive: 0xffffff, emissiveMap: gateSignTex, emissiveIntensity: 0.38 }),
    );
    gateSign.position.set(0, 6.8, 20.5);
    g.add(gateSign);

    // Solid twin wrought-iron swing gates (smoothly swing closed/open!)
    const swingLeaves: Array<{ node: THREE.Group; sign: number }> = [];
    [-6.6, 6.6].forEach((gx, idx) => {
      const sign = idx === 0 ? 1 : -1;
      const leaf = new THREE.Group();
      leaf.position.set(gx, 0, 20.1);
      leaf.rotation.y = gateOpen ? sign * 1.18 : 0;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 0.18), ironMat);
      bar.position.set(sign * 3.2, 2.8, 0);
      leaf.add(bar);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, 0.2), ironMat);
      bot.position.set(sign * 3.2, 0.45, 0);
      leaf.add(bot);
      for (let i = 0; i <= 12; i++) {
        const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), ironMat);
        picket.position.set(sign * (0.35 + i * 0.5), 1.75, 0);
        leaf.add(picket);
        const spear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 6), goldMat);
        spear.position.set(sign * (0.35 + i * 0.5), 3.45, 0);
        leaf.add(spear);
      }
      g.add(leaf);
      swingLeaves.push({ node: leaf, sign });
    });
    g.userData.gateAnim = { kind: 'swing', leaves: swingLeaves };

    // Security Guardhouse next to huge gate
    const ghBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 4.0), cream);
    ghBody.position.set(11.4, 1.7, 17.6);
    ghBody.castShadow = true;
    g.add(ghBody);
    const ghWin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.3, 4.1), glassMat);
    ghWin.position.set(11.4, 2.0, 17.6);
    g.add(ghWin);
    const ghRoof = new THREE.Mesh(new THREE.ConeGeometry(3.9, 1.6, 4), terracotta);
    ghRoof.rotation.y = Math.PI / 4;
    ghRoof.position.set(11.4, 4.1, 17.6);
    g.add(ghRoof);

    // Sweeping stone motor court + central tiered fountain
    const court = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.8, 0.16, 36), paveMat);
    court.position.set(0, 0.15, 7.6);
    court.receiveShadow = true;
    g.add(court);
    const ftnBasin = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.65, 24), cream);
    ftnBasin.position.set(0, 0.5, 9.2);
    g.add(ftnBasin);
    const ftnWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.25, 2.25, 0.58, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    ftnWater.position.set(0, 0.56, 9.2);
    g.add(ftnWater);
    const ftnSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 2.2, 14), goldMat);
    ftnSpire.position.set(0, 1.4, 9.2);
    g.add(ftnSpire);

    // Grand symmetrical bungalow mansion body + twin wings
    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(20, 9.2, 16), cream);
    mainHall.position.set(0, 4.75, -8.5);
    mainHall.castShadow = true;
    g.add(mainHall);
    [-13.5, 13.5].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(9.5, 7.2, 13.5), cream);
      wing.position.set(wx, 3.75, -7.2);
      wing.castShadow = true;
      g.add(wing);
      const wingRoof = new THREE.Mesh(new THREE.ConeGeometry(9.2, 3.6, 4), terracotta);
      wingRoof.rotation.y = Math.PI / 4;
      wingRoof.scale.set(1.0, 1, 1.1);
      wingRoof.position.set(wx, 9.1, -7.2);
      wingRoof.castShadow = true;
      g.add(wingRoof);
      const wWin = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.6, 0.22), glassMat);
      wWin.position.set(wx, 3.9, -0.4);
      g.add(wWin);
    });

    // Grand columned double-height porte-cochère portico
    const porticoDeck = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.55, 8.2), cream);
    porticoDeck.position.set(0, 5.2, 1.8);
    porticoDeck.castShadow = true;
    g.add(porticoDeck);
    const porticoRoof = new THREE.Mesh(new THREE.ConeGeometry(10.6, 3.2, 4), terracotta);
    porticoRoof.rotation.y = Math.PI / 4;
    porticoRoof.scale.set(1.15, 1, 0.72);
    porticoRoof.position.set(0, 10.6, 1.6);
    g.add(porticoRoof);
    [-5.2, -1.8, 1.8, 5.2].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 9.2, 14), cream);
      col.position.set(cx, 4.7, 5.2);
      col.castShadow = true;
      g.add(col);
    });

    // Main hipped terracotta estate roof
    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(16.8, 4.9, 4), terracotta);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.scale.set(1.1, 1, 0.85);
    mainRoof.position.set(0, 11.75, -8.5);
    mainRoof.castShadow = true;
    g.add(mainRoof);

    // Side garden timber gazebo on west lawn
    const gaz = new THREE.Group();
    gaz.position.set(-16.2, 0.16, 8.8);
    const gazFloor = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.3, 8), timberMat);
    gazFloor.position.y = 0.15;
    gaz.add(gazFloor);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 8), timberMat);
      gp.position.set(Math.cos(a) * 2.7, 1.8, Math.sin(a) * 2.7);
      gaz.add(gp);
    }
    const gazRoof = new THREE.Mesh(new THREE.ConeGeometry(4.1, 2.0, 6), terracotta);
    gazRoof.position.y = 4.3;
    gazRoof.castShadow = true;
    gaz.add(gazRoof);
    g.add(gaz);

    // Lush royal palms around wide estate perimeter
    [
      [-18.5, 15.5],
      [18.5, 12.5],
      [-18.5, -18.5],
      [18.5, -18.5],
      [-11.5, 16.5],
    ].forEach(([px, pz], idx) => {
      const p = makePalm(6.4 + (idx % 2) * 1.4);
      p.position.set(px, 0.15, pz);
      g.add(p);
    });

    // Bungalow festive CNY lanterns, Hengfu banners & blossom/mandarin trees
    const bgLanterns = makeLanternString(6, 14.2, 1.0);
    bgLanterns.position.set(0, 5.1, 20.8);
    g.add(bgLanterns);
    const bgPorticoL = makeLanternString(5, 12.2, 0.92);
    bgPorticoL.position.set(0, 5.05, 5.9);
    g.add(bgPorticoL);
    const bgHengfu = makeHengfuBanner('恭喜发财', 6.4, 1.15);
    bgHengfu.position.set(0, 6.0, 5.8);
    g.add(bgHengfu);
    const bgCoupL = makeHengfuBanner('家和万事兴', 0.72, 3.3, true);
    bgCoupL.position.set(-6.0, 2.5, 21.45);
    g.add(bgCoupL);
    const bgCoupR = makeHengfuBanner('财源广进', 0.72, 3.3, true);
    bgCoupR.position.set(6.0, 2.5, 21.45);
    g.add(bgCoupR);
    const bb1 = makeBlossomTree(1.45);
    bb1.position.set(-9.2, 0.16, 18.2);
    g.add(bb1);
    const bm1 = makeMandarinTree(1.3);
    bm1.position.set(9.2, 0.16, 18.2);
    g.add(bm1);
    return g;
  }

  if (type === 'condo_pool') {
    // Luxury Condominium with Private Turquoise Swimming Pool Podium!
    const podiumMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.52 });
    const condoGlass = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.35,
      roughness: 0.12,
      transmission: 0.25,
      transparent: true,
      opacity: 0.78,
    });
    const frameDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.32 });

    // Elevated resort podium deck
    const pod = new THREE.Mesh(new THREE.BoxGeometry(44, 3.6, 40), podiumMat);
    pod.position.set(0, 1.8, -1.5);
    pod.castShadow = true;
    pod.receiveShadow = true;
    g.add(pod);

    // Welcoming porte-cochère entrance & grand steps
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 7.5), frameDark);
    canopy.position.set(0, 5.2, 18.2);
    canopy.castShadow = true;
    g.add(canopy);
    const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(13.5, 3.6, 0.35), condoGlass);
    lobbyGlass.position.set(0, 1.9, 18.5);
    g.add(lobbyGlass);
    const condoSignTex = makeSignTexture('THE RESIDENCE KL', 'LUXURY CONDO · PRIVATE POOL', '#0c4a6e', '#f0f9ff', '#22d3ee', 512, 128);
    const cSign = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 1.5, 0.22),
      new THREE.MeshStandardMaterial({ map: condoSignTex, emissive: 0xffffff, emissiveMap: condoSignTex, emissiveIntensity: 0.45 }),
    );
    cSign.position.set(0, 5.9, 21.8);
    g.add(cSign);

    // PRIVATE INFINITY SWIMMING POOL on podium front terrace!
    const poolTex = makePoolTileTexture();
    const deckWood = new THREE.Mesh(new THREE.BoxGeometry(28, 0.16, 15.5), timberMat);
    deckWood.position.set(-4.5, 3.66, 9.6);
    deckWood.receiveShadow = true;
    g.add(deckWood);

    const poolRim = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.35, 10.6), stoneMat);
    poolRim.position.set(-5.0, 3.75, 10.0);
    g.add(poolRim);
    const poolWater = new THREE.Mesh(
      new THREE.BoxGeometry(17.2, 0.28, 9.2),
      new THREE.MeshStandardMaterial({
        map: poolTex,
        color: 0x22d3ee,
        emissive: new THREE.Color(0x06b6d4),
        emissiveIntensity: 0.45,
        roughness: 0.08,
        metalness: 0.2,
      }),
    );
    poolWater.position.set(-5.0, 3.88, 10.0);
    g.add(poolWater);

    // Frameless glass pool fence
    const poolFence = new THREE.Mesh(new THREE.BoxGeometry(28, 1.0, 0.14), glassMat);
    poolFence.position.set(-4.5, 4.25, 17.6);
    g.add(poolFence);

    // Sun loungers + resort umbrellas beside the swimming pool
    [-12.5, -9.8, 5.4, 8.2].forEach((lx) => {
      const l = makeSunLounger();
      l.position.set(lx, 3.74, 4.8);
      g.add(l);
    });
    const um1 = makeUmbrella(0xf8fafc);
    um1.position.set(-11.1, 3.74, 4.3);
    g.add(um1);
    const um2 = makeUmbrella(0xbae6fd);
    um2.position.set(6.8, 3.74, 4.3);
    g.add(um2);

    // 18-Storey Modern Glass Condominium Tower behind pool podium
    const towerH = 54;
    const towerCore = new THREE.Mesh(new THREE.BoxGeometry(26, towerH, 16), frameDark);
    towerCore.position.set(0, 3.6 + towerH * 0.5, -10.5);
    towerCore.castShadow = true;
    towerCore.receiveShadow = true;
    g.add(towerCore);

    const towerGlass = new THREE.Mesh(new THREE.BoxGeometry(26.4, towerH - 2, 16.4), condoGlass);
    towerGlass.position.set(0, 3.6 + towerH * 0.5, -10.5);
    g.add(towerGlass);

    // Projecting luxury floor slabs / balconies with warm LED glow
    for (let fl = 1; fl <= 12; fl++) {
      const fy = 5.2 + fl * 4.2;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.34, 18.6), podiumMat);
      slab.position.set(0, fy, -10.0);
      g.add(slab);
      if (fl % 3 === 0) {
        // Sky-garden planter strip + warm strip
        const hedge = new THREE.Mesh(
          new THREE.BoxGeometry(26.8, 0.65, 1.0),
          new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 }),
        );
        hedge.position.set(0, fy + 0.45, -1.2);
        g.add(hedge);
        const led = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.14, 0.18), new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
        led.position.set(0, fy - 0.1, -0.75);
        g.add(led);
      }
    }

    // Glowing architectural crown
    const crown = new THREE.Mesh(new THREE.BoxGeometry(27.2, 2.4, 17.2), frameDark);
    crown.position.set(0, 3.6 + towerH + 1.1, -10.5);
    g.add(crown);
    const crownLed = new THREE.Mesh(
      new THREE.BoxGeometry(27.6, 0.4, 17.6),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    crownLed.position.set(0, 3.6 + towerH + 1.9, -10.5);
    g.add(crownLed);

    // Tropical palms on the podium corners
    [
      [14.5, 12.2],
      [16.2, 4.5],
      [-18.2, 12.5],
    ].forEach(([px, pz]) => {
      const p = makePalm(5.6);
      p.position.set(px, 3.62, pz);
      g.add(p);
    });

    // Condo festive CNY lanterns, Hengfu banner & prosperity trees!
    const cLanterns = makeLanternString(6, 15.0, 0.96);
    cLanterns.position.set(0, 5.05, 22.0);
    g.add(cLanterns);
    const cHengfu = makeHengfuBanner('新年快乐', 5.8, 1.05);
    cHengfu.position.set(0, 4.35, 19.2);
    g.add(cHengfu);
    const cb1 = makeBlossomTree(1.3);
    cb1.position.set(-8.6, 0.16, 20.6);
    g.add(cb1);
    const cm1 = makeMandarinTree(1.2);
    cm1.position.set(8.6, 0.16, 20.6);
    g.add(cm1);
    const cpLanterns = makeLanternString(5, 18, 0.88);
    cpLanterns.position.set(-5.0, 5.2, 17.5);
    g.add(cpLanterns);

    // Solid perimeter front low wall & motorized sliding bronze gate for Condo Compound
    [-15.2, 15.2].forEach((fx) => {
      const fw = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.1, 0.55), stoneMat);
      fw.position.set(fx, 1.05, 17.6);
      g.add(fw);
    });
    [-8.6, 8.6].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.1), frameDark);
      pil.position.set(px, 1.4, 17.6);
      g.add(pil);
    });
    const cGate = new THREE.Group();
    const cClosedX = 0;
    const cOpenX = -10.5;
    cGate.position.set(gateOpen ? cOpenX : cClosedX, 0, 17.65);
    const cFrame = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.0, 0.16), frameDark);
    cFrame.position.y = 1.1;
    cGate.add(cFrame);
    for (let sx = -7.0; sx <= 7.0; sx += 1.0) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.85, 0.2), goldMat);
      bar.position.set(sx, 1.1, 0);
      cGate.add(bar);
    }
    g.add(cGate);
    g.userData.gateAnim = { kind: 'slide', node: cGate, closedX: cClosedX, openX: cOpenX };
    return g;
  }

  // 'park_tower' — 24-Storey Glass Tower atop a 5-Level Multi-Storey Car Park Podium!
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.8 });
  const darkConcrete = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.78 });
  const hazardYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
  const glassTowerMat = new THREE.MeshPhysicalMaterial({
    color: 0x60a5fa,
    metalness: 0.45,
    roughness: 0.12,
    transmission: 0.22,
    transparent: true,
    opacity: 0.8,
  });

  // 5-Level Open-Air Multi-Storey Car Park Podium (42 x 34m, 18m tall!)
  const numLevels = 5;
  const levelH = 3.6;
  const podW = 42;
  const podD = 32;
  const podZ = -2.0;

  for (let lv = 0; lv <= numLevels; lv++) {
    const y = 0.2 + lv * levelH;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(podW, 0.36, podD), concreteMat);
    slab.position.set(0, y, podZ);
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    if (lv < numLevels) {
      // Half-height concrete safety parapets on front & sides (keeping decks visibly open!)
      const frontP = new THREE.Mesh(new THREE.BoxGeometry(podW, 1.05, 0.45), lv === 0 ? darkConcrete : concreteMat);
      frontP.position.set(0, y + 0.7, podZ + podD * 0.5 - 0.25);
      // Leave vehicle entry opening on level 0 front!
      if (lv > 0) {
        g.add(frontP);
      } else {
        const leftG = new THREE.Mesh(new THREE.BoxGeometry(16, 1.05, 0.45), darkConcrete);
        leftG.position.set(-13, y + 0.7, podZ + podD * 0.5 - 0.25);
        g.add(leftG);
        const rightG = new THREE.Mesh(new THREE.BoxGeometry(16, 1.05, 0.45), darkConcrete);
        rightG.position.set(13, y + 0.7, podZ + podD * 0.5 - 0.25);
        g.add(rightG);
      }

      // Bright yellow safety stripe across each parking level edge
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(podW + 0.1, 0.18, 0.15), hazardYellow);
      stripe.position.set(0, y + 1.15, podZ + podD * 0.5 + 0.04);
      if (lv > 0) g.add(stripe);

      // Structural columns around the open decks
      [-18, -9, 0, 9, 18].forEach((cx) => {
        [-13, 13].forEach((cz) => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, levelH, 0.9), darkConcrete);
          col.position.set(cx, y + levelH * 0.5, podZ + cz);
          g.add(col);
        });
      });

      // Internal sloped ramp connecting lv -> lv+1 (visible from outside!)
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 12.5), darkConcrete);
      ramp.position.set(lv % 2 === 0 ? -11.5 : 11.5, y + levelH * 0.5, podZ);
      ramp.rotation.x = lv % 2 === 0 ? -0.28 : 0.28;
      g.add(ramp);

      // Glowing ceiling fluorescent strips inside each open deck
      [-10, 0, 10].forEach((lx) => {
        const tube = new THREE.Mesh(
          new THREE.BoxGeometry(5.2, 0.1, 0.28),
          new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
        );
        tube.position.set(lx, y + levelH - 0.28, podZ + 8);
        g.add(tube);
      });

      // Parked cars visible on decks 1..4
      if (lv >= 1) {
        const colors = [0xef4444, 0xf8fafc, 0x2563eb, 0xf59e0b, 0x10b981, 0x64748b];
        [-14, -4, 6, 15].forEach((cx, idx) => {
          if ((lv + idx) % 3 === 0) return;
          const car = makeParkedCarProp(colors[(lv * 3 + idx) % colors.length]);
          car.position.set(cx, y + 0.18, podZ + 10.5);
          g.add(car);
        });
      }
    }
  }

  // Boom gate & glowing "P · 5-LEVEL PARKING" monument sign at podium entrance
  const pSignTex = makeSignTexture('P · CAR PARK', '5-LEVEL PODIUM · TOWER', '#1d4ed8', '#ffffff', '#facc15', 512, 144);
  const pSign = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 2.5, 0.35),
    new THREE.MeshStandardMaterial({ map: pSignTex, emissive: 0xffffff, emissiveMap: pSignTex, emissiveIntensity: 0.5 }),
  );
  pSign.position.set(0, 4.9, podZ + podD * 0.5 + 0.35);
  g.add(pSign);

  const boomPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 0.45), hazardYellow);
  boomPost.position.set(-4.2, 0.85, podZ + podD * 0.5 + 1.4);
  g.add(boomPost);
  const boomPivot = new THREE.Group();
  boomPivot.position.set(-4.2, 1.35, podZ + podD * 0.5 + 1.4);
  const boomArm = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  boomArm.position.set(4.3, 0, 0);
  boomPivot.add(boomArm);
  boomPivot.rotation.z = gateOpen ? 1.32 : 0;
  g.add(boomPivot);
  g.userData.gateAnim = { kind: 'boom', node: boomPivot };

  // 24-Storey Executive Glass Tower soaring cleanly above the parking podium!
  const podiumTopY = 0.2 + numLevels * levelH;
  const tH = 62;
  const tCore = new THREE.Mesh(new THREE.BoxGeometry(24, tH, 20), wallDarkMat);
  tCore.position.set(0, podiumTopY + tH * 0.5, podZ - 2);
  tCore.castShadow = true;
  tCore.receiveShadow = true;
  g.add(tCore);
  const tGlass = new THREE.Mesh(new THREE.BoxGeometry(24.5, tH - 3, 20.5), glassTowerMat);
  tGlass.position.set(0, podiumTopY + tH * 0.5, podZ - 2);
  g.add(tGlass);

  // Vertical anodized mullions & glowing sky-lobby belt
  for (let mx = -10; mx <= 10; mx += 4) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.32, tH, 0.55), goldMat);
    fin.position.set(mx, podiumTopY + tH * 0.5, podZ + 8.3);
    g.add(fin);
  }
  const skyBelt = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.85, 21.2), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  skyBelt.position.set(0, podiumTopY + 34, podZ - 2);
  g.add(skyBelt);

  // Rooftop crown & helipad beacon
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(25.4, 2.2, 21.4), wallDarkMat);
  roofCap.position.set(0, podiumTopY + tH + 1.0, podZ - 2);
  g.add(roofCap);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  beacon.position.set(0, podiumTopY + tH + 3.2, podZ - 2);
  g.add(beacon);

  // Festive CNY lanterns, Hengfu & blossom/mandarin trees at Tower Car Park entrance!
  const tLanterns = makeLanternString(7, 26, 0.98);
  tLanterns.position.set(0, 3.65, podZ + podD * 0.5 + 0.65);
  g.add(tLanterns);
  const tHengfu = makeHengfuBanner('出入平安 · 恭喜发财', 8.6, 1.2);
  tHengfu.position.set(0, 7.6, podZ + podD * 0.5 + 0.45);
  g.add(tHengfu);
  const tb1 = makeBlossomTree(1.35);
  tb1.position.set(-10.5, 0.18, podZ + podD * 0.5 + 2.4);
  g.add(tb1);
  const tm1 = makeMandarinTree(1.25);
  tm1.position.set(10.5, 0.18, podZ + podD * 0.5 + 2.4);
  g.add(tm1);

  return g;
}

/** Build the bespoke walk-in 3D interior room for each spawned property type */
export function buildPropertyInterior(
  type: Exclude<PropertyType, 'empty'>,
  _textures: ProceduralTexturePack,
): InteriorRoomRig {
  const group = new THREE.Group();
  const baseY = -120;

  const slots: Record<Exclude<PropertyType, 'empty'>, { cx: number; cz: number; hw: number; hd: number }> = {
    double_storey: { cx: 0, cz: -480, hw: 20, hd: 18 },
    bungalow: { cx: -140, cz: -480, hw: 24, hd: 20 },
    condo_pool: { cx: 140, cz: -480, hw: 23, hd: 20 },
    park_tower: { cx: 280, cz: -480, hw: 24, hd: 21 },
  };
  const { cx, cz, hw, hd } = slots[type];
  group.position.set(cx, baseY, cz);
  group.visible = false;

  const light = new THREE.PointLight(0xfff4d8, 3.2, 65, 1.0);
  light.position.set(0, 9.0, 4);
  light.visible = false;
  group.add(light);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.72 });
  const darkTrim = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.45, metalness: 0.35 });
  const timber = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.58 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.88, roughness: 0.22 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    metalness: 0.1,
    roughness: 0.08,
    transmission: 0.35,
    transparent: true,
    opacity: 0.45,
  });

  // Helper to construct shell walls & exit glow strip
  const addShell = (height: number, wallM: THREE.Material, floorM: THREE.Material, ceilM: THREE.Material) => {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.3, hd * 2), floorM);
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    group.add(floor);

    const ceil = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.3, hd * 2), ceilM);
    ceil.position.y = height;
    group.add(ceil);

    const backW = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, height, 0.4), wallM);
    backW.position.set(0, height * 0.5, -hd);
    group.add(backW);

    const frontW = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, height, 0.4), wallM);
    frontW.position.set(0, height * 0.5, hd);
    group.add(frontW);

    [-hw, hw].forEach((wx) => {
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.4, height, hd * 2), wallM);
      sideW.position.set(wx, height * 0.5, 0);
      group.add(sideW);
    });

    // Exit door glowing frame on south wall
    const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.2, 0.35), darkTrim);
    exitDoor.position.set(0, 1.6, hd - 0.15);
    group.add(exitDoor);
    const exitSign = makeSignTexture('EXIT TO STREET', 'PRESS [F]', '#0f172a', '#f8fafc', '#22c55e', 320, 96);
    const eBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.85, 0.12),
      new THREE.MeshBasicMaterial({ map: exitSign }),
    );
    eBoard.position.set(0, 3.7, hd - 0.36);
    eBoard.rotation.y = Math.PI;
    group.add(eBoard);

    // Realistic architectural baseboards, crown molding & recessed LED ceiling light cove
    const baseTrim = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.4 });
    const coveGlow = new THREE.MeshBasicMaterial({ color: 0xfff3d4 });
    [-hd + 0.25, hd - 0.25].forEach((tz) => {
      const bb = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 - 0.4, 0.24, 0.12), baseTrim);
      bb.position.set(0, 0.12, tz);
      group.add(bb);
      const cm = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 - 0.4, 0.22, 0.18), baseTrim);
      cm.position.set(0, height - 0.2, tz);
      group.add(cm);
      const led = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.8, 0.08, 0.14), coveGlow);
      led.position.set(0, height - 0.32, tz + (tz < 0 ? 0.3 : -0.3));
      group.add(led);
    });
    [-hw + 0.25, hw - 0.25].forEach((tx) => {
      const bb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, hd * 2 - 0.4), baseTrim);
      bb.position.set(tx, 0.12, 0);
      group.add(bb);
      const cm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, hd * 2 - 0.4), baseTrim);
      cm.position.set(tx, height - 0.2, 0);
      group.add(cm);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, hd * 1.8), coveGlow);
      led.position.set(tx + (tx < 0 ? 0.3 : -0.3), height - 0.32, 0);
      group.add(led);
    });
  };

  // Shared realistic furnishing helper (kitchen appliances, dining chairs, art frames, curtains, lamps, pillows)
  const addHomeRealism = (kitchenX: number, kitchenZ: number, diningX: number, diningZ: number, sofaX: number, sofaZ: number) => {
    const steel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.24 });
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.55 });
    const chairFab = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const artColors = [0xb91c1c, 0x0f766e, 0xd97706, 0x1d4ed8];
    const warmBulb = new THREE.MeshBasicMaterial({ color: 0xffe4b5 });

    // Full built-in kitchen cabinetry wall + stainless double-door fridge + stove range hood
    const cabBack = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.15, 0.9), cabMat);
    cabBack.position.set(kitchenX, 0.58, kitchenZ - 3.6);
    group.add(cabBack);
    const cabUpper = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.4, 0.6), cabMat);
    cabUpper.position.set(kitchenX - 1.0, 3.0, kitchenZ - 3.75);
    group.add(cabUpper);
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.7, 1.1), steel);
    fridge.position.set(kitchenX + 3.2, 1.35, kitchenZ - 3.55);
    group.add(fridge);
    const fridgeLine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.55, 1.14), darkTrim);
    fridgeLine.position.set(kitchenX + 3.2, 1.35, kitchenZ - 3.55);
    group.add(fridgeLine);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 1.0), steel);
    hood.position.set(kitchenX - 0.8, 2.35, kitchenZ - 3.55);
    group.add(hood);
    // 3 bar stools tucked along kitchen island
    for (let i = -1; i <= 1; i++) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.82, 10), darkTrim);
      st.position.set(kitchenX + i * 1.9, 0.42, kitchenZ + 1.55);
      group.add(st);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 10), timber);
      seat.position.set(kitchenX + i * 1.9, 0.85, kitchenZ + 1.55);
      group.add(seat);
    }

    // 6 upholstered dining chairs + centerpiece vase around dining table
    for (let i = -1; i <= 1; i++) {
      [-1.75, 1.75].forEach((czOff) => {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.7), chairFab);
        ch.position.set(diningX + i * 1.85, 0.48, diningZ + czOff);
        group.add(ch);
        const bk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.12), chairFab);
        bk.position.set(diningX + i * 1.85, 0.92, diningZ + czOff + (czOff > 0 ? 0.32 : -0.32));
        group.add(bk);
      });
    }
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.48, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }));
    vase.position.set(diningX, 1.24, diningZ);
    group.add(vase);

    // Living room throw pillows, standing floor lamp & framed wall art
    [-1.8, 0, 1.8].forEach((ox, idx) => {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.48, 0.22),
        new THREE.MeshStandardMaterial({ color: artColors[idx % artColors.length], roughness: 0.9 }),
      );
      p.position.set(sofaX + ox, 0.78, sofaZ + 0.35);
      group.add(p);
    });
    const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.24, 2.35, 8), gold);
    lampStand.position.set(sofaX - 4.0, 1.18, sofaZ - 0.5);
    group.add(lampStand);
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.55, 10), warmBulb);
    lampShade.position.set(sofaX - 4.0, 2.45, sofaZ - 0.5);
    group.add(lampShade);

    // Framed modern gallery artwork along side walls
    [-hw + 0.28, hw - 0.28].forEach((ax, sideIdx) => {
      [-6, 6].forEach((az, i) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 3.0), gold);
        frame.position.set(ax, 3.2, az);
        group.add(frame);
        const canvas = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 1.9, 2.65),
          new THREE.MeshStandardMaterial({ color: artColors[(sideIdx * 2 + i) % artColors.length], roughness: 0.65 }),
        );
        canvas.position.set(ax, 3.2, az);
        group.add(canvas);
      });
    });

    // Floor-to-ceiling pleated curtains framing the panoramic rear window
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0xe5e0d8, roughness: 0.92 });
    [-hw + 2.2, hw - 2.2].forEach((cxOff) => {
      const curt = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.6, 0.55), curtainMat);
      curt.position.set(cxOff, 4.3, -hd + 0.65);
      group.add(curt);
    });
  };

  if (type === 'double_storey') {
    const floorTex = makeMarbleTileTexture('#efeae0', '#cfc6b8', '#dcd3c4');
    floorTex.repeat.set(6, 5);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.25, metalness: 0.12 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f2, roughness: 0.85 });
    addShell(10.5, wallMat, floorMat, ceilMat);

    // Warm living lounge on left with cream sofa, rug, TV feature wall
    const rug = new THREE.Mesh(new THREE.BoxGeometry(11, 0.05, 8.5), new THREE.MeshStandardMaterial({ color: 0x7a6c5d, roughness: 0.95 }));
    rug.position.set(-8.5, 0.03, 3.5);
    group.add(rug);
    const sofa = makeSofa(6.4, 0xede5d8);
    sofa.position.set(-8.5, 0, 6.2);
    sofa.rotation.y = Math.PI;
    group.add(sofa);
    const coffee = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 1.6), timber);
    coffee.position.set(-8.5, 0.24, 3.2);
    group.add(coffee);
    const tvWall = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.4, 0.45), darkTrim);
    tvWall.position.set(-8.5, 2.2, -1.2);
    group.add(tvWall);
    const oled = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 0.12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    oled.position.set(-8.5, 2.5, -0.92);
    group.add(oled);

    // Dining hall & marble kitchen island on right
    const dTable = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 2.6), new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.18 }));
    dTable.position.set(9.5, 0.92, 4.5);
    group.add(dTable);
    const dLeg = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.86, 1.4), darkTrim);
    dLeg.position.set(9.5, 0.45, 4.5);
    group.add(dLeg);
    const chand = makeChandelier(1.5, 0xffe4b5);
    chand.position.set(9.5, 5.2, 4.5);
    group.add(chand);

    const island = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 2.2), new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.22 }));
    island.position.set(10.5, 0.58, -5.5);
    group.add(island);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 2.5), new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.12 }));
    counterTop.position.set(10.5, 1.2, -5.5);
    group.add(counterTop);

    // Floating oak staircase leading up to walkable 2nd-floor Balcony Mezzanine (y = 4.6)
    const stairSteps = 14;
    for (let i = 0; i < stairSteps; i++) {
      const tread = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 0.72), timber);
      tread.position.set(0, 0.3 + i * (4.3 / stairSteps), 1.5 - i * 0.65);
      group.add(tread);
    }

    // Upper mezzanine floor & open-air walk-out balcony looking at skyline backdrop!
    const upperSlab = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 - 1, 0.36, 11.5), timber);
    upperSlab.position.set(0, 4.42, -12.0);
    group.add(upperSlab);
    const upperRail = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 - 2, 1.1, 0.12), glass);
    upperRail.position.set(0, 5.15, -6.3);
    group.add(upperRail);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 - 2, 0.09, 0.14), gold);
    railTop.position.set(0, 5.72, -6.3);
    group.add(railTop);

    // Glowing skyline panorama wall behind the balcony
    const skyTex = makeSkylineBackdropTexture();
    const skyWall = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 - 1, 6.2), new THREE.MeshBasicMaterial({ map: skyTex }));
    skyWall.position.set(0, 7.6, -hd + 0.3);
    group.add(skyWall);

    // Master suite bed on upper right & balcony loungers on upper left
    const bed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.75, 4.6), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }));
    bed.position.set(11.0, 4.98, -12.6);
    group.add(bed);
    const b1 = makeSunLounger();
    b1.position.set(-10.5, 4.62, -10.5);
    group.add(b1);
    const b2 = makeSunLounger();
    b2.position.set(-7.5, 4.62, -10.5);
    group.add(b2);

    const upperLight = new THREE.PointLight(0xffe9c2, 2.2, 42, 1.2);
    upperLight.position.set(0, 8.6, -11.5);
    group.add(upperLight);

    // Festive CNY interior decorations (lanterns, Hengfu banners, blossom & mandarin trees)
    const dsLanterns = makeLanternString(5, 16, 0.8);
    dsLanterns.position.set(0, 8.6, 5.5);
    group.add(dsLanterns);
    const dsHengfu = makeHengfuBanner('迎春接福 · 新年快乐', 6.4, 1.0);
    dsHengfu.position.set(0, 5.0, hd - 0.5);
    dsHengfu.rotation.y = Math.PI;
    group.add(dsHengfu);
    const dsHengfuUp = makeHengfuBanner('家和万事兴', 5.2, 0.9);
    dsHengfuUp.position.set(0, 9.2, -hd + 0.55);
    group.add(dsHengfuUp);
    const dsBlossom = makeBlossomTree(1.2);
    dsBlossom.position.set(-15.8, 0, 12.2);
    group.add(dsBlossom);
    const dsMandarin = makeMandarinTree(1.1);
    dsMandarin.position.set(15.8, 0, 12.2);
    group.add(dsMandarin);
    const dsMandUp = makeMandarinTree(0.95);
    dsMandUp.position.set(-14.5, 4.62, -13.5);
    group.add(dsMandUp);

    // Realistic built-in kitchen, appliances, chairs, artwork, curtains & master suite nightstands/wardrobe
    addHomeRealism(10.5, -5.5, 9.5, 4.5, -8.5, 6.2);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.9, 0.35), new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.75 }));
    headboard.position.set(11.0, 5.55, -14.95);
    group.add(headboard);
    [-2.8, 2.8].forEach((nx) => {
      const ns = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.9), timber);
      ns.position.set(11.0 + nx, 4.98, -14.5);
      group.add(ns);
      const bLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.42, 8), new THREE.MeshBasicMaterial({ color: 0xffe4b5 }));
      bLamp.position.set(11.0 + nx, 5.58, -14.5);
      group.add(bLamp);
    });
    const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.6, 0.85), new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.35 }));
    wardrobe.position.set(16.8, 6.42, -12.6);
    group.add(wardrobe);

    const escalators: MallEscalatorDef[] = [
      {
        id: 'villa_stairs',
        x: 0,
        halfWidth: 2.2,
        startZ: 1.8,
        endZ: -6.8,
        startY: 0,
        endY: 4.6,
        fromFloor: 0,
        toFloor: 1,
        dir: 'up',
        staticRamp: true,
      },
    ];
    const landingDecks: MallLandingDeck[] = [
      { minX: -hw + 1, maxX: hw - 1, minZ: -hd + 0.6, maxZ: -6.2, y: 4.6 },
    ];

    return {
      group,
      light,
      floorY: baseY,
      centerX: cx,
      centerZ: cz,
      halfW: hw,
      halfD: hd,
      spawnX: cx,
      spawnZ: cz + 12.5,
      exitX: cx,
      exitZ: cz + hd - 1.5,
      isMultiFloor: true,
      floors: [0, 4.6],
      voidHalfW: hw + 4,
      voidHalfD: hd + 4,
      escalators,
      landingDecks,
    };
  }

  if (type === 'bungalow') {
    const floorTex = makeMarbleTileTexture('#f7f2e8', '#d4c3a3', '#e6d8be');
    floorTex.repeat.set(8, 6);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.18, metalness: 0.15 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0xfbf7f0, roughness: 0.8 });
    addShell(11.5, wallMat, floorMat, ceilMat);

    // Grand double-height chandelier foyer inlay
    const medallion = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 4.6, 0.04, 32),
      new THREE.MeshStandardMaterial({ color: 0x3b2f22, roughness: 0.2, metalness: 0.35 }),
    );
    medallion.position.set(0, 0.02, 5.5);
    group.add(medallion);
    const foyerChand = makeChandelier(2.6, 0xffe4b5);
    foyerChand.position.set(0, 7.6, 5.5);
    group.add(foyerChand);

    // Formal piano lounge on west wing
    const pianoBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.35, 2.2), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.12, metalness: 0.35 }));
    pianoBody.position.set(-14.5, 0.9, -4.5);
    group.add(pianoBody);
    const keys = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 0.45), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    keys.position.set(-14.5, 1.15, -3.2);
    group.add(keys);
    const lSofa = makeSofa(6.8, 0x7c2d12);
    lSofa.position.set(-13.5, 0, 8.2);
    lSofa.rotation.y = Math.PI;
    group.add(lSofa);

    // Banquet 12-seat dining hall in center-rear
    const banquet = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.2, 3.4), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.25 }));
    banquet.position.set(0, 0.95, -9.5);
    group.add(banquet);
    const bChand = makeChandelier(2.1, 0xffedd5);
    bChand.position.set(0, 7.2, -9.5);
    group.add(bChand);

    // Private Home Cinema Wing on east side!
    const cinemaCarpet = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.06, 15.5), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.95 }));
    cinemaCarpet.position.set(14.5, 0.04, -5.5);
    group.add(cinemaCarpet);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 4.6, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    screen.position.set(14.5, 3.6, -12.6);
    group.add(screen);
    const cSofa = makeSofa(6.6, 0x991b1b);
    cSofa.position.set(14.5, 0, -4.5);
    cSofa.rotation.y = Math.PI;
    group.add(cSofa);

    // Ornate golden columns framing foyer
    [
      [-7.2, -2],
      [7.2, -2],
      [-7.2, 12],
      [7.2, 12],
    ].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 11.4, 16), gold);
      col.position.set(px, 5.7, pz);
      group.add(col);
    });

    const warmFill = new THREE.PointLight(0xffdca8, 2.2, 52, 1.1);
    warmFill.position.set(-12, 8, -4);
    group.add(warmFill);

    // Festive CNY decorations inside the Grand Bungalow foyer & banquet hall
    const bgLanterns1 = makeLanternString(6, 20, 0.85);
    bgLanterns1.position.set(0, 9.4, 2.0);
    group.add(bgLanterns1);
    const bgLanterns2 = makeLanternString(5, 16, 0.8);
    bgLanterns2.position.set(0, 9.0, -9.5);
    group.add(bgLanterns2);
    const bgHengfu = makeHengfuBanner('恭喜发财 · 万事如意', 7.2, 1.1);
    bgHengfu.position.set(0, 5.2, hd - 0.5);
    bgHengfu.rotation.y = Math.PI;
    group.add(bgHengfu);
    const bgBlossomL = makeBlossomTree(1.35);
    bgBlossomL.position.set(-18.8, 0, 14.5);
    group.add(bgBlossomL);
    const bgBlossomR = makeBlossomTree(1.35);
    bgBlossomR.position.set(18.8, 0, 14.5);
    group.add(bgBlossomR);
    const bgMandL = makeMandarinTree(1.2);
    bgMandL.position.set(-5.8, 0, 14.5);
    group.add(bgMandL);
    const bgMandR = makeMandarinTree(1.2);
    bgMandR.position.set(5.8, 0, 14.5);
    group.add(bgMandR);

    addHomeRealism(-10.5, -13.0, 0, -9.5, -13.5, 8.2);
    return {
      group,
      light,
      floorY: baseY,
      centerX: cx,
      centerZ: cz,
      halfW: hw,
      halfD: hd,
      spawnX: cx,
      spawnZ: cz + 14.5,
      exitX: cx,
      exitZ: cz + hd - 1.5,
    };
  }

  if (type === 'condo_pool') {
    const floorTex = makeMarbleTileTexture('#e8edf2', '#cbd5e1', '#d6e2ec');
    floorTex.repeat.set(7, 6);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.2, metalness: 0.15 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
    addShell(9.2, new THREE.MeshStandardMaterial({ color: 0x263240, roughness: 0.6 }), floorMat, ceilMat);

    // Full panoramic KL night skyline backdrop along the north glass wall!
    const skyTex = makeSkylineBackdropTexture();
    const skyWall = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 - 1, 8.8), new THREE.MeshBasicMaterial({ map: skyTex }));
    skyWall.position.set(0, 4.5, -hd + 0.35);
    group.add(skyWall);

    // Teak timber PRIVATE SKY SWIMMING POOL terrace on north half of penthouse
    const teakDeck = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 - 2, 0.16, 17.5), timber);
    teakDeck.position.set(0, 0.08, -10.5);
    group.add(teakDeck);
    const poolTex = makePoolTileTexture();
    const poolBorder = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.32, 10.4), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }));
    poolBorder.position.set(0, 0.2, -10.6);
    group.add(poolBorder);
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(19.8, 0.28, 8.8),
      new THREE.MeshStandardMaterial({
        map: poolTex,
        color: 0x22d3ee,
        emissive: new THREE.Color(0x06b6d4),
        emissiveIntensity: 0.68,
        roughness: 0.06,
        metalness: 0.25,
      }),
    );
    water.position.set(0, 0.32, -10.6);
    group.add(water);
    const poolGlow = new THREE.PointLight(0x22d3ee, 3.0, 34, 1.0);
    poolGlow.position.set(0, 3.6, -10.6);
    group.add(poolGlow);

    // Poolside sun loungers, umbrellas & palms
    [-14.5, -12.0, 12.0, 14.5].forEach((lx) => {
      const l = makeSunLounger();
      l.position.set(lx, 0.18, -11.0);
      group.add(l);
    });
    const u1 = makeUmbrella(0xf8fafc);
    u1.position.set(-13.2, 0.18, -13.4);
    group.add(u1);
    const u2 = makeUmbrella(0x67e8f9);
    u2.position.set(13.2, 0.18, -13.4);
    group.add(u2);
    const p1 = makePalm(5.2);
    p1.position.set(-18.5, 0.18, -15.5);
    group.add(p1);
    const p2 = makePalm(5.4);
    p2.position.set(18.5, 0.18, -15.5);
    group.add(p2);

    // Penthouse designer lounge & bar on south half
    const loungeSofa = makeSofa(7.2, 0xf1f5f9);
    loungeSofa.position.set(-9.5, 0, 7.5);
    group.add(loungeSofa);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.2, 2.2), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
    bar.position.set(10.5, 0.6, 5.5);
    group.add(bar);
    const barLed = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    barLed.position.set(10.5, 0.15, 6.62);
    group.add(barLed);

    // Festive CNY decorations around the Private Sky Pool & Penthouse Lounge
    const cpLanterns = makeLanternString(7, 26, 0.82);
    cpLanterns.position.set(0, 7.6, -2.5);
    group.add(cpLanterns);
    const cpHengfu = makeHengfuBanner('步步高升 · 财源广进', 6.8, 1.0);
    cpHengfu.position.set(0, 4.9, hd - 0.5);
    cpHengfu.rotation.y = Math.PI;
    group.add(cpHengfu);
    const cpBlossomL = makeBlossomTree(1.25);
    cpBlossomL.position.set(-18.5, 0.18, 12.5);
    group.add(cpBlossomL);
    const cpMandR = makeMandarinTree(1.18);
    cpMandR.position.set(18.5, 0.18, 12.5);
    group.add(cpMandR);

    addHomeRealism(10.5, 5.5, 0, 9.5, -9.5, 7.5);
    return {
      group,
      light,
      floorY: baseY,
      centerX: cx,
      centerZ: cz,
      halfW: hw,
      halfD: hd,
      spawnX: cx,
      spawnZ: cz + 14.0,
      exitX: cx,
      exitZ: cz + hd - 1.5,
    };
  }

  // 'park_tower' — Multi-Storey Indoor Car Park Podium + Glass Executive Lobby!
  const pFloorTex = makeParkingFloorTexture();
  const pFloorMat = new THREE.MeshStandardMaterial({ map: pFloorTex, roughness: 0.85 });
  const concWall = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.82 });
  const pCeil = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.85 });
  addShell(10.8, concWall, pFloorMat, pCeil);

  // Yellow parking bay lines along west & east walls
  const yellow = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = 0; i < 6; i++) {
    const bz = -14 + i * 5.4;
    const lineW = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.04, 0.16), yellow);
    lineW.position.set(-18.2, 0.03, bz);
    group.add(lineW);
    const lineE = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.04, 0.16), yellow);
    lineE.position.set(18.2, 0.03, bz);
    group.add(lineE);
  }

  // Striped concrete structural columns
  [-8.5, 8.5].forEach((colX) => {
    [-10, 0, 10].forEach((colZ) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10.6, 1.1), concWall);
      col.position.set(colX, 5.3, colZ);
      group.add(col);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.65, 1.18), yellow);
      band.position.set(colX, 1.25, colZ);
      group.add(band);
    });
  });

  // Glowing overhead fluorescent strips across parking bays
  [-12, 0, 12].forEach((lz) => {
    [-14, 0, 14].forEach((lx) => {
      const tube = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 0.12, 0.35),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
      );
      tube.position.set(lx, 10.45, lz);
      group.add(tube);
    });
  });

  // Real drivable vehicles are spawned into these exact Tower Car Park bays by KLGameEngine!
  // Festive CNY lanterns, Hengfu banner & blossom tree inside the Tower Car Park Lobby!
  const pkLanterns = makeLanternString(6, 20, 0.85);
  pkLanterns.position.set(0, 8.6, -2.0);
  group.add(pkLanterns);
  const pkHengfu = makeHengfuBanner('恭喜发财', 5.2, 0.95);
  pkHengfu.position.set(0, 4.9, 18.8);
  pkHengfu.rotation.y = Math.PI;
  group.add(pkHengfu);
  const pkTree = makeBlossomTree(1.15);
  pkTree.position.set(-9.5, 0.02, 16.5);
  group.add(pkTree);
  const pkMand = makeMandarinTree(1.05);
  pkMand.position.set(9.5, 0.02, 16.5);
  group.add(pkMand);

  // Walkable concrete ramp up to Level 2 Mezzanine & Glass Executive Lift Lobby!
  const rampLen = 11.2;
  const rampMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.35, rampLen),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }),
  );
  rampMesh.position.set(-1.5, 2.2, -0.5);
  rampMesh.rotation.x = Math.atan2(4.4, rampLen);
  group.add(rampMesh);

  const l2Slab = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 - 1, 0.4, 12.5), concWall);
  l2Slab.position.set(0, 4.2, -14.2);
  group.add(l2Slab);
  const l2Rail = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 - 2, 1.0, 0.14), yellow);
  l2Rail.position.set(0, 4.9, -8.1);
  group.add(l2Rail);

  // Glowing Executive Lift Lobby doors on Level 2 rear wall
  const lobbyFrame = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 0.6), darkTrim);
  lobbyFrame.position.set(0, 6.5, -hd + 0.55);
  group.add(lobbyFrame);
  [-2.4, 2.4].forEach((dx) => {
    const liftDoor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 0.2), gold);
    liftDoor.position.set(dx, 6.0, -hd + 0.9);
    group.add(liftDoor);
  });
  const lobbySignTex = makeSignTexture('TOWER ELEVATORS', 'LEVELS 1 – 24 · SKY LOBBY', '#0f172a', '#f8fafc', '#38bdf8', 512, 112);
  const lobbySign = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 1.4, 0.14),
    new THREE.MeshBasicMaterial({ map: lobbySignTex }),
  );
  lobbySign.position.set(0, 9.2, -hd + 0.9);
  group.add(lobbySign);

  const l2Light = new THREE.PointLight(0xbae6fd, 2.4, 48, 1.1);
  l2Light.position.set(0, 8.8, -14);
  group.add(l2Light);

  return {
    group,
    light,
    floorY: baseY,
    centerX: cx,
    centerZ: cz,
    halfW: hw,
    halfD: hd,
    spawnX: cx,
    spawnZ: cz + 14.5,
    exitX: cx,
    exitZ: cz + hd - 1.5,
    isMultiFloor: true,
    floors: [0, 4.4],
    voidHalfW: hw + 4,
    voidHalfD: hd + 4,
    escalators: [
      {
        id: 'park_ramp',
        x: -1.5,
        halfWidth: 2.9,
        startZ: 5.0,
        endZ: -6.0,
        startY: 0,
        endY: 4.4,
        fromFloor: 0,
        toFloor: 1,
        dir: 'up',
        staticRamp: true,
      },
    ],
    landingDecks: [
      { minX: -hw + 1, maxX: hw - 1, minZ: -hd + 0.6, maxZ: -7.8, y: 4.4 },
    ],
  };
}
