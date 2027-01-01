import * as THREE from 'three';
import type { BuildingDef, PrototypeVehicleType, RimStyle, VehicleType } from './types';
import type { ProceduralTexturePack } from './textures';
import { isDealershipVehicleType } from './dealerships';
import { buildDealershipVehicleModel } from './dealershipModels';
import { buildPrototypeRaceCar } from './raceModels';
import { buildHollowTireGeometry, buildRimSpokesGroup } from './rims';
import { getShopItemsForStore } from './shopCatalog';
import { buildRealisticInteriorCabin } from './carInterior';

export interface DeformableMesh {
  mesh: THREE.Mesh;
  basePos: Float32Array;
  maxDent: number;
}

export interface VehicleRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  headlights: THREE.Mesh[];
  taillights: THREE.Mesh[];
  lightbarRed?: THREE.Mesh;
  lightbarBlue?: THREE.Mesh;
  paintMat: THREE.MeshPhysicalMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  rimMat: THREE.MeshStandardMaterial;
  leftSigMat: THREE.MeshStandardMaterial;
  rightSigMat: THREE.MeshStandardMaterial;
  underglowMat: THREE.MeshBasicMaterial;
  underglowMesh: THREE.Mesh;
  lipSpoiler: THREE.Group;
  gtSpoiler: THREE.Group;
  ducktailSpoiler?: THREE.Group;
  roofWingSpoiler?: THREE.Group;
  bumperSportGroup?: THREE.Group;
  bumperAggressiveGroup?: THREE.Group;
  bumperOffroadGroup?: THREE.Group;
  plateMat?: THREE.MeshStandardMaterial;
  steeringWheel: THREE.Object3D;
  driverEyeLocal: THREE.Vector3;
  hoodPanel?: THREE.Object3D;
  hoodRestY: number;
  hoodRestRotX: number;
  frontBumper?: THREE.Object3D;
  frontBumperRestZ: number;
  rearBumper?: THREE.Object3D;
  rearBumperRestZ: number;
  defaultPaintHex: number;
  deformMeshes: DeformableMesh[];
  width: number;
  length: number;
  driverHead?: THREE.Object3D;
}

export interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  muzzlePoint: THREE.Object3D;
  weapons: {
    pistol: THREE.Group;
    rifle: THREE.Group;
    rpg: THREE.Group;
  };
}

export interface DestructibleBuildingRig {
  def: BuildingDef;
  root: THREE.Group;
  intactGroup: THREE.Group;
  rubbleGroup: THREE.Group;
  facadeMats: THREE.MeshStandardMaterial[];
  hp: number;
  state: 'intact' | 'damaged' | 'destroyed';
  collapseProgress: number;
  tiltDirX: number;
  tiltDirZ: number;
  baseY: number;
}

const _signTexCache = new Map<string, THREE.CanvasTexture>();

function makeSignTexture(text: string, bg: string, fg = '#fff7e6'): THREE.CanvasTexture {
  const key = `${text}|${bg}|${fg}`;
  const existing = _signTexCache.get(key);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = fg;
  ctx.font = '700 22px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _signTexCache.set(key, tex);
  return tex;
}

const cnyLedTexCache = new Map<string, THREE.CanvasTexture>();
const sharedFuTexCache: { tex: THREE.CanvasTexture | null } = { tex: null };
const sharedConcreteMatCache = new Map<number, THREE.MeshStandardMaterial>();
const sharedStaticBodyMatCache = new WeakMap<ProceduralTexturePack, Map<string, THREE.MeshStandardMaterial>>();
const sharedStaticSignMatCache = new Map<string, THREE.MeshStandardMaterial>();

function getFuLanternTexture(): THREE.CanvasTexture {
  if (sharedFuTexCache.tex) return sharedFuTexCache.tex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#991b1b');
  g.addColorStop(0.5, '#dc2626');
  g.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  // Silk vertical ribs
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 256; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  // Two golden Fu medallions around the lantern
  [64, 192].forEach((cx) => {
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(cx, 64, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 30px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('福', cx, 66);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  sharedFuTexCache.tex = tex;
  return tex;
}

/** High-contrast procedural LED screen displaying 新年快乐 / 恭喜发财 2027 */
export function buildCNYLedTexture(
  line1: string,
  line2: string,
  variant: 'crimson' | 'gold' | 'royal' = 'crimson',
): THREE.CanvasTexture {
  const key = `${line1}|${line2}|${variant}`;
  const cached = cnyLedTexCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  if (variant === 'crimson') {
    grad.addColorStop(0, '#5a0808');
    grad.addColorStop(0.5, '#b91c1c');
    grad.addColorStop(1, '#6b0f1a');
  } else if (variant === 'gold') {
    grad.addColorStop(0, '#7c1212');
    grad.addColorStop(0.5, '#c2410c');
    grad.addColorStop(1, '#780b15');
  } else {
    grad.addColorStop(0, '#450a0a');
    grad.addColorStop(0.5, '#991b1b');
    grad.addColorStop(1, '#3b0764');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle LED dot grid pattern
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < 256; y += 8) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Radiant golden radial burst behind characters
  const rg = ctx.createRadialGradient(256, 128, 12, 256, 128, 220);
  rg.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
  rg.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 512, 256);

  // Double ornate golden frame
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, 468, 212);

  // Hanging corner mini-lantern icons
  [54, 458].forEach((lx) => {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 20);
    ctx.lineTo(lx, 56);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.ellipse(lx, 74, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(lx - 10, 53, 20, 6);
    ctx.fillRect(lx - 10, 90, 20, 6);
    ctx.fillRect(lx - 2, 96, 4, 28);
  });

  // Main festive Chinese New Year typography
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 12;

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 72px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(line1, 256, 98);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(line2, 256, 178);

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 18px "Barlow Condensed", sans-serif';
  ctx.fillText('2027 · CHINESE NEW YEAR · KUALA LUMPUR', 256, 222);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cnyLedTexCache.set(key, tex);
  return tex;
}

/** Sculpted giant glowing silk lantern with Fu medallion, gold collars, cable, and tassel */
export function buildMegaLantern(radius = 2.4, cableLen = 3.0): THREE.Group {
  const g = new THREE.Group();
  const silkMat = new THREE.MeshStandardMaterial({
    map: getFuLanternTexture(),
    emissive: new THREE.Color(0xff2a1a),
    emissiveMap: getFuLanternTexture(),
    emissiveIntensity: 1.25,
    roughness: 0.35,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
    metalness: 0.88,
    roughness: 0.2,
  });

  if (cableLen > 0.1) {
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.04, radius * 0.04, cableLen, 6),
      goldMat,
    );
    cable.position.y = cableLen * 0.5 + radius * 0.72;
    g.add(cable);
  }

  const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), silkMat);
  body.scale.set(1.06, 0.82, 1.06);
  g.add(body);

  const topCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.42, radius * 0.5, radius * 0.22, 12),
    goldMat,
  );
  topCollar.position.y = radius * 0.78;
  g.add(topCollar);

  const botCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.5, radius * 0.4, radius * 0.24, 12),
    goldMat,
  );
  botCollar.position.y = -radius * 0.78;
  g.add(botCollar);

  // Decorative gold hoop around the waist
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.065, radius * 0.045, 6, 20), goldMat);
  hoop.rotation.x = Math.PI / 2;
  g.add(hoop);

  // Long golden tassel knot + fringe
  const knot = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.18, 8, 6), goldMat);
  knot.position.y = -radius * 1.02;
  g.add(knot);
  const tassel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.12, radius * 0.26, radius * 1.35, 8),
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.4,
      roughness: 0.65,
    }),
  );
  tassel.position.y = -radius * 1.72;
  g.add(tassel);

  return g;
}

function getSharedConcreteMat(textures: ProceduralTexturePack, color: number): THREE.MeshStandardMaterial {
  let mat = sharedConcreteMatCache.get(color);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      map: textures.concrete,
      color,
      roughness: 0.72,
      metalness: 0.1,
    });
    sharedConcreteMatCache.set(color, mat);
  }
  return mat;
}

/** Authentic 8-pointed Islamic star (Rub el Hizb) shape with semicircular lobes like Petronas Twin Towers */
function createPetronasStarShape(outerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  const points = 16;
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * Math.PI * 2;
    const isOuter = i % 2 === 0;
    const r = isOuter ? outerR : outerR * 0.84;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) {
      shape.moveTo(x, y);
    } else {
      const prevA = ((i - 1) / points) * Math.PI * 2;
      const midA = (prevA + a) * 0.5;
      const bulgeR = isOuter ? outerR * 0.91 : outerR * 0.99;
      shape.quadraticCurveTo(Math.cos(midA) * bulgeR, Math.sin(midA) * bulgeR, x, y);
    }
  }
  shape.closePath();
  return shape;
}

export function buildPetronasTowers(
  textures: ProceduralTexturePack,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const group = new THREE.Group();

  const facadeTex = textures.petronasFacade.clone();
  facadeTex.needsUpdate = true;
  facadeTex.repeat.set(0.06, 0.045);

  const emTex = textures.petronasEmissive.clone();
  emTex.needsUpdate = true;
  emTex.repeat.set(0.06, 0.045);

  const towerMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    emissive: new THREE.Color(0xccefff),
    emissiveMap: emTex,
    emissiveIntensity: 0.45,
    metalness: 0.72,
    roughness: 0.24,
  });
  emissiveMaterials.push(towerMat);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd6e0e6,
    metalness: 0.9,
    roughness: 0.18,
  });

  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });

  const buildSingleTower = (offsetX: number) => {
    const t = new THREE.Group();
    t.position.set(offsetX, 0, 0);

    // Tiered setbacks matching the iconic 88-storey silhouette
    const tiers = [
      { r: 10.2, h: 66, y: 0 },
      { r: 8.6, h: 20, y: 66 },
      { r: 6.7, h: 16, y: 86 },
      { r: 4.5, h: 11, y: 102 },
    ];

    tiers.forEach((tier) => {
      const shape = createPetronasStarShape(tier.r);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: tier.h,
        bevelEnabled: true,
        bevelThickness: 0.25,
        bevelSize: 0.18,
        bevelSegments: 2,
      });
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, towerMat);
      mesh.position.y = tier.y;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      t.add(mesh);

      // Stainless steel horizontal cornice ring at setback
      const ringGeo = new THREE.CylinderGeometry(tier.r * 1.01, tier.r * 1.01, 0.9, 16);
      const ring = new THREE.Mesh(ringGeo, steelMat);
      ring.position.y = tier.y + tier.h;
      t.add(ring);
    });

    // Tapered pinnacle cone & spire
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.6, 12, 16), steelMat);
    cone.position.y = 119;
    cone.castShadow = true;
    t.add(cone);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.95, 19, 12), steelMat);
    spire.position.y = 134.5;
    t.add(spire);

    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.22, 8, 24), steelMat);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 118;
    t.add(crownRing);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), beaconMat);
    beacon.position.y = 144.2;
    t.add(beacon);

    return t;
  };

  group.add(buildSingleTower(-19));
  group.add(buildSingleTower(19));

  // Iconic double-deck Skybridge + diagonal support legs
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(24, 3.8, 4.6), steelMat);
  bridge.position.set(0, 48, 0);
  bridge.castShadow = true;
  group.add(bridge);

  const bridgeGlassMat = new THREE.MeshStandardMaterial({
    color: 0x8cd5e8,
    emissive: 0x5ab2c9,
    emissiveIntensity: 0.7,
    metalness: 0.5,
    roughness: 0.12,
  });
  emissiveMaterials.push(bridgeGlassMat);

  const bridgeBand = new THREE.Mesh(new THREE.BoxGeometry(23.6, 1.5, 4.9), bridgeGlassMat);
  bridgeBand.position.set(0, 48.2, 0);
  group.add(bridgeBand);

  // Diagonal arch support struts beneath skybridge
  [-1, 1].forEach((side) => {
    const legGeo = new THREE.CylinderGeometry(0.55, 0.72, 18.5, 10);
    const leg = new THREE.Mesh(legGeo, steelMat);
    leg.position.set(side * 6.5, 39.2, 0);
    leg.rotation.z = side * 0.48;
    leg.castShadow = true;
    group.add(leg);
  });

  // Suria KLCC glass podium base
  const podium = new THREE.Mesh(new THREE.BoxGeometry(66, 9, 26), towerMat);
  podium.position.set(0, 4.5, 2);
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(44, 0.8, 12), steelMat);
  canopy.position.set(0, 5.2, 19);
  canopy.castShadow = true;
  group.add(canopy);

  // === FESTIVE CNY 2027 KLCC CELEBRATION: HUGE SKYBRIDGE & PLAZA LANTERNS ===
  // 5 HUGE ribbed silk lanterns hung directly underneath the iconic Skybridge!
  const skyLanternOffsets: Array<[number, number, number]> = [
    [0, 3.85, 6.2],    // Giant centerpiece hero lantern
    [-6.2, 2.35, 4.2],
    [6.2, 2.35, 4.2],
    [-10.4, 1.85, 3.4],
    [10.4, 1.85, 3.4],
  ];
  skyLanternOffsets.forEach(([lx, r, cable]) => {
    const mega = buildMegaLantern(r, cable);
    mega.position.set(lx, 46 - cable - r * 0.72, 0);
    group.add(mega);
  });

  // Two monumental giant lanterns hanging flanking the Suria KLCC entrance canopy
  [-17, 17].forEach((px) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.44, 15.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.45, roughness: 0.35 }),
    );
    post.position.set(px, 7.75, 22.5);
    group.add(post);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.35, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 }),
    );
    arm.position.set(px + (px < 0 ? 1.8 : -1.8), 15.3, 22.5);
    group.add(arm);

    const plazaLantern = buildMegaLantern(2.9, 1.6);
    plazaLantern.position.set(px + (px < 0 ? 3.2 : -3.2), 11.4, 22.5);
    group.add(plazaLantern);
  });

  // Festive red lantern rings wrapping the setbacks of BOTH Twin Towers!
  const miniRingGeo = new THREE.SphereGeometry(0.88, 8, 6);
  const miniRingMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff2211,
    emissiveIntensity: 1.25,
    roughness: 0.3,
  });
  [-19, 19].forEach((tx) => {
    [
      { y: 65.2, r: 10.6, count: 10 },
      { y: 85.2, r: 9.0, count: 8 },
    ].forEach(({ y, r, count }) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const ml = new THREE.Mesh(miniRingGeo, miniRingMat);
        ml.scale.set(1, 0.8, 1);
        ml.position.set(tx + Math.cos(a) * r, y, Math.sin(a) * r);
        group.add(ml);
      }
    });
  });

  // Huge glowing CNY 2027 LED screen across the Suria KLCC podium facade!
  const klccLedTex = buildCNYLedTexture('新年快乐', '恭喜发财', 'crimson');
  const klccLedMat = new THREE.MeshBasicMaterial({ map: klccLedTex });
  [-1, 1].forEach((side) => {
    const screen = new THREE.Mesh(new THREE.BoxGeometry(30, 8.2, 0.65), klccLedMat);
    screen.position.set(0, 12.6, side === 1 ? 15.6 : -11.6);
    if (side === -1) screen.rotation.y = Math.PI;
    group.add(screen);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(31.2, 9.2, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 }),
    );
    frame.position.set(0, 12.6, side === 1 ? 15.3 : -11.3);
    group.add(frame);
  });

  return group;
}

export function buildKLTower(
  textures: ProceduralTexturePack,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const group = new THREE.Group();

  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    color: 0xd9dce0,
    roughness: 0.62,
    metalness: 0.1,
  });

  const podMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8eb,
    metalness: 0.35,
    roughness: 0.32,
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a91,
    emissive: 0x8cdbff,
    emissiveIntensity: 0.7,
    metalness: 0.8,
    roughness: 0.12,
  });
  emissiveMaterials.push(glassMat);

  // Compact Bukit Nanas Forest Reserve terraced hill strictly inside its 42m×42m block (zero overlap onto roads!)
  const hillMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    roughness: 0.9,
    metalness: 0.0,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    color: 0xbac0c7,
    roughness: 0.72,
    metalness: 0.08,
  });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(40, 1.4, 40), wallMat);
  plinth.position.y = 0.7;
  plinth.receiveShadow = true;
  group.add(plinth);

  const terraceGrass = new THREE.Mesh(new THREE.BoxGeometry(38.4, 0.35, 38.4), hillMat);
  terraceGrass.position.y = 1.45;
  terraceGrass.receiveShadow = true;
  group.add(terraceGrass);

  const hill = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 17.8, 9.2, 24), hillMat);
  hill.position.y = 6.0;
  hill.receiveShadow = true;
  group.add(hill);

  const summitPad = new THREE.Mesh(new THREE.CylinderGeometry(10.6, 11.2, 1.2, 20), concreteMat);
  summitPad.position.y = 11.0;
  group.add(summitPad);

  // Lush KL Forest Eco Park canopy trees ringing the terraced block strictly inside the retaining wall
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a3e, roughness: 0.85 });
  const treeCoords: Array<[number, number]> = [
    [-15.5, -15.5], [15.5, -15.5], [-15.5, 15.5], [15.5, 15.5],
    [-16.2, 0], [16.2, 0], [0, -16.2], [0, 16.2],
  ];
  treeCoords.forEach(([tx, tz]) => {
    const tTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 3.2, 6), trunkMat);
    tTrunk.position.set(tx, 3.0, tz);
    group.add(tTrunk);
    const tCrown = new THREE.Mesh(new THREE.SphereGeometry(2.35, 8, 6), leafMat);
    tCrown.position.set(tx, 5.2, tz);
    tCrown.scale.set(1.15, 0.82, 1.15);
    group.add(tCrown);
  });

  // Fluted tower shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 5.8, 76, 16), concreteMat);
  shaft.position.y = 48;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  // Vertical structural ribs
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.9, 72, 1.3), podMat);
    rib.position.set(Math.cos(a) * 4.4, 46, Math.sin(a) * 4.4);
    rib.rotation.y = -a;
    group.add(rib);
  }

  // Observation Pod (Multi-tiered chamfered saucer)
  const podLower = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 4.2, 6.2, 20), podMat);
  podLower.position.y = 84;
  podLower.castShadow = true;
  group.add(podLower);

  const podGlass = new THREE.Mesh(new THREE.CylinderGeometry(12.4, 11.5, 4.4, 20), glassMat);
  podGlass.position.y = 89.2;
  group.add(podGlass);

  const podUpper = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 12.6, 3.6, 20), podMat);
  podUpper.position.y = 93.2;
  podUpper.castShadow = true;
  group.add(podUpper);

  const skyDeck = new THREE.Mesh(new THREE.CylinderGeometry(10.6, 9.6, 1.4, 20), glassMat);
  skyDeck.position.y = 95.6;
  group.add(skyDeck);

  // Slender communications mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 1.8, 34, 12), podMat);
  mast.position.y = 113;
  group.add(mast);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
  beacon.position.y = 130.3;
  group.add(beacon);

  return group;
}

export function buildDestructibleBuilding(
  def: BuildingDef,
  textures: ProceduralTexturePack,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): DestructibleBuildingRig {
  const root = new THREE.Group();
  root.position.set(def.x, 0, def.z);

  const intactGroup = new THREE.Group();
  const facadeMats: THREE.MeshStandardMaterial[] = [];

  const getStyleTex = () => {
    switch (def.style) {
      case 'glass_teal':
        return { map: textures.glassTeal, em: textures.glassTealEmissive, metal: 0.72, rough: 0.2, emColor: 0xffe4b3 };
      case 'glass_bronze':
        return { map: textures.glassBronze, em: textures.glassBronzeEmissive, metal: 0.68, rough: 0.24, emColor: 0xffcf94 };
      case 'glass_blue':
        return { map: textures.glassBlue, em: textures.glassBlueEmissive, metal: 0.75, rough: 0.18, emColor: 0xd4ebff };
      case 'mall':
        return { map: textures.mallFacade, em: null, metal: 0.2, rough: 0.55, emColor: 0xffe0a8 };
      case 'shophouse':
        return { map: textures.shophouseFacade, em: null, metal: 0.05, rough: 0.78, emColor: 0xffd599 };
      default:
        return { map: textures.glassTeal, em: textures.glassTealEmissive, metal: 0.58, rough: 0.3, emColor: 0xfff0cc };
    }
  };

  const st = getStyleTex();
  const rx = Math.max(1, Math.round(def.w / 14));
  const ry = Math.max(1, Math.round(def.h / 18));
  const isStaticInfill = !def.destructible;

  let bodyMat: THREE.MeshStandardMaterial | undefined;
  if (isStaticInfill) {
    let packCache = sharedStaticBodyMatCache.get(textures);
    if (!packCache) {
      packCache = new Map();
      sharedStaticBodyMatCache.set(textures, packCache);
    }
    const matKey = `${def.style}_${rx}_${ry}_${def.baseColor}`;
    bodyMat = packCache.get(matKey);
    if (!bodyMat) {
      const sideMap = st.map.clone();
      sideMap.needsUpdate = true;
      sideMap.repeat.set(rx, ry);
      let sideEm: THREE.CanvasTexture | undefined;
      if (st.em) {
        sideEm = st.em.clone();
        sideEm.needsUpdate = true;
        sideEm.repeat.copy(sideMap.repeat);
      }
      bodyMat = new THREE.MeshStandardMaterial({
        map: sideMap,
        emissive: new THREE.Color(st.emColor),
        ...(sideEm ? { emissiveMap: sideEm } : {}),
        emissiveIntensity: st.em ? 0.32 : 0.0,
        color: def.baseColor,
        metalness: st.metal,
        roughness: st.rough,
      });
      packCache.set(matKey, bodyMat);
      if (st.em) emissiveMaterials.push(bodyMat);
    }
  } else {
    const sideMap = st.map.clone();
    sideMap.needsUpdate = true;
    sideMap.repeat.set(rx, ry);

    let sideEm: THREE.CanvasTexture | undefined;
    if (st.em) {
      sideEm = st.em.clone();
      sideEm.needsUpdate = true;
      sideEm.repeat.copy(sideMap.repeat);
    }

    bodyMat = new THREE.MeshStandardMaterial({
      map: sideMap,
      emissive: new THREE.Color(st.emColor),
      ...(sideEm ? { emissiveMap: sideEm } : {}),
      emissiveIntensity: st.em ? 0.32 : 0.0,
      color: def.baseColor,
      metalness: st.metal,
      roughness: st.rough,
    });
    if (st.em) emissiveMaterials.push(bodyMat);
  }
  facadeMats.push(bodyMat);

  const concreteMat = getSharedConcreteMat(textures, def.accentColor);

  // Main tower volume (hero/central buildings cast shadows; distant/infill stay fast)
  const mainH = def.h;
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(def.w, mainH, def.d), bodyMat);
  mainBody.position.y = mainH * 0.5;
  mainBody.castShadow = !isStaticInfill;
  mainBody.receiveShadow = !isStaticInfill;
  intactGroup.add(mainBody);

  // Ground-floor podium / recessed canopy & corner pilasters (only on hero/destructible buildings for crisp FPS!)
  const podiumH = Math.min(4.8, mainH * 0.25);
  if (!isStaticInfill) {
    const podium = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.9, 0.55, def.d + 0.9), concreteMat);
    podium.position.y = podiumH;
    podium.receiveShadow = true;
    intactGroup.add(podium);

    const pilasterGeo = new THREE.BoxGeometry(0.95, mainH + 0.4, 0.95);
    [
      [-def.w * 0.5, -def.d * 0.5],
      [def.w * 0.5, -def.d * 0.5],
      [-def.w * 0.5, def.d * 0.5],
      [def.w * 0.5, def.d * 0.5],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(pilasterGeo, concreteMat);
      p.position.set(px, mainH * 0.5, pz);
      intactGroup.add(p);
    });
  }

  // Roof parapet & stepped crown
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.8, 1.1, def.d + 0.8), concreteMat);
  parapet.position.y = mainH + 0.55;
  intactGroup.add(parapet);

  if (mainH > (isStaticInfill ? 26 : 22)) {
    // Upper architectural setback crown for tall buildings
    const crown = new THREE.Mesh(new THREE.BoxGeometry(def.w * 0.68, mainH * 0.16, def.d * 0.68), bodyMat);
    crown.position.y = mainH + mainH * 0.08 + 0.8;
    intactGroup.add(crown);

    if (!isStaticInfill || mainH > 42) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 7, 6), concreteMat);
      spire.position.y = mainH + mainH * 0.16 + 4.3;
      intactGroup.add(spire);
    }
  } else if (!isStaticInfill) {
    // Rooftop HVAC units (hero/destructible buildings only)
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(def.w * 0.25, 1.6, def.d * 0.22), concreteMat);
    hvac.position.set(def.w * 0.18, mainH + 1.8, -def.d * 0.15);
    intactGroup.add(hvac);
  }

  // Shopfront / Kuala Lumpur illuminated signage
  if (def.signText) {
    const signColor = def.signColor || '#991b1b';
    const signKey = `${def.signText}|${signColor}`;
    let signMat = sharedStaticSignMatCache.get(signKey);
    if (!signMat) {
      const signTex = makeSignTexture(def.signText, signColor);
      signMat = new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: signTex,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      });
      sharedStaticSignMatCache.set(signKey, signMat);
      emissiveMaterials.push(signMat);
    }
    const signW = Math.min(def.w * 0.78, 14);
    const signMesh = new THREE.Mesh(new THREE.BoxGeometry(signW, 2.2, 0.45), signMat);
    signMesh.position.set(0, podiumH + 1.7, def.d * 0.5 + 0.25);
    intactGroup.add(signMesh);

    const signBack = new THREE.Mesh(new THREE.BoxGeometry(signW, 2.2, 0.45), signMat);
    signBack.position.set(0, podiumH + 1.7, -def.d * 0.5 - 0.25);
    signBack.rotation.y = Math.PI;
    intactGroup.add(signBack);
  }

  // Collapsed rubble mound (only generated for destructible buildings)
  const rubbleGroup = new THREE.Group();
  rubbleGroup.visible = false;
  if (!isStaticInfill) {
    const rubbleMat = new THREE.MeshStandardMaterial({
      map: textures.rubble,
      color: 0x524e4a,
      roughness: 0.96,
      metalness: 0.05,
    });
    const rebarMat = new THREE.MeshStandardMaterial({
      color: 0x6b3e2e,
      roughness: 0.85,
      metalness: 0.65,
    });

    // Stepped jagged concrete collapse slabs
    const chunkCount = 12;
    for (let i = 0; i < chunkCount; i++) {
      const cw = def.w * (0.28 + Math.random() * 0.36);
      const cd = def.d * (0.28 + Math.random() * 0.36);
      const ch = 1.4 + Math.random() * Math.min(4.8, mainH * 0.14);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), rubbleMat);
      slab.position.set(
        (Math.random() - 0.5) * def.w * 0.68,
        ch * 0.4,
        (Math.random() - 0.5) * def.d * 0.68,
      );
      slab.rotation.set(
        (Math.random() - 0.5) * 0.45,
        Math.random() * Math.PI,
        (Math.random() - 0.5) * 0.45,
      );
      slab.castShadow = true;
      slab.receiveShadow = true;
      rubbleGroup.add(slab);
    }
    // Exposed twisted rebar rods
    for (let i = 0; i < 6; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.5, 6), rebarMat);
      bar.position.set((Math.random() - 0.5) * def.w * 0.5, 2.2, (Math.random() - 0.5) * def.d * 0.5);
      bar.rotation.set((Math.random() - 0.5) * 0.9, 0, (Math.random() - 0.5) * 0.9);
      rubbleGroup.add(bar);
    }
  }

  root.add(intactGroup);
  root.add(rubbleGroup);

  return {
    def,
    root,
    intactGroup,
    rubbleGroup,
    facadeMats,
    hp: def.maxHp,
    state: 'intact',
    collapseProgress: 0,
    tiltDirX: (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.6),
    tiltDirZ: (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.6),
    baseY: 0,
  };
}

let cachedGaugeTex: THREE.CanvasTexture | null = null;
let cachedNavTex: THREE.CanvasTexture | null = null;

function getGaugeClusterTexture(): THREE.CanvasTexture {
  if (cachedGaugeTex) return cachedGaugeTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 0, 512, 160);

  // Subtle top accent line
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#38bdf8');
  grad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 4);

  // Left tachometer dial
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(106, 92, 48, Math.PI * 0.78, Math.PI * 2.22);
  ctx.stroke();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(106, 92, 48, Math.PI * 0.78, Math.PI * 1.55);
  ctx.stroke();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(106, 92, 48, Math.PI * 1.98, Math.PI * 2.22);
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('RPM', 106, 100);

  // Center gear + KL status
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 44px sans-serif';
  ctx.fillText('D', 256, 90);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('KL SPORT', 256, 122);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(216, 134, 80, 5);

  // Right speedometer dial
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(406, 92, 48, Math.PI * 0.78, Math.PI * 2.22);
  ctx.stroke();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(406, 92, 48, Math.PI * 0.78, Math.PI * 1.38);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px monospace';
  ctx.fillText('KM/H', 406, 100);

  cachedGaugeTex = new THREE.CanvasTexture(c);
  cachedGaugeTex.colorSpace = THREE.SRGBColorSpace;
  cachedGaugeTex.needsUpdate = true;
  return cachedGaugeTex;
}

function getInfotainmentTexture(): THREE.CanvasTexture {
  if (cachedNavTex) return cachedNavTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c1522';
  ctx.fillRect(0, 0, 256, 160);

  // Mini KL map grid on infotainment display
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 3;
  for (let i = 20; i < 256; i += 36) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  for (let j = 20; j < 128; j += 28) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(256, j);
    ctx.stroke();
  }
  // Route line
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 118);
  ctx.lineTo(128, 72);
  ctx.lineTo(192, 34);
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(192, 34, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(42, 118, 4, 0, Math.PI * 2);
  ctx.fill();

  // Bottom touch dock
  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 126, 256, 34);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NAV  ·  KLCC  ·  MEDIA  ·  22°C', 128, 148);

  cachedNavTex = new THREE.CanvasTexture(c);
  cachedNavTex.colorSpace = THREE.SRGBColorSpace;
  cachedNavTex.needsUpdate = true;
  return cachedNavTex;
}

interface VehicleDims {
  width: number;
  length: number;
  beltY: number;
  roofY: number;
  hoodZ: number;
  hoodLen: number;
  cabinFrontZ: number;
  cabinRearZ: number;
  trunkZ: number;
  wheelBaseZ: number;
  wheelRadius: number;
  wheelOffsetX: number;
  lowerShape: THREE.Shape;
  seatColor: number;
  accentColor: number;
}

function createVehicleSpec(type: VehicleType): VehicleDims {
  const s = new THREE.Shape();
  // Profile coordinates: x = Z along vehicle (+front, -rear), y = height from ground (lower sculpted body only so glass greenhouse shows interior!)
  if (type === 'myvi') {
    // Perodua Myvi Gen 3 / Toyota GR Yaris inspired hot hatch (hollow cabin tub!)
    s.moveTo(-1.86, 0.34);
    s.lineTo(1.88, 0.34);
    s.quadraticCurveTo(2.08, 0.56, 1.98, 0.84);
    s.lineTo(1.22, 0.98);
    s.lineTo(1.06, 0.98);
    s.lineTo(1.02, 0.44);
    s.lineTo(-1.42, 0.44);
    s.lineTo(-1.48, 0.99);
    s.lineTo(-1.66, 0.99);
    s.quadraticCurveTo(-1.94, 0.84, -1.86, 0.34);
    s.closePath();
    return {
      width: 1.78,
      length: 3.98,
      beltY: 0.98,
      roofY: 1.54,
      hoodZ: 1.52,
      hoodLen: 0.88,
      cabinFrontZ: 1.02,
      cabinRearZ: -1.48,
      trunkZ: -1.66,
      wheelBaseZ: 1.28,
      wheelRadius: 0.34,
      wheelOffsetX: 0.89,
      lowerShape: s,
      seatColor: 0x2a2f3a,
      accentColor: 0xef4444,
    };
  }
  if (type === 'coupe') {
    // Porsche 911 GT3 / Nissan GT-R inspired low-slung supercar (hollow cabin tub!)
    s.moveTo(-2.24, 0.27);
    s.lineTo(2.26, 0.26);
    s.quadraticCurveTo(2.48, 0.44, 2.34, 0.68);
    s.lineTo(1.06, 0.84);
    s.lineTo(0.98, 0.84);
    s.lineTo(0.94, 0.34);
    s.lineTo(-1.12, 0.34);
    s.lineTo(-1.18, 0.86);
    s.lineTo(-1.72, 0.86);
    s.quadraticCurveTo(-2.34, 0.82, -2.28, 0.42);
    s.closePath();
    return {
      width: 2.02,
      length: 4.74,
      beltY: 0.84,
      roofY: 1.27,
      hoodZ: 1.62,
      hoodLen: 1.32,
      cabinFrontZ: 0.94,
      cabinRearZ: -1.16,
      trunkZ: -1.78,
      wheelBaseZ: 1.48,
      wheelRadius: 0.36,
      wheelOffsetX: 1.0,
      lowerShape: s,
      seatColor: 0x1c1c22,
      accentColor: 0xf59e0b,
    };
  }
  if (type === 'bus') {
    // Rapid KL Scania / Enviro modern low-floor city transit coach (hollow passenger cabin!)
    s.moveTo(-4.4, 0.38);
    s.lineTo(4.46, 0.38);
    s.quadraticCurveTo(4.64, 0.8, 4.54, 1.42);
    s.lineTo(4.24, 1.42);
    s.lineTo(4.18, 0.84);
    s.lineTo(-4.18, 0.84);
    s.lineTo(-4.24, 1.42);
    s.lineTo(-4.46, 1.42);
    s.quadraticCurveTo(-4.58, 0.85, -4.4, 0.38);
    s.closePath();
    return {
      width: 2.44,
      length: 9.0,
      beltY: 1.42,
      roofY: 3.04,
      hoodZ: 4.18,
      hoodLen: 0.72,
      cabinFrontZ: 4.42,
      cabinRearZ: -4.25,
      trunkZ: -4.3,
      wheelBaseZ: 2.86,
      wheelRadius: 0.48,
      wheelOffsetX: 1.2,
      lowerShape: s,
      seatColor: 0x1e3a8a,
      accentColor: 0xdc2626,
    };
  }
  // sedan (Proton S70 / Civic FE / BMW 3), taxi (Camry XV70 Hybrid), police (PDRM Civic Type R)
  s.moveTo(-2.22, 0.32);
  s.lineTo(2.26, 0.32);
  s.quadraticCurveTo(2.46, 0.54, 2.28, 0.82);
  s.lineTo(1.16, 0.94);
  s.lineTo(1.06, 0.94);
  s.lineTo(1.02, 0.42);
  s.lineTo(-1.12, 0.42);
  s.lineTo(-1.18, 0.95);
  s.lineTo(-1.66, 0.95);
  s.quadraticCurveTo(-2.28, 0.9, -2.26, 0.56);
  s.closePath();
  return {
    width: 1.9,
    length: 4.68,
    beltY: 0.94,
    roofY: 1.46,
    hoodZ: 1.66,
    hoodLen: 1.18,
    cabinFrontZ: 1.02,
    cabinRearZ: -1.16,
    trunkZ: -1.78,
    wheelBaseZ: 1.48,
    wheelRadius: 0.36,
    wheelOffsetX: 0.94,
    lowerShape: s,
    seatColor: type === 'taxi' ? 0x3b2f2a : type === 'police' ? 0x1e2530 : 0x262b35,
    accentColor: type === 'police' ? 0x3b82f6 : type === 'taxi' ? 0xfbbf24 : 0x38bdf8,
  };
}

function registerDeformable(list: DeformableMesh[], mesh: THREE.Mesh, maxDent = 0.55): void {
  const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!posAttr) return;
  list.push({
    mesh,
    basePos: new Float32Array(posAttr.array as Float32Array),
    maxDent,
  });
}

/**
 * Real-time softbody vertex deformation for vehicle chassis, hood, roof, bumpers & glass.
 * Shifts vertices inside the impact sphere inward toward the frame with realistic sheet-metal
 * buckling ripples and updates normals so clearcoat reflections visibly warp across dents.
 */
export function applyVehicleSoftbodyDeform(
  rig: VehicleRig,
  localX: number,
  localY: number,
  localZ: number,
  strength: number,
  radius = 1.65,
): void {
  const hitVec = new THREE.Vector3(localX, localY, localZ);
  const clampedStrength = Math.min(0.68, Math.max(0.08, strength));

  for (const dm of rig.deformMeshes) {
    const geo = dm.mesh.geometry as THREE.BufferGeometry;
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (!posAttr) continue;

    // Transform impact point into this mesh's local space (accounting for bumper parent groups!)
    const offset = dm.mesh.position.clone();
    if (dm.mesh.parent && dm.mesh.parent !== rig.bodyGroup) {
      offset.add(dm.mesh.parent.position);
    }
    const meshHit = hitVec.clone().sub(offset);
    const arr = posAttr.array as Float32Array;
    const base = dm.basePos;
    let dirty = false;

    for (let i = 0; i < posAttr.count; i++) {
      const ix = i * 3;
      const vx = arr[ix];
      const vy = arr[ix + 1];
      const vz = arr[ix + 2];

      const dx = vx - meshHit.x;
      const dy = vy - meshHit.y;
      const dz = vz - meshHit.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > radius) continue;

      const falloff = (1 - dist / radius) ** 1.7;
      // Push vertex inward toward vehicle centerline + deterministic sheet-metal crease ripple
      const bx = base[ix];
      const by = base[ix + 1];
      const bz = base[ix + 2];
      const wrinkle = Math.sin(bx * 11.3 + bz * 9.7 + by * 6.1) * 0.08 * falloff;

      const lenCenter = Math.hypot(vx, vz * 0.35) || 1;
      const pushX = -(vx / lenCenter) * clampedStrength * falloff * 0.55;
      const pushZ = -(vz >= 0 ? 1 : -1) * clampedStrength * falloff * (Math.abs(localZ) > 0.8 ? 0.95 : 0.32);
      const pushY = (by > 0.7 ? 0.24 : -0.08) * clampedStrength * falloff + wrinkle;

      let nx = vx + pushX + (Math.sin(bz * 7.2) * 0.05 * falloff);
      let ny = vy + pushY;
      let nz = vz + pushZ;

      // Clamp total deformation relative to original rest pose so car never turns inside-out
      const tdx = nx - bx;
      const tdy = ny - by;
      const tdz = nz - bz;
      const totalDist = Math.hypot(tdx, tdy, tdz);
      if (totalDist > dm.maxDent) {
        const s = dm.maxDent / totalDist;
        nx = bx + tdx * s;
        ny = by + tdy * s;
        nz = bz + tdz * s;
      }

      arr[ix] = nx;
      arr[ix + 1] = ny;
      arr[ix + 2] = nz;
      dirty = true;
    }

    if (dirty) {
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }
  }

  // Visibly bend/tilt hood & bumpers on hard impacts
  if (localZ > 0.55) {
    if (rig.hoodPanel) {
      rig.hoodPanel.rotation.x -= Math.min(0.26, clampedStrength * 0.28);
      rig.hoodPanel.position.y += Math.min(0.11, clampedStrength * 0.12);
    }
    if (rig.frontBumper) {
      rig.frontBumper.position.z -= Math.min(0.22, clampedStrength * 0.22);
      rig.frontBumper.rotation.y += (localX >= 0 ? -1 : 1) * Math.min(0.14, clampedStrength * 0.16);
      rig.frontBumper.rotation.z += (localX >= 0 ? 1 : -1) * Math.min(0.08, clampedStrength * 0.08);
    }
  } else if (localZ < -0.55 && rig.rearBumper) {
    rig.rearBumper.position.z += Math.min(0.22, clampedStrength * 0.22);
    rig.rearBumper.rotation.y += (localX >= 0 ? 1 : -1) * Math.min(0.14, clampedStrength * 0.16);
  }
}

/** Smoothly restores all deformed softbody vertices, hood, bumpers & headlights back to showroom condition */
export function repairVehicleBody(rig: VehicleRig): void {
  for (const dm of rig.deformMeshes) {
    const geo = dm.mesh.geometry as THREE.BufferGeometry;
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (!posAttr) continue;
    (posAttr.array as Float32Array).set(dm.basePos);
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
  if (rig.hoodPanel) {
    rig.hoodPanel.position.y = rig.hoodRestY;
    rig.hoodPanel.rotation.x = rig.hoodRestRotX;
  }
  if (rig.frontBumper) {
    rig.frontBumper.position.z = rig.frontBumperRestZ;
    rig.frontBumper.rotation.set(0, 0, 0);
  }
  if (rig.rearBumper) {
    rig.rearBumper.position.z = rig.rearBumperRestZ;
    rig.rearBumper.rotation.set(0, 0, 0);
  }
  rig.headlights.forEach((hl) => {
    const mat = hl.material as THREE.MeshStandardMaterial;
    mat.color.setHex(0xffffff);
    mat.emissiveIntensity = 1.35;
  });
}

/**
 * Malaysian Long-Distance Express Coach (Aeroline / Transnasional / KKKL high-deck touring coach).
 * Triple axles (front steer + rear tandem), tinted panoramic windows, luggage bays, roof AC pods & LED destination board.
 */
function buildExpressCoachModel(colorHex: number): VehicleRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const width = 2.52;
  const length = 11.8;
  const halfW = width * 0.5;
  const halfL = length * 0.5;
  const wheelR = 0.5;
  const deformMeshes: DeformableMesh[] = [];

  const accentPalette = [0xb91c1c, 0x0f3b8c, 0x047857, 0xd97706, 0x6d28d9];
  const liveryColor = colorHex && colorHex !== 0xf8fafc ? colorHex : accentPalette[Math.floor(Math.random() * accentPalette.length)];
  const paintMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, metalness: 0.35, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.08 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: liveryColor, roughness: 0.28, metalness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.6, metalness: 0.4 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ea, metalness: 0.94, roughness: 0.14 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1724,
    metalness: 0.35,
    roughness: 0.05,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Lower luggage deck hull
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(width, 1.38, length - 0.35, 1, 1, 4), paintMat);
  lowerBody.position.set(0, 1.18, 0);
  bodyGroup.add(lowerBody);
  registerDeformable(deformMeshes, lowerBody, 0.45);

  // Upper roof cap & front/rear touring pillars
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.24, length - 0.5), paintMat);
  roof.position.set(0, 3.55, -0.05);
  bodyGroup.add(roof);

  // Curved aerodynamic front nose brow + rear wall
  const frontMask = new THREE.Mesh(new THREE.BoxGeometry(width, 1.56, 0.46), stripeMat);
  frontMask.position.set(0, 1.16, halfL - 0.18);
  bodyGroup.add(frontMask);
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(width, 2.95, 0.36), paintMat);
  rearWall.position.set(0, 2.02, -halfL + 0.16);
  bodyGroup.add(rearWall);

  // Express livery sweeps, luggage bay doors & chrome latches along both sides
  [-1, 1].forEach((side) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, length - 0.6), stripeMat);
    band.position.set(side * (halfW + 0.015), 1.34, 0);
    bodyGroup.add(band);

    const goldLine = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, length - 0.9), goldMat);
    goldLine.position.set(side * (halfW + 0.02), 1.06, 0);
    bodyGroup.add(goldLine);

    // 4 under-floor luggage bay panels
    for (let b = 0; b < 4; b++) {
      const bz = -2.0 + b * 1.48;
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.18), chromeMat);
      latch.position.set(side * (halfW + 0.025), 0.72, bz);
      bodyGroup.add(latch);
    }

    // Wrap-around dark tinted panoramic upper coach windows
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(length - 0.9, 1.42), glassMat);
    sideGlass.position.set(side * (halfW - 0.01), 2.66, 0.08);
    sideGlass.rotation.y = side * (Math.PI / 2);
    bodyGroup.add(sideGlass);

    // Sleek window mullions
    for (let m = 0; m < 6; m++) {
      const mz = -4.2 + m * 1.68;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.56, 0.12), trimMat);
      post.position.set(side * (halfW - 0.02), 2.66, mz);
      bodyGroup.add(post);
    }

    // Long coach-style wing mirrors protruding ahead of windshield
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.07), trimMat);
    mirrorArm.position.set(side * (halfW + 0.12), 2.52, halfL + 0.05);
    bodyGroup.add(mirrorArm);
    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.14), trimMat);
    mirrorHead.position.set(side * (halfW + 0.24), 2.34, halfL + 0.08);
    bodyGroup.add(mirrorHead);
  });

  // Tall wrap-around front windshield + glowing destination matrix ("KL → PENANG")
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.12, 1.52), glassMat);
  windshield.position.set(0, 2.62, halfL - 0.01);
  bodyGroup.add(windshield);

  const destTex = makeSignTexture('KL → PENANG · EXPRESS', '#09111f', '#fbbf24');
  const dest = new THREE.Mesh(
    new THREE.BoxGeometry(1.92, 0.34, 0.1),
    new THREE.MeshStandardMaterial({
      map: destTex,
      emissive: new THREE.Color(0xffb703),
      emissiveMap: destTex,
      emissiveIntensity: 0.95,
    }),
  );
  dest.position.set(0, 3.24, halfL - 0.02);
  bodyGroup.add(dest);

  const sideBrandTex = makeSignTexture('EXPRESS COACH', '#ffffff', '#b91c1c');
  const sideBrandMat = new THREE.MeshStandardMaterial({ map: sideBrandTex, roughness: 0.32 });
  [-1, 1].forEach((side) => {
    const brand = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.46), sideBrandMat);
    brand.position.set(side * (halfW + 0.05), 1.48, 0.4);
    brand.rotation.y = side * (Math.PI / 2);
    bodyGroup.add(brand);
  });

  // Dual roof AC pods + aerodynamic nose cap
  [-2.2, 1.6].forEach((az) => {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.28, 2.2), paintMat);
    ac.position.set(0, 3.78, az);
    bodyGroup.add(ac);
  });

  // Realistic driver cockpit
  const { steeringWheel } = buildRealisticInteriorCabin({
    target: bodyGroup,
    width: width * 0.9,
    cabinFrontZ: halfL - 0.35,
    cabinRearZ: halfL - 2.6,
    floorY: 1.42,
    dashY: 1.98,
    dashZ: halfL - 0.82,
    roofY: 3.38,
    wsTopZ: halfL - 0.18,
    driverX: -0.68,
    seatHex: 0x1e293b,
    accentHex: liveryColor,
    isBus: true,
    hasRearBench: false,
    chromeMat,
    pianoMat: trimMat,
  });
  const driverEyeLocal = new THREE.Vector3(-0.68, 2.52, halfL - 1.56);

  // Swept front headlights, turn signals, rear taillights & bumpers
  const frontBumper = new THREE.Group();
  frontBumper.position.set(0, 0.72, halfL - 0.06);
  frontBumper.add(new THREE.Mesh(new THREE.BoxGeometry(width, 0.48, 0.26), trimMat));
  bodyGroup.add(frontBumper);
  const rearBumper = new THREE.Group();
  rearBumper.position.set(0, 0.72, -halfL + 0.06);
  rearBumper.add(new THREE.Mesh(new THREE.BoxGeometry(width, 0.48, 0.24), trimMat));
  bodyGroup.add(rearBumper);

  const headlights: THREE.Mesh[] = [];
  const taillights: THREE.Mesh[] = [];
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff8e1, emissive: 0xfff4d0, emissiveIntensity: 1.6 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.7 });
  const leftSigMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.04 });
  const rightSigMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.04 });
  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.08), headMat.clone());
    hl.position.set(side * 0.88, 0.96, halfL + 0.06);
    bodyGroup.add(hl);
    headlights.push(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.08), tailMat.clone());
    tl.position.set(side * 0.92, 1.04, -halfL - 0.02);
    bodyGroup.add(tl);
    taillights.push(tl);
    const sig = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), side < 0 ? leftSigMat : rightSigMat);
    sig.position.set(side * 1.12, 0.96, halfL + 0.06);
    bodyGroup.add(sig);
  });

  // 6 heavy coach wheels (front steer axle FIRST so engine steering turns k < 2!)
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x131519, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 });
  const wheels: THREE.Object3D[] = [];
  const axles = [3.65, -2.25, -3.55];
  axles.forEach((az) => {
    [-halfW + 0.08, halfW - 0.08].forEach((wx) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wheelR, az);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.36, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      wg.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, 0.39, 10), rimMat);
      rim.rotation.z = Math.PI / 2;
      wg.add(rim);
      group.add(wg);
      wheels.push(wg);
    });
  });

  const underglowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 });
  const underglowMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), underglowMat);
  underglowMesh.rotation.x = -Math.PI / 2;
  underglowMesh.visible = false;
  group.add(underglowMesh);
  const lipSpoiler = new THREE.Group();
  const gtSpoiler = new THREE.Group();
  const hoodPanel = new THREE.Group();

  return {
    group,
    bodyGroup,
    wheels,
    headlights,
    taillights,
    lightbarRed: undefined,
    lightbarBlue: undefined,
    paintMat,
    glassMat,
    rimMat,
    leftSigMat,
    rightSigMat,
    underglowMat,
    underglowMesh,
    lipSpoiler,
    gtSpoiler,
    steeringWheel,
    driverEyeLocal,
    hoodPanel,
    hoodRestY: 0,
    hoodRestRotX: 0,
    frontBumper,
    frontBumperRestZ: halfL - 0.06,
    rearBumper,
    rearBumperRestZ: -halfL + 0.06,
    defaultPaintHex: liveryColor,
    deformMeshes,
    width,
    length,
  };
}

/**
 * Heavy-Duty Semi Truck / Prime Mover + 40ft Shipping Container Trailer (Volvo FH / Scania R style).
 * 10 wheels across 5 axles (front steer first), chrome exhaust stacks, fuel tanks & corrugated container!
 */
function buildSemiTruckModel(colorHex: number): VehicleRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const width = 2.56;
  const length = 13.8;
  const halfW = width * 0.5;
  const wheelR = 0.52;
  const deformMeshes: DeformableMesh[] = [];

  const containerColors = [0x0f766e, 0x1d4ed8, 0xd97706, 0xb91c1c, 0x334155, 0x15803d];
  const containerHex = containerColors[Math.floor(Math.random() * containerColors.length)];
  const cabMat = new THREE.MeshPhysicalMaterial({ color: colorHex, metalness: 0.55, roughness: 0.24, clearcoat: 0.9 });
  const containerMat = new THREE.MeshStandardMaterial({ color: containerHex, roughness: 0.52, metalness: 0.28 });
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.72, metalness: 0.45 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.14 });
  const hazardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.35, roughness: 0.45 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1724,
    metalness: 0.3,
    roughness: 0.05,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Heavy steel chassis rail spanning tractor + trailer
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, length - 0.8), chassisMat);
  rail.position.set(0, 0.96, 0.05);
  bodyGroup.add(rail);

  // Flat-nose High-Roof Sleeper Tractor Cab (front: z = +4.15 .. +6.75)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 2.38, 2.48), cabMat);
  cab.position.set(0, 2.28, 5.42);
  bodyGroup.add(cab);
  registerDeformable(deformMeshes, cab, 0.4);

  // Aero roof wind deflector fairing leading smoothly into container height
  const fairing = new THREE.Mesh(new THREE.BoxGeometry(width - 0.16, 0.52, 1.55), cabMat);
  fairing.position.set(0, 3.68, 5.05);
  fairing.rotation.x = 0.26;
  bodyGroup.add(fairing);

  // Massive chrome louvered front grille + sun visor + twin roof amber beacons
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.12, 0.12), chromeMat);
  grille.position.set(0, 1.66, 6.68);
  bodyGroup.add(grille);
  const grilleInner = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.96, 0.13), chassisMat);
  grilleInner.position.set(0, 1.66, 6.69);
  bodyGroup.add(grilleInner);
  for (let s = 0; s < 4; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.07, 0.14), chromeMat);
    slat.position.set(0, 1.32 + s * 0.22, 6.7);
    bodyGroup.add(slat);
  }
  const visor = new THREE.Mesh(new THREE.BoxGeometry(width - 0.06, 0.18, 0.34), chassisMat);
  visor.position.set(0, 3.22, 6.66);
  bodyGroup.add(visor);
  [-0.85, 0.85].forEach((bx) => {
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 8), hazardMat);
    beacon.position.set(bx, 3.55, 6.18);
    bodyGroup.add(beacon);
  });

  // Tall cab windshield + side cab windows + mirrors
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.24, 1.02), glassMat);
  windshield.position.set(0, 2.66, 6.67);
  bodyGroup.add(windshield);
  [-1, 1].forEach((side) => {
    const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.86), glassMat);
    sideWin.position.set(side * (halfW - 0.03), 2.66, 5.95);
    sideWin.rotation.y = side * (Math.PI / 2);
    bodyGroup.add(sideWin);

    // Tall vertical chrome exhaust stack behind cab
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.55, 8), chromeMat);
    stack.position.set(side * (halfW - 0.18), 2.72, 4.02);
    bodyGroup.add(stack);

    // Side diesel fuel tanks
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.38, 12), chromeMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(side * 0.92, 0.86, 3.65);
    bodyGroup.add(tank);

    // Wide truck wing mirrors
    const mArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.07), chassisMat);
    mArm.position.set(side * (halfW + 0.12), 2.65, 6.52);
    bodyGroup.add(mArm);
    const mHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.15), chassisMat);
    mHead.position.set(side * (halfW + 0.26), 2.55, 6.55);
    bodyGroup.add(mHead);
  });

  // 40ft Corrugated Steel Shipping Container / Box Trailer (z = -6.8 .. +3.55)
  const trailerZ = -1.62;
  const trailerLen = 10.35;
  const trailerH = 2.68;
  const container = new THREE.Mesh(new THREE.BoxGeometry(width - 0.04, trailerH, trailerLen), containerMat);
  container.position.set(0, 2.56, trailerZ);
  bodyGroup.add(container);
  registerDeformable(deformMeshes, container, 0.28);

  // Side vertical steel corrugation ribs & logistics lettering strips
  [-1, 1].forEach((side) => {
    for (let r = 0; r < 11; r++) {
      const rz = trailerZ - trailerLen * 0.44 + r * (trailerLen * 0.088);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, trailerH - 0.24, 0.14), containerMat);
      rib.position.set(side * (halfW - 0.01), 2.56, rz);
      bodyGroup.add(rib);
    }
    // Side underrun safety guard rails
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 4.2), chromeMat);
    guard.position.set(side * (halfW - 0.08), 0.72, -1.0);
    bodyGroup.add(guard);

    // Side amber marker LEDs
    [-5.8, -1.6, 2.6].forEach((mz) => {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.18), hazardMat);
      marker.position.set(side * (halfW + 0.01), 1.24, mz);
      bodyGroup.add(marker);
    });
  });

  // Rear container dual vertical steel locking bars + reflective yellow/red safety stripe
  [-0.56, -0.18, 0.18, 0.56].forEach((lx) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, trailerH - 0.28, 6), chromeMat);
    bar.position.set(lx, 2.56, -6.83);
    bodyGroup.add(bar);
  });
  const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 0.22, 0.08), hazardMat);
  rearStripe.position.set(0, 1.32, -6.82);
  bodyGroup.add(rearStripe);

  // Driver cockpit inside cab
  const { steeringWheel } = buildRealisticInteriorCabin({
    target: bodyGroup,
    width: width * 0.86,
    cabinFrontZ: 6.45,
    cabinRearZ: 4.5,
    floorY: 1.85,
    dashY: 2.38,
    dashZ: 6.18,
    roofY: 3.3,
    wsTopZ: 6.45,
    driverX: -0.68,
    seatHex: 0x1e2530,
    accentHex: 0xf59e0b,
    isBus: true,
    hasRearBench: false,
    chromeMat,
    pianoMat: chassisMat,
  });
  const driverEyeLocal = new THREE.Vector3(-0.68, 2.78, 5.45);

  const frontBumper = new THREE.Group();
  frontBumper.position.set(0, 0.78, 6.72);
  frontBumper.add(new THREE.Mesh(new THREE.BoxGeometry(width, 0.56, 0.34), chassisMat));
  bodyGroup.add(frontBumper);
  const rearBumper = new THREE.Group();
  rearBumper.position.set(0, 0.68, -6.78);
  rearBumper.add(new THREE.Mesh(new THREE.BoxGeometry(width, 0.28, 0.22), chassisMat));
  bodyGroup.add(rearBumper);

  const headlights: THREE.Mesh[] = [];
  const taillights: THREE.Mesh[] = [];
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff8e1, emissive: 0xfff4d0, emissiveIntensity: 1.7 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.8 });
  const leftSigMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.04 });
  const rightSigMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.04 });
  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), headMat.clone());
    hl.position.set(side * 0.92, 0.9, 6.9);
    bodyGroup.add(hl);
    headlights.push(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.08), tailMat.clone());
    tl.position.set(side * 0.92, 0.72, -6.9);
    bodyGroup.add(tl);
    taillights.push(tl);
    const sig = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), side < 0 ? leftSigMat : rightSigMat);
    sig.position.set(side * 1.14, 0.9, 6.9);
    bodyGroup.add(sig);
  });

  // 10 heavy truck wheels across 5 axles (front steer axle FIRST so engine steering turns k < 2!)
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x131519, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.24 });
  const wheels: THREE.Object3D[] = [];
  const axles = [5.65, 2.75, 1.55, -4.45, -5.68];
  axles.forEach((az) => {
    [-halfW + 0.06, halfW - 0.06].forEach((wx) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wheelR, az);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.38, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      wg.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.54, wheelR * 0.54, 0.41, 10), rimMat);
      rim.rotation.z = Math.PI / 2;
      wg.add(rim);
      group.add(wg);
      wheels.push(wg);
    });
  });

  const underglowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0 });
  const underglowMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), underglowMat);
  underglowMesh.rotation.x = -Math.PI / 2;
  underglowMesh.visible = false;
  group.add(underglowMesh);
  const lipSpoiler = new THREE.Group();
  const gtSpoiler = new THREE.Group();
  const hoodPanel = new THREE.Group();

  return {
    group,
    bodyGroup,
    wheels,
    headlights,
    taillights,
    lightbarRed: undefined,
    lightbarBlue: undefined,
    paintMat: cabMat,
    glassMat,
    rimMat,
    leftSigMat,
    rightSigMat,
    underglowMat,
    underglowMesh,
    lipSpoiler,
    gtSpoiler,
    steeringWheel,
    driverEyeLocal,
    hoodPanel,
    hoodRestY: 0,
    hoodRestRotX: 0,
    frontBumper,
    frontBumperRestZ: 6.72,
    rearBumper,
    rearBumperRestZ: -6.78,
    defaultPaintHex: colorHex,
    deformMeshes,
    width,
    length,
  };
}

export function buildVehicleModel(
  type: VehicleType,
  colorHex: number,
  rimStyleOverride?: RimStyle,
): VehicleRig {
  if (type === 'sertrak29' || type === 'dabest29' || type === 'genetik30') {
    const p = buildPrototypeRaceCar(type as PrototypeVehicleType, colorHex, undefined, rimStyleOverride);
    const bodyGroup = new THREE.Group();
    const lipSpoiler = new THREE.Group();
    const gtSpoiler = p.spoilerGroup ?? new THREE.Group();
    const underglowMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const underglowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.6), underglowMat);
    underglowMesh.rotation.x = -Math.PI / 2;
    underglowMesh.position.y = 0.08;
    underglowMesh.visible = false;
    p.group.add(underglowMesh);
    const steeringWheel = new THREE.Group();
    const leftSigMat = (p.leftIndicators[0]?.material as THREE.MeshStandardMaterial) ?? new THREE.MeshStandardMaterial({ color: 0xf59e0b });
    const rightSigMat = (p.rightIndicators[0]?.material as THREE.MeshStandardMaterial) ?? new THREE.MeshStandardMaterial({ color: 0xf59e0b });
    return {
      group: p.group,
      bodyGroup,
      wheels: p.wheels,
      headlights: p.headlights,
      taillights: p.taillights,
      paintMat: p.bodyMaterials[0],
      glassMat: p.windowMaterials[0],
      rimMat: p.rimMaterials[0],
      leftSigMat,
      rightSigMat,
      underglowMat,
      underglowMesh,
      lipSpoiler,
      gtSpoiler,
      steeringWheel,
      driverEyeLocal: new THREE.Vector3(0, 0.92, 0.16),
      hoodRestY: 0,
      hoodRestRotX: 0,
      frontBumperRestZ: 0,
      rearBumperRestZ: 0,
      defaultPaintHex: colorHex,
      deformMeshes: [],
      width: 2.2,
      length: 4.9,
    };
  }
  if (type === 'coach') {
    return buildExpressCoachModel(colorHex);
  }
  if (type === 'semi') {
    return buildSemiTruckModel(colorHex);
  }
  if (isDealershipVehicleType(type)) {
    return buildDealershipVehicleModel(
      type,
      colorHex,
      rimStyleOverride ? { rimStyle: rimStyleOverride } : undefined,
    );
  }
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const dims = createVehicleSpec(type);
  const deformMeshes: DeformableMesh[] = [];
  const halfW = dims.width * 0.5;

  // Metallic clearcoat automotive paint
  const paintColor =
    type === 'police'
      ? 0xf2f5f9
      : type === 'taxi'
        ? 0xd01c28
        : type === 'grab'
          ? 0xf4f7f8
          : type === 'bus'
            ? 0xf8fafc
            : colorHex;
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    metalness: type === 'coupe' ? 0.78 : type === 'bus' ? 0.28 : 0.62,
    roughness: type === 'bus' ? 0.28 : 0.18,
    clearcoat: type === 'bus' ? 0.75 : 1.0,
    clearcoatRoughness: 0.06,
  });

  // Dark piano-black / satin trim & carbon fiber accents
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.58, metalness: 0.42 });
  const pianoMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e1117,
    roughness: 0.16,
    metalness: 0.35,
    clearcoat: 1.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ea, metalness: 0.94, roughness: 0.14 });

  // Semi-transparent optical glass so the RHD interior is clearly visible from outside!
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x182635,
    metalness: 0.2,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: type === 'bus' ? 0.34 : 0.36,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Subdivided lower sculpted chassis hull (supports smooth softbody denting!)
  const bodyGeo = new THREE.ExtrudeGeometry(dims.lowerShape, {
    depth: dims.width,
    steps: 4,
    curveSegments: 8,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -halfW);
  bodyGeo.rotateY(-Math.PI / 2);

  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);
  registerDeformable(deformMeshes, bodyMesh, type === 'bus' ? 0.65 : 0.56);

  // Thin painted outer door skins sealing left & right sides while keeping the cabin 100% open inside!
  const doorSkinLen = Math.max(1.2, dims.cabinFrontZ - dims.cabinRearZ + 0.16);
  const doorSkinFloorY = type === 'bus' ? 0.84 : type === 'coupe' ? 0.34 : type === 'myvi' ? 0.44 : 0.42;
  const doorSkinH = dims.beltY - doorSkinFloorY;
  const doorSkinCenterZ = (dims.cabinFrontZ + dims.cabinRearZ) * 0.5;
  [-1, 1].forEach((side) => {
    const doorSkin = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, doorSkinH, doorSkinLen, 1, 1, 4),
      paintMat,
    );
    doorSkin.position.set(side * (halfW + 0.005), doorSkinFloorY + doorSkinH * 0.5, doorSkinCenterZ);
    doorSkin.castShadow = true;
    doorSkin.receiveShadow = true;
    bodyGroup.add(doorSkin);
    registerDeformable(deformMeshes, doorSkin, 0.35);

    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.11, dims.length * 0.64, 1, 1, 5),
      type === 'coupe' ? pianoMat : trimMat,
    );
    skirt.position.set(side * (halfW + 0.04), 0.38, 0);
    bodyGroup.add(skirt);
    registerDeformable(deformMeshes, skirt, 0.32);
  });

  // Sculpted deformable hood panel (pops/buckles on front crashes!)
  const hoodW = dims.width * (type === 'bus' ? 0.94 : 0.88);
  const hoodGeo = new THREE.BoxGeometry(hoodW, 0.08, dims.hoodLen, 6, 1, 5);
  const hoodPanel = new THREE.Mesh(hoodGeo, type === 'coupe' ? paintMat : paintMat);
  hoodPanel.position.set(0, dims.beltY - 0.01, dims.hoodZ);
  hoodPanel.rotation.x = type === 'bus' ? 0.08 : type === 'coupe' ? 0.11 : 0.07;
  hoodPanel.castShadow = true;
  bodyGroup.add(hoodPanel);
  registerDeformable(deformMeshes, hoodPanel, 0.52);

  if (type === 'coupe') {
    // Supercar hood aero louver vent
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.03, 0.36), pianoMat);
    vent.position.set(0, dims.beltY + 0.05, dims.hoodZ + 0.05);
    vent.rotation.x = 0.11;
    bodyGroup.add(vent);
  }

  // ---- REALISTIC GREENHOUSE (Roof + Panoramic Sunroof + A/B/C Pillars + Clear Glass) ----
  const roofLen = (dims.cabinFrontZ - dims.cabinRearZ) * (type === 'myvi' ? 0.86 : type === 'bus' ? 0.96 : 0.62);
  const roofZ = type === 'bus' ? 0.08 : type === 'myvi' ? -0.42 : -0.26;
  const roofW = dims.width * (type === 'bus' ? 0.96 : 0.84);
  const roofGeo = new THREE.BoxGeometry(roofW, 0.09, roofLen, 5, 1, 6);
  const roofMesh = new THREE.Mesh(roofGeo, type === 'myvi' ? pianoMat : paintMat);
  roofMesh.position.set(0, dims.roofY, roofZ);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  bodyGroup.add(roofMesh);
  registerDeformable(deformMeshes, roofMesh, 0.38);

  // Shark-fin antenna & panoramic sunroof glass on passenger cars
  if (type !== 'bus') {
    const sunroof = new THREE.Mesh(
      new THREE.BoxGeometry(roofW * 0.72, 0.03, roofLen * 0.52),
      pianoMat,
    );
    sunroof.position.set(0, dims.roofY + 0.04, roofZ + 0.06);
    bodyGroup.add(sunroof);

    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 4), pianoMat);
    fin.position.set(0, dims.roofY + 0.11, roofZ - roofLen * 0.38);
    fin.rotation.x = -0.35;
    bodyGroup.add(fin);
  }

  // Slanted Windshield (front glass) & Rear Window
  const wsTopZ = roofZ + roofLen * 0.5;
  const wsBotZ = dims.cabinFrontZ;
  const wsDy = dims.roofY - dims.beltY;
  const wsDz = wsBotZ - wsTopZ;
  const wsLen = Math.hypot(wsDy, wsDz);
  const wsAngle = Math.atan2(wsDy, wsDz);

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(roofW * 0.98, wsLen, 4, 3), glassMat);
  windshield.position.set(0, dims.beltY + wsDy * 0.5, wsTopZ + wsDz * 0.5);
  windshield.rotation.x = -(Math.PI / 2 - wsAngle);
  windshield.renderOrder = 2;
  bodyGroup.add(windshield);
  registerDeformable(deformMeshes, windshield, 0.28);

  const rwTopZ = roofZ - roofLen * 0.5;
  const rwBotZ = dims.cabinRearZ;
  const rwDz = rwTopZ - rwBotZ;
  const rwLen = Math.hypot(wsDy, rwDz);
  const rwAngle = Math.atan2(wsDy, rwDz);

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(roofW * 0.98, rwLen, 4, 3), glassMat);
  rearGlass.position.set(0, dims.beltY + wsDy * 0.5, rwBotZ + rwDz * 0.5);
  rearGlass.rotation.x = Math.PI / 2 - rwAngle;
  rearGlass.renderOrder = 2;
  bodyGroup.add(rearGlass);
  registerDeformable(deformMeshes, rearGlass, 0.25);

  // Side windows + sculpted A/B/C pillars
  [-1, 1].forEach((side) => {
    const xBot = side * (halfW - 0.04);
    const xTop = side * (roofW * 0.5);
    const pillarLenA = wsLen;
    const pillarA = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, pillarLenA), type === 'bus' ? pianoMat : paintMat);
    pillarA.position.set((xBot + xTop) * 0.5, dims.beltY + wsDy * 0.5, wsTopZ + wsDz * 0.5);
    pillarA.rotation.x = wsAngle;
    pillarA.rotation.z = side * 0.14;
    bodyGroup.add(pillarA);

    const pillarC = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, rwLen), type === 'myvi' ? pianoMat : paintMat);
    pillarC.position.set((xBot + xTop) * 0.5, dims.beltY + wsDy * 0.5, rwBotZ + rwDz * 0.5);
    pillarC.rotation.x = -rwAngle;
    pillarC.rotation.z = side * 0.14;
    bodyGroup.add(pillarC);

    // Side window pane (transparent so seats & steering wheel show clearly!)
    const sideGlassLen = roofLen + (type === 'bus' ? 0.1 : 0.45);
    const sideGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(sideGlassLen, wsDy * 0.94, 4, 2),
      glassMat,
    );
    sideGlass.position.set((xBot + xTop) * 0.5, dims.beltY + wsDy * 0.48, roofZ + (type === 'bus' ? 0 : 0.04));
    sideGlass.rotation.y = side * (Math.PI / 2);
    sideGlass.renderOrder = 2;
    bodyGroup.add(sideGlass);

    // B-pillar divider (and extra window mullions on Rapid KL Bus)
    const bCount = type === 'bus' ? 4 : 1;
    for (let bi = 0; bi < bCount; bi++) {
      const bz = type === 'bus' ? -2.8 + bi * 1.9 : roofZ - 0.08;
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, wsDy, 0.09), pianoMat);
      bPillar.position.set((xBot + xTop) * 0.5, dims.beltY + wsDy * 0.5, bz);
      bPillar.rotation.z = side * 0.12;
      bodyGroup.add(bPillar);
    }
  });

  // ---- REALISTIC MALAYSIAN RIGHT-HAND-DRIVE (RHD) CAR INTERIOR ----
  const interiorGroup = new THREE.Group();
  bodyGroup.add(interiorGroup);
  const cabinFloorY = dims.beltY - (type === 'bus' ? 0.52 : 0.48);
  const dashZ = type === 'bus' ? 3.92 : dims.cabinFrontZ - 0.24;
  const dashY = type === 'bus' ? 1.38 : dims.beltY - 0.08;
  const driverX = type === 'bus' ? -0.62 : -dims.width * 0.245;

  const { steeringWheel } = buildRealisticInteriorCabin({
    target: interiorGroup,
    width: dims.width,
    cabinFrontZ: dims.cabinFrontZ,
    cabinRearZ: dims.cabinRearZ,
    floorY: cabinFloorY,
    dashY,
    dashZ,
    roofY: dims.roofY,
    wsTopZ,
    driverX,
    seatHex: dims.seatColor,
    accentHex: dims.accentColor,
    ambientHex: type === 'coupe' ? 0xf43f5e : type === 'police' ? 0x3b82f6 : 0x38bdf8,
    sportMode: type === 'coupe' || type === 'police',
    isBus: type === 'bus',
    isCoupe: type === 'coupe',
    hasRearBench: type !== 'bus' && type !== 'coupe',
    chromeMat,
    pianoMat,
  });

  // Exact RHD driver eye camera anchor for First-Person Cockpit view
  const driverEyeLocal = new THREE.Vector3(
    driverX,
    type === 'bus' ? Math.min(dims.roofY - 0.28, dashY + 0.56) : Math.min(dims.roofY - 0.21, dashY + 0.31),
    type === 'bus' ? dashZ - 0.88 : dashZ - 0.8,
  );

  // ---- MODERN BUMPERS, GRILLES, DIFFUSERS, LIVERY & LIGHTING ----
  const frontZ = type === 'myvi' ? 2.0 : type === 'bus' ? 4.55 : type === 'coupe' ? 2.38 : 2.34;
  const rearZ = type === 'myvi' ? -1.91 : type === 'bus' ? -4.46 : -2.28;

  const frontBumper = new THREE.Group();
  frontBumper.position.set(0, type === 'bus' ? 0.68 : 0.48, frontZ);
  const fBeam = new THREE.Mesh(
    new THREE.BoxGeometry(dims.width * 0.96, type === 'bus' ? 0.46 : 0.3, 0.2, 5, 1, 1),
    type === 'coupe' ? pianoMat : paintMat,
  );
  frontBumper.add(fBeam);
  registerDeformable(deformMeshes, fBeam, 0.45);
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(dims.width * 0.56, type === 'bus' ? 0.32 : 0.22, 0.24),
    trimMat,
  );
  frontBumper.add(grille);
  if (type === 'coupe') {
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(dims.width * 1.02, 0.045, 0.36), pianoMat);
    splitter.position.set(0, -0.17, 0.06);
    frontBumper.add(splitter);
  }
  if (type === 'police') {
    // PDRM push-bar bullbar
    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.36, 0.14), pianoMat);
    bullbar.position.set(0, 0.12, 0.16);
    frontBumper.add(bullbar);
  }
  bodyGroup.add(frontBumper);

  const rearBumper = new THREE.Group();
  rearBumper.position.set(0, type === 'bus' ? 0.66 : 0.48, rearZ);
  const rBeam = new THREE.Mesh(
    new THREE.BoxGeometry(dims.width * 0.96, type === 'bus' ? 0.42 : 0.3, 0.2, 5, 1, 1),
    paintMat,
  );
  rearBumper.add(rBeam);
  registerDeformable(deformMeshes, rBeam, 0.45);
  const diffuser = new THREE.Mesh(
    new THREE.BoxGeometry(dims.width * 0.68, 0.14, 0.22),
    pianoMat,
  );
  diffuser.position.y = -0.09;
  rearBumper.add(diffuser);

  // Twin / Quad chrome exhaust tips
  const exOffsets = type === 'coupe' ? [-0.52, -0.38, 0.38, 0.52] : [-0.58, 0.58];
  exOffsets.forEach((ex) => {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), chromeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ex, -0.1, -0.12);
    rearBumper.add(tip);
  });
  bodyGroup.add(rearBumper);

  // Rapid KL Bus livery + roof AC pods + glowing "RAPID KL · B101" LED matrix
  if (type === 'bus') {
    const busRedMat = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.3 });
    const busBlueMat = new THREE.MeshStandardMaterial({ color: 0x0f3b8c, roughness: 0.28 });
    [-1, 1].forEach((side) => {
      const busRed = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.34, 8.75, 1, 1, 6),
        busRedMat,
      );
      busRed.position.set(side * (halfW + 0.045), 1.08, 0);
      bodyGroup.add(busRed);
      registerDeformable(deformMeshes, busRed, 0.4);

      const busBlue = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.28, 8.75, 1, 1, 6),
        busBlueMat,
      );
      busBlue.position.set(side * (halfW + 0.045), 0.72, 0);
      bodyGroup.add(busBlue);
      registerDeformable(deformMeshes, busBlue, 0.4);
    });

    const rapidSignTex = makeSignTexture('RAPID KL · B101', '#09111f', '#fbbf24');
    const dest = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.34, 0.12),
      new THREE.MeshStandardMaterial({
        map: rapidSignTex,
        emissive: new THREE.Color(0xffb703),
        emissiveMap: rapidSignTex,
        emissiveIntensity: 0.95,
      }),
    );
    dest.position.set(0, 2.74, 4.5);
    bodyGroup.add(dest);

    const sideBrandTex = makeSignTexture('rapidKL', '#ffffff', '#c81e1e');
    const sideBrandMat = new THREE.MeshStandardMaterial({ map: sideBrandTex, roughness: 0.35 });
    [-1, 1].forEach((side) => {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.42), sideBrandMat);
      panel.position.set(side * (dims.width * 0.5 + 0.055), 1.32, 0.6);
      panel.rotation.y = side * (Math.PI / 2);
      bodyGroup.add(panel);
    });

    [-1.4, 1.4].forEach((az) => {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 1.65), paintMat);
      ac.position.set(0, dims.roofY + 0.16, az);
      bodyGroup.add(ac);
    });
  }

  // Authentic Malaysian Taxi (Teksi Bermeter) crimson & white livery + glowing TEKSI dome
  if (type === 'taxi') {
    const whiteBandMat = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.28 });
    [-1, 1].forEach((side) => {
      const whiteBand = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.28, 4.24, 1, 1, 5),
        whiteBandMat,
      );
      whiteBand.position.set(side * (halfW + 0.04), 0.68, 0);
      bodyGroup.add(whiteBand);
      registerDeformable(deformMeshes, whiteBand, 0.4);
    });

    // Classic yellow-and-black KL taxi roof sign
    const teksiTex = makeSignTexture('TEKSI', '#f59e0b', '#111827');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.2, 0.28),
      new THREE.MeshStandardMaterial({
        map: teksiTex,
        emissive: new THREE.Color(0xffb703),
        emissiveMap: teksiTex,
        emissiveIntensity: 0.95,
      }),
    );
    sign.position.set(0, dims.roofY + 0.14, -0.15);
    bodyGroup.add(sign);

    // Classic Malaysian yellow taxi license plate accent
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.04), plateMat);
    fPlate.position.set(0, 0.42, frontZ + 0.12);
    bodyGroup.add(fPlate);
    const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.04), plateMat);
    rPlate.position.set(0, 0.44, rearZ - 0.12);
    bodyGroup.add(rPlate);
  }

  // Grab Car (e-hailing) emerald green livery + roof Grab sign + windshield beacon
  if (type === 'grab') {
    const grabMat = new THREE.MeshStandardMaterial({ color: 0x00b14f, roughness: 0.28, metalness: 0.2 });
    const grabStripe = new THREE.Mesh(
      new THREE.BoxGeometry(dims.width + 0.07, 0.22, 3.8, 1, 1, 5),
      grabMat,
    );
    grabStripe.position.set(0, 0.62, -0.05);
    bodyGroup.add(grabStripe);
    registerDeformable(deformMeshes, grabStripe, 0.4);

    const grabTex = makeSignTexture('Grab', '#00b14f', '#ffffff');
    const roofBeacon = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.18, 0.26),
      new THREE.MeshStandardMaterial({
        map: grabTex,
        emissive: new THREE.Color(0x00e064),
        emissiveMap: grabTex,
        emissiveIntensity: 0.72,
      }),
    );
    roofBeacon.position.set(0, dims.roofY + 0.13, -0.15);
    bodyGroup.add(roofBeacon);

    const grabLogoSide = new THREE.MeshStandardMaterial({ map: grabTex, roughness: 0.3 });
    [-1, 1].forEach((side) => {
      const doorLogo = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.22), grabLogoSide);
      doorLogo.position.set(side * (dims.width * 0.5 + 0.055), 0.78, -0.05);
      doorLogo.rotation.y = side * (Math.PI / 2);
      bodyGroup.add(doorLogo);
    });
  }

  // PDRM Patrol Interceptor livery + aero lightbar
  let lightbarRed: THREE.Mesh | undefined;
  let lightbarBlue: THREE.Mesh | undefined;
  if (type === 'police') {
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0b3a82, roughness: 0.28, metalness: 0.45 });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(dims.width + 0.08, 0.24, 4.35, 1, 1, 5), stripeMat);
    stripe.position.set(0, 0.68, 0);
    bodyGroup.add(stripe);
    registerDeformable(deformMeshes, stripe, 0.4);

    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.3), pianoMat);
    barBase.position.set(0, dims.roofY + 0.08, -0.18);
    bodyGroup.add(barBase);

    lightbarRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.13, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1e1e, emissiveIntensity: 2.2 }),
    );
    lightbarRed.position.set(-0.3, dims.roofY + 0.15, -0.18);
    bodyGroup.add(lightbarRed);

    lightbarBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.13, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x2277ff, emissive: 0x1d70ff, emissiveIntensity: 2.2 }),
    );
    lightbarBlue.position.set(0.3, dims.roofY + 0.15, -0.18);
    bodyGroup.add(lightbarBlue);
  }

  // Swappable Rear Spoilers for Free Tuning Garage!
  const lipSpoiler = new THREE.Group();
  const lipBlade = new THREE.Mesh(new THREE.BoxGeometry(dims.width * 0.84, 0.055, 0.16), pianoMat);
  lipBlade.position.set(0, dims.beltY + 0.04, type === 'myvi' ? roofZ - roofLen * 0.5 - 0.06 : rearZ + 0.18);
  lipSpoiler.add(lipBlade);
  lipSpoiler.visible = type === 'myvi' || type === 'sedan';
  bodyGroup.add(lipSpoiler);

  const gtSpoiler = new THREE.Group();
  const gtWing = new THREE.Mesh(new THREE.BoxGeometry(dims.width * 0.98, 0.055, 0.4), pianoMat);
  gtWing.position.set(0, type === 'myvi' ? dims.roofY + 0.14 : dims.beltY + 0.28, type === 'myvi' ? roofZ - roofLen * 0.5 - 0.08 : rearZ + 0.22);
  gtSpoiler.add(gtWing);
  [-0.56, 0.56].forEach((sx) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.18), pianoMat);
    strut.position.set(sx, (type === 'myvi' ? dims.roofY : dims.beltY + 0.14), type === 'myvi' ? roofZ - roofLen * 0.5 - 0.06 : rearZ + 0.22);
    gtSpoiler.add(strut);
  });
  gtSpoiler.visible = type === 'coupe';
  bodyGroup.add(gtSpoiler);

  // Side mirrors (body-colored caps) + Amber Signal Repeater Strips
  const leftSigMat = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xff9500,
    emissiveIntensity: 0.04,
    roughness: 0.2,
  });
  const rightSigMat = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xff9500,
    emissiveIntensity: 0.04,
    roughness: 0.2,
  });

  [-1, 1].forEach((side) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.14), paintMat);
    mirror.position.set(side * (halfW + 0.11), type === 'bus' ? 1.98 : dims.beltY + 0.08, type === 'bus' ? 3.9 : dims.cabinFrontZ - 0.14);
    bodyGroup.add(mirror);

    // Note: facing +Z forward, RIGHT side is -1, LEFT side is +1!
    const sigMat = side === 1 ? leftSigMat : rightSigMat;
    const mirrorBlink = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.16), sigMat);
    mirrorBlink.position.set(side * (halfW + 0.13), type === 'bus' ? 1.96 : dims.beltY + 0.06, type === 'bus' ? 3.92 : dims.cabinFrontZ - 0.12);
    bodyGroup.add(mirrorBlink);
  });

  // Slim LED DRL Headlights, Taillights & Left/Right Turn Indicator Pods
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xeef6ff,
    emissiveIntensity: 1.35,
  });
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xff2424,
    emissive: 0xd91212,
    emissiveIntensity: 0.65,
  });
  const headlights: THREE.Mesh[] = [];
  const taillights: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.1), hlMat);
    hl.position.set(side * (dims.width * 0.31), type === 'bus' ? 0.94 : 0.74, frontZ + 0.03);
    bodyGroup.add(hl);
    headlights.push(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.09), tlMat);
    tl.position.set(side * (dims.width * 0.31), type === 'bus' ? 1.02 : 0.78, rearZ - 0.03);
    bodyGroup.add(tl);
    taillights.push(tl);

    // Front & Rear Amber Turn Signal Pods (+1 = Left, -1 = Right facing +Z)
    const sigMat = side === 1 ? leftSigMat : rightSigMat;
    const fSig = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.12), sigMat);
    fSig.position.set(side * (dims.width * 0.44), type === 'bus' ? 0.94 : 0.69, frontZ + 0.035);
    bodyGroup.add(fSig);

    const rSig = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.11), sigMat);
    rSig.position.set(side * (dims.width * 0.44), type === 'bus' ? 1.02 : 0.76, rearZ - 0.035);
    bodyGroup.add(rSig);
  });
  // Connecting center LED rear lightbar (iconic modern EV/sport silhouette!)
  if (type !== 'bus') {
    const tlBar = new THREE.Mesh(new THREE.BoxGeometry(dims.width * 0.62, 0.045, 0.06), tlMat);
    tlBar.position.set(0, 0.78, rearZ - 0.035);
    bodyGroup.add(tlBar);
    taillights.push(tlBar);
  }

  // Tuning Garage Neon Underglow Ground Pad (off by default)
  const underglowMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const underglowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(dims.width * 1.18, dims.length * 0.92),
    underglowMat,
  );
  underglowMesh.rotation.x = -Math.PI / 2;
  underglowMesh.position.y = 0.06;
  underglowMesh.visible = false;
  group.add(underglowMesh);

  // 4 Multi-spoke Alloy Wheels with Rubber Tires, Brake Discs & Painted Calipers
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x131519, roughness: 0.9, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: type === 'coupe' ? 0x2a2f38 : 0xd5dce3,
    metalness: 0.92,
    roughness: 0.18,
  });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x7a838e, metalness: 0.85, roughness: 0.36 });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: type === 'coupe' || type === 'police' ? 0xe11d48 : type === 'myvi' ? 0xf59e0b : 0x64748b,
    roughness: 0.32,
    metalness: 0.4,
  });

  const wheels: THREE.Object3D[] = [];
  [
    [-dims.wheelOffsetX, dims.wheelBaseZ],
    [dims.wheelOffsetX, dims.wheelBaseZ],
    [-dims.wheelOffsetX, -dims.wheelBaseZ],
    [dims.wheelOffsetX, -dims.wheelBaseZ],
  ].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, dims.wheelRadius, wz);
    const tireW = type === 'coupe' ? 0.31 : type === 'bus' ? 0.34 : 0.26;
    const rRim = dims.wheelRadius * (type === 'bus' ? 0.62 : 0.72);
    const outSign: 1 | -1 = wx >= 0 ? 1 : -1;
    const tire = new THREE.Mesh(
      buildHollowTireGeometry(dims.wheelRadius, tireW, rRim, 22),
      tireMat,
    );
    tire.castShadow = true;
    wg.add(tire);

    // Open-ended dark inner barrel so rim spokes & brake rotors remain visible
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(rRim * 0.96, rRim * 0.96, tireW * 0.86, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.75, metalness: 0.35 }),
    );
    barrel.rotation.z = Math.PI / 2;
    wg.add(barrel);

    // Brake disc rotor + caliper visible behind open spokes
    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(rRim * 0.72, rRim * 0.72, 0.045, 16),
      rotorMat,
    );
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = outSign * (tireW * 0.16);
    wg.add(rotor);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.08, rRim * 0.42, 0.13), caliperMat);
    caliper.position.set(outSign * (tireW * 0.22), rRim * 0.1, -rRim * 0.56);
    wg.add(caliper);

    const resolvedRimStyle: RimStyle =
      rimStyleOverride ??
      (type === 'coupe'
        ? 'split5'
        : type === 'myvi'
          ? 'star5'
          : type === 'police'
            ? 'forged_ring'
            : type === 'bus'
              ? 'offroad'
              : type === 'taxi'
                ? 'deepdish'
                : type === 'grab'
                  ? 'mesh'
                  : 'multi10');
    const rimSpokes = buildRimSpokesGroup(
      resolvedRimStyle,
      rRim,
      tireW * 0.5,
      outSign,
      rimMat,
      rotorMat,
      caliperMat,
    );
    wg.add(rimSpokes);

    group.add(wg);
    wheels.push(wg);
  });

  return {
    group,
    bodyGroup,
    wheels,
    headlights,
    taillights,
    lightbarRed,
    lightbarBlue,
    paintMat,
    glassMat,
    rimMat,
    leftSigMat,
    rightSigMat,
    underglowMat,
    underglowMesh,
    lipSpoiler,
    gtSpoiler,
    steeringWheel,
    driverEyeLocal,
    hoodPanel,
    hoodRestY: dims.beltY - 0.01,
    hoodRestRotX: type === 'bus' ? 0.08 : type === 'coupe' ? 0.11 : 0.07,
    frontBumper,
    frontBumperRestZ: frontZ,
    rearBumper,
    rearBumperRestZ: rearZ,
    defaultPaintHex: paintColor,
    deformMeshes,
    width: dims.width,
    length: dims.length,
  };
}

export function buildCharacterModel(options: {
  skinColor: number;
  shirtColor: number;
  pantsColor: number;
  hairColor: number;
  isPolice?: boolean;
  isPlayer?: boolean;
}): CharacterRig {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: options.skinColor, roughness: 0.68, metalness: 0.0 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: options.shirtColor, roughness: 0.72, metalness: 0.06 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: options.pantsColor, roughness: 0.78, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.55, metalness: 0.1 });
  const hairMat = new THREE.MeshStandardMaterial({ color: options.hairColor, roughness: 0.8 });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0.82, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.12, 0.82, 0);
  [leftLeg, rightLeg].forEach((leg) => {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.52, 6, 10), pantsMat);
    thigh.position.y = -0.34;
    thigh.castShadow = true;
    leg.add(thigh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.25), shoeMat);
    shoe.position.set(0, -0.75, 0.05);
    leg.add(shoe);
    group.add(leg);
  });

  const torso = new THREE.Group();
  torso.position.y = 1.16;
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.3, 6, 12), shirtMat);
  chest.scale.set(1.12, 1.0, 0.72);
  chest.castShadow = true;
  torso.add(chest);

  if (options.isPlayer || options.isPolice) {
    const vestMat = new THREE.MeshStandardMaterial({ color: options.isPolice ? 0x0b254a : 0x1f242c, roughness: 0.6 });
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.1, 12), vestMat);
    belt.scale.set(1.08, 1, 0.75);
    belt.position.y = -0.26;
    torso.add(belt);
  }
  group.add(torso);

  const head = new THREE.Group();
  head.position.set(0, 0.42, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.12, 10), skinMat);
  neck.position.y = -0.05;
  head.add(neck);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
  skull.scale.set(0.95, 1.08, 0.98);
  skull.position.y = 0.08;
  skull.castShadow = true;
  head.add(skull);

  if (options.isPolice) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.155, 0.09, 12),
      new THREE.MeshStandardMaterial({ color: 0x0f2b5c, roughness: 0.5 }),
    );
    cap.position.y = 0.18;
    head.add(cap);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.03, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.3 }),
    );
    visor.position.set(0, 0.15, 0.13);
    head.add(visor);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 0.1, -0.01);
    head.add(hair);
  }
  torso.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 0.22, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 0.22, 0);
  [leftArm, rightArm].forEach((arm) => {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 6, 10), shirtMat);
    sleeve.position.y = -0.24;
    sleeve.castShadow = true;
    arm.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
    hand.position.y = -0.5;
    arm.add(hand);
    torso.add(arm);
  });

  // Weapon models attached to right hand
  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x20252b, metalness: 0.85, roughness: 0.28 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.72 });

  const pistol = new THREE.Group();
  pistol.position.set(0, -0.48, 0.14);
  const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.28), gunMetal);
  pistol.add(pBody);
  pistol.visible = false;
  rightArm.add(pistol);

  const rifle = new THREE.Group();
  rifle.position.set(0, -0.46, 0.24);
  const rBody = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.72), gunMetal);
  rifle.add(rBody);
  const rMag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.08), gunMetal);
  rMag.position.set(0, -0.1, 0.08);
  rifle.add(rMag);
  rifle.visible = false;
  rightArm.add(rifle);

  const rpg = new THREE.Group();
  rpg.position.set(0, -0.35, 0.2);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.05, 10), new THREE.MeshStandardMaterial({ color: 0x3b4a34, roughness: 0.55 }));
  tube.rotation.x = Math.PI / 2;
  rpg.add(tube);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.14), woodMat);
  grip.position.set(0, -0.1, 0.05);
  rpg.add(grip);
  const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 10), new THREE.MeshStandardMaterial({ color: 0x2f3b28, metalness: 0.3, roughness: 0.5 }));
  warhead.rotation.x = Math.PI / 2;
  warhead.position.z = 0.64;
  rpg.add(warhead);
  rpg.visible = false;
  rightArm.add(rpg);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, -0.45, 0.76);
  rightArm.add(muzzlePoint);

  return { group, leftLeg, rightLeg, leftArm, rightArm, torso, head, muzzlePoint, weapons: { pistol, rifle, rpg } };
}

export function buildPalmTree(height = 9): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b5844, roughness: 0.9 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x2e6b34, roughness: 0.72, side: THREE.DoubleSide });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.25, height * 0.35, 0.12),
    new THREE.Vector3(0.55, height * 0.72, 0.25),
    new THREE.Vector3(0.45, height, 0.18),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 10, 0.24, 7, false);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  group.add(trunk);

  const top = new THREE.Vector3(0.45, height, 0.18);
  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2 + Math.random() * 0.2;
    const fShape = new THREE.Shape();
    fShape.moveTo(0, 0);
    fShape.quadraticCurveTo(1.8, 0.48, 3.8, -0.15);
    fShape.quadraticCurveTo(1.9, -0.35, 0, 0);
    const fGeo = new THREE.ShapeGeometry(fShape, 6);
    const frond = new THREE.Mesh(fGeo, frondMat);
    frond.position.copy(top);
    frond.rotation.y = angle;
    frond.rotation.z = -0.35 - Math.random() * 0.35;
    frond.castShadow = true;
    group.add(frond);
  }
  return group;
}

export function buildRainTree(scale = 1): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e3d30, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f682d, roughness: 0.8 });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x44853b, roughness: 0.78 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.52 * scale, 4.4 * scale, 9), trunkMat);
  trunk.position.y = 2.2 * scale;
  trunk.castShadow = true;
  group.add(trunk);

  const puffs = [
    [0, 5.2, 0, 2.7],
    [1.8, 4.6, 1.1, 1.9],
    [-1.7, 4.7, 0.8, 2.0],
    [0.5, 4.8, -1.8, 1.85],
    [-0.9, 5.5, -0.7, 1.75],
  ];
  puffs.forEach(([x, y, z, r], i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), i % 2 === 0 ? leafMat : leafLightMat);
    m.scale.set(1.25, 0.62, 1.15);
    m.position.set(x * scale, y * scale, z * scale);
    m.castShadow = true;
    group.add(m);
  });
  return group;
}

export function buildStreetLamp(): { group: THREE.Group; bulbMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2e343d, metalness: 0.78, roughness: 0.3 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 7.6, 8), poleMat);
  pole.position.y = 3.8;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.12), poleMat);
  arm.position.set(0, 7.55, 0);
  group.add(arm);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff1cc,
    emissive: 0xffd27a,
    emissiveIntensity: 0.35,
  });
  [-1.2, 1.2].forEach((bx) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.24), bulbMat);
    lamp.position.set(bx, 7.45, 0);
    group.add(lamp);
  });

  return { group, bulbMat };
}

export function buildMonorailTrain(emissiveMaterials: THREE.MeshStandardMaterial[]): THREE.Group {
  const train = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xefefef,
    metalness: 0.25,
    roughness: 0.25,
    clearcoat: 0.85,
  });
  const greenBand = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x10202e,
    emissive: 0xfff0c4,
    emissiveIntensity: 0.45,
    roughness: 0.12,
  });
  emissiveMaterials.push(glassMat);

  [-8.5, 0, 8.5].forEach((z) => {
    const car = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.7, 7.8), bodyMat);
    car.position.set(0, 1.6, z);
    car.castShadow = true;
    train.add(car);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.48, 7.82), greenBand);
    stripe.position.set(0, 0.9, z);
    train.add(stripe);

    const win = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.9, 6.9), glassMat);
    win.position.set(0, 2.05, z);
    train.add(win);
  });

  return train;
}

/** Iconic Merdeka 118 — faithful slender asymmetric faceted origami tower matching real-life silhouette */
export function buildMerdeka118(
  textures: ProceduralTexturePack,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const group = new THREE.Group();

  const facTex = textures.glassBlue.clone();
  facTex.needsUpdate = true;
  facTex.repeat.set(2, 10);
  const emTex = textures.glassBlueEmissive.clone();
  emTex.needsUpdate = true;
  emTex.repeat.set(2, 10);

  // Three reflective blue-steel facet shades matching real-life Merdeka 118 sky reflection contrast
  const skyGlassMat = new THREE.MeshStandardMaterial({
    map: facTex,
    color: 0x6ea8d6,
    emissive: new THREE.Color(0x88c8f5),
    emissiveMap: emTex,
    emissiveIntensity: 0.42,
    metalness: 0.88,
    roughness: 0.14,
    flatShading: true,
  });
  emissiveMaterials.push(skyGlassMat);

  const midGlassMat = new THREE.MeshStandardMaterial({
    map: facTex,
    color: 0x2d5e8c,
    emissive: new THREE.Color(0x4a90c8),
    emissiveMap: emTex,
    emissiveIntensity: 0.34,
    metalness: 0.86,
    roughness: 0.18,
    flatShading: true,
  });
  emissiveMaterials.push(midGlassMat);

  const deepGlassMat = new THREE.MeshStandardMaterial({
    map: facTex,
    color: 0x162b46,
    emissive: new THREE.Color(0x285482),
    emissiveMap: emTex,
    emissiveIntensity: 0.28,
    metalness: 0.84,
    roughness: 0.22,
    flatShading: true,
  });
  emissiveMaterials.push(deepGlassMat);

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1b2430,
    metalness: 0.82,
    roughness: 0.3,
  });

  const creaseMat = new THREE.MeshStandardMaterial({
    color: 0x9ab3c9,
    metalness: 0.9,
    roughness: 0.22,
  });

  // Slender 6-corner faceted cross-sections from base (y=0) to slanted crown (y=194)
  // Carefully sculpted to match the real photo's silhouette:
  //   - Slender base (~23m wide on a 194m shaft)
  //   - Right-hip bulge in lower-mid section (y~54)
  //   - Signature outward LEFT elbow knuckle just above mid-height (y~114)
  //   - Clean tall diagonal inward cut toward a slanted shoulder roof (right shoulder y=175, left-front peak y=194)
  const rings: Array<{ pts: Array<[number, number, number]> }> = [
    // Ring 0 — Ground base inside podium
    {
      pts: [
        [-11.0, 0, 4.5],
        [-3.5, 0, 11.2],
        [10.2, 0, 7.6],
        [12.4, 0, -2.5],
        [5.2, 0, -10.8],
        [-8.8, 0, -8.2],
      ],
    },
    // Ring 1 — Lower facet break (subtle right-side fullness)
    {
      pts: [
        [-9.6, 52, 5.2],
        [-2.0, 46, 11.6],
        [12.6, 58, 5.8],
        [13.0, 50, -3.8],
        [4.2, 44, -10.6],
        [-9.8, 56, -7.2],
      ],
    },
    // Ring 2 — Signature mid-height asymmetric elbow bulge on LEFT (-X) side!
    {
      pts: [
        [-11.6, 112, 4.8],
        [-3.2, 106, 9.8],
        [9.0, 118, 6.2],
        [10.2, 108, -3.2],
        [2.2, 104, -9.2],
        [-10.8, 116, -5.8],
      ],
    },
    // Ring 3 — Upper sweeping diagonal taper before crown
    {
      pts: [
        [-8.2, 158, 4.2],
        [-2.2, 154, 7.4],
        [6.8, 150, 4.6],
        [7.6, 148, -2.6],
        [1.4, 150, -6.8],
        [-7.4, 160, -4.4],
      ],
    },
    // Ring 4 — Iconic slanted flat-ish crown roof: peak at LEFT-FRONT (-5.4, 194, +2.6), right shoulder slopes down to y=176
    {
      pts: [
        [-5.4, 194, 2.6],
        [-1.8, 191, 4.8],
        [6.2, 178, 3.0],
        [6.4, 175, -2.0],
        [1.2, 179, -4.2],
        [-4.6, 189, -2.4],
      ],
    },
  ];

  const buckets: Array<{ pos: number[]; uv: number[] }> = [
    { pos: [], uv: [] }, // skyGlassMat
    { pos: [], uv: [] }, // midGlassMat
    { pos: [], uv: [] }, // deepGlassMat
  ];

  const pushTri = (
    bucketIdx: number,
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    u0: [number, number],
    u1: [number, number],
    u2: [number, number],
  ) => {
    const b = buckets[bucketIdx];
    b.pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    b.uv.push(u0[0], u0[1], u1[0], u1[1], u2[0], u2[1]);
  };

  for (let r = 0; r < rings.length - 1; r++) {
    const low = rings[r].pts;
    const high = rings[r + 1].pts;
    const n = low.length;
    for (let i = 0; i < n; i++) {
      const ni = (i + 1) % n;
      const a = low[i];
      const b = low[ni];
      const c = high[ni];
      const d = high[i];

      // Alternate split diagonals per tier to produce bold zigzag origami triangles
      const flip = (i + r) % 2 === 0;
      const tone1 = (i * 2 + r) % 3;
      const tone2 = (i * 2 + r + 1) % 3;
      if (flip) {
        pushTri(tone1, a, b, c, [0, 0], [1, 0], [1, 1]);
        pushTri(tone2, a, c, d, [0, 0], [1, 1], [0, 1]);
      } else {
        pushTri(tone1, a, b, d, [0, 0], [1, 0], [0, 1]);
        pushTri(tone2, b, c, d, [1, 0], [1, 1], [0, 1]);
      }
    }
  }

  // Close the slanted crown roof cap (outward +Y winding)
  const topPts = rings[rings.length - 1].pts;
  const roofCenter: [number, number, number] = [0.2, 184.5, 0.4];
  for (let i = 0; i < topPts.length; i++) {
    const ni = (i + 1) % topPts.length;
    pushTri(2, roofCenter, topPts[i], topPts[ni], [0.5, 0.5], [0, 0], [1, 0]);
  }

  const facetMats = [skyGlassMat, midGlassMat, deepGlassMat];
  buckets.forEach((b, idx) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, facetMats[idx]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });

  // Crisp metallic diagonal origami spine ribs (left edge, front crease, right ridge)
  const addBar = (p0: THREE.Vector3, p1: THREE.Vector3, thick: number, mat: THREE.Material) => {
    const len = p0.distanceTo(p1);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(thick, len, thick), mat);
    bar.position.copy(p0).add(p1).multiplyScalar(0.5);
    bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
    group.add(bar);
  };

  for (let i = 0; i < 6; i++) {
    for (let r = 0; r < rings.length - 1; r++) {
      const p0 = new THREE.Vector3(...rings[r].pts[i]);
      const p1 = new THREE.Vector3(...rings[r + 1].pts[i]);
      addBar(p0, p1, i === 0 || i === 2 ? 0.55 : 0.34, creaseMat);
    }
  }
  // Bold diagonal facade X-creases visible in the photo
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < 6; i++) {
      const ni = (i + 1) % 6;
      const flip = (i + r) % 2 === 0;
      const p0 = new THREE.Vector3(...rings[r].pts[flip ? i : ni]);
      const p1 = new THREE.Vector3(...rings[r + 1].pts[flip ? ni : i]);
      addBar(p0, p1, 0.28, darkSteelMat);
    }
  }

  // Subtle white LED crown trim along the slanted top roof edges
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  for (let i = 0; i < topPts.length; i++) {
    const ni = (i + 1) % topPts.length;
    addBar(new THREE.Vector3(...topPts[i]), new THREE.Vector3(...topPts[ni]), 0.28, ledMat);
  }

  // Soaring razor-sleek DARK CHARCOAL/NAVY asymmetric needle spire rising directly from the left-front peak (-4.4, 193, 2.2)
  const spireX = -4.2;
  const spireZ = 2.0;
  // Faceted collar base wrapping the spire root on the slanted roof peak
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 10, 6), darkSteelMat);
  collar.position.set(spireX, 194, spireZ);
  group.add(collar);

  // Main continuous razor-sharp tapered spire (y = 198 -> 268, ~38% of tower height just like real Merdeka 118!)
  const spireBody = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.15, 70, 8), darkSteelMat);
  spireBody.position.set(spireX, 233, spireZ);
  group.add(spireBody);

  // Aviation red warning beacon at pinnacle tip + crisp secondary roof maintenance mast
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2f2f }));
  beacon.position.set(spireX, 268.2, spireZ);
  group.add(beacon);

  // Small slanted corner fin strut beside spire root (signature detail seen on the crown!)
  addBar(
    new THREE.Vector3(-3.0, 191, 2.8),
    new THREE.Vector3(-4.2, 200, 2.0),
    0.26,
    creaseMat,
  );

  // Iconic subtle shoulder diagonal strut on the opposite right edge of the slanted roof
  addBar(
    new THREE.Vector3(5.6, 178, 2.5),
    new THREE.Vector3(3.6, 190, 1.5),
    0.22,
    creaseMat,
  );

  // Sleek low-rise 118 Mall podium base hugging the tower foot (doesn't make the shaft look chunky!)
  const podium = new THREE.Mesh(new THREE.BoxGeometry(30, 8, 28), deepGlassMat);
  podium.position.set(0, 4, 0);
  podium.receiveShadow = true;
  group.add(podium);

  // Iconic rounded silver Stadium Negara dome next to Merdeka 118 base (clearly visible in photo!)
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.52,
    roughness: 0.36,
  });
  const stadiumDome = new THREE.Mesh(
    new THREE.SphereGeometry(11, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    domeMat,
  );
  stadiumDome.position.set(-19, 0.2, 12);
  stadiumDome.scale.set(1.15, 0.42, 0.95);
  group.add(stadiumDome);

  // Festive CNY 2027 LED screens mounted cleanly along the lower glass podium facade
  const m118Led = new THREE.MeshBasicMaterial({ map: buildCNYLedTexture('新年快乐', '恭喜发财', 'gold') });
  [-1, 1].forEach((s) => {
    const scr = new THREE.Mesh(new THREE.BoxGeometry(19, 7.6, 0.55), m118Led);
    scr.position.set(0, 18, s * 10.6);
    if (s === -1) scr.rotation.y = Math.PI;
    group.add(scr);
  });

  return group;
}

/** The Exchange 106 & TRX Mall — signature glowing crystalline lantern crown + luxury retail deck */
export function buildExchange106AndTRX(
  textures: ProceduralTexturePack,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): { tower: THREE.Group; mall: THREE.Group } {
  const tower = new THREE.Group();
  const facTex = textures.glassBlue.clone();
  facTex.needsUpdate = true;
  facTex.repeat.set(2, 6);
  const emTex = textures.glassBlueEmissive.clone();
  emTex.needsUpdate = true;
  emTex.repeat.set(2, 6);

  const shaftMat = new THREE.MeshStandardMaterial({
    map: facTex,
    color: 0x9ec0d9,
    emissive: new THREE.Color(0xc2e6ff),
    emissiveMap: emTex,
    emissiveIntensity: 0.5,
    metalness: 0.82,
    roughness: 0.16,
  });
  emissiveMaterials.push(shaftMat);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(26, 78, 26), shaftMat);
  lower.position.y = 39;
  lower.castShadow = true;
  lower.receiveShadow = true;
  tower.add(lower);

  const mid = new THREE.Mesh(new THREE.BoxGeometry(22.5, 58, 22.5), shaftMat);
  mid.position.y = 107;
  mid.castShadow = true;
  tower.add(mid);

  // Signature 12-storey illuminated crystalline lantern crown
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xe6f6ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.9,
    metalness: 0.5,
    roughness: 0.12,
  });
  emissiveMaterials.push(crownMat);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(20.5, 22, 20.5), crownMat);
  crown.position.y = 147;
  tower.add(crown);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0xd9e4ec, metalness: 0.9, roughness: 0.18 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.1, 24, 1.1), frameMat);
    rib.position.set(Math.cos(a) * 14.5, 147, Math.sin(a) * 14.5);
    tower.add(rib);
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 14.5, 4, 4), frameMat);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 160;
  tower.add(cap);

  // Signage badge
  const trxSign = new THREE.Mesh(
    new THREE.BoxGeometry(16, 2.8, 0.5),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('EXCHANGE 106 · TRX', '#0c4a6e', '#e0f2fe'),
      emissive: 0xbae6fd,
      emissiveIntensity: 0.45,
    }),
  );
  trxSign.position.set(0, 12, 13.3);
  tower.add(trxSign);

  // TRX Exchange Mall (wide sculptural shopping mall with rooftop park)
  const mall = new THREE.Group();
  const mallMat = new THREE.MeshStandardMaterial({
    map: textures.mallFacade,
    color: 0xf4f0e8,
    roughness: 0.42,
    metalness: 0.18,
  });
  const mallBase = new THREE.Mesh(new THREE.BoxGeometry(36, 18, 28), mallMat);
  mallBase.position.y = 9;
  mallBase.castShadow = true;
  mallBase.receiveShadow = true;
  mall.add(mallBase);

  const roofGarden = new THREE.Mesh(
    new THREE.BoxGeometry(32, 1.2, 24),
    new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.9 }),
  );
  roofGarden.position.y = 18.6;
  mall.add(roofGarden);

  const mallSignTex = makeSignTexture('THE EXCHANGE TRX', '#0f172a', '#fde68a');
  const mSignMat = new THREE.MeshStandardMaterial({
    map: mallSignTex,
    emissive: 0xffffff,
    emissiveMap: mallSignTex,
    emissiveIntensity: 0.55,
  });
  emissiveMaterials.push(mSignMat);
  [-1, 1].forEach((side) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(20, 3.2, 0.5), mSignMat);
    s.position.set(0, 14, side * 14.3);
    if (side === -1) s.rotation.y = Math.PI;
    mall.add(s);
  });

  // Giant glowing CNY LED screens on Exchange 106 tower & TRX Mall
  const exLed = new THREE.MeshBasicMaterial({ map: buildCNYLedTexture('恭喜发财', '新年快乐', 'crimson') });
  [-1, 1].forEach((side) => {
    const ts = new THREE.Mesh(new THREE.BoxGeometry(21, 10, 0.7), exLed);
    ts.position.set(0, 46, side * 13.4);
    if (side === -1) ts.rotation.y = Math.PI;
    tower.add(ts);
  });
  const trxMallLed = new THREE.Mesh(new THREE.BoxGeometry(20, 6.2, 0.6), exLed);
  trxMallLed.position.set(0, 8.2, 14.35);
  mall.add(trxMallLed);

  return { tower, mall };
}

/** Pavilion Kuala Lumpur — exact photo-faithful Bukit Bintang facade with Sephora faceted cube, Residences towers & underground parking ramp */
export function buildPavilionKL(
  textures: ProceduralTexturePack,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const group = new THREE.Group();

  // Architectural limestone/concrete palette matching the dusk photo
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xb9b9b4,
    roughness: 0.72,
    metalness: 0.08,
  });
  const lightConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xd0d0cb,
    roughness: 0.65,
    metalness: 0.08,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.45,
    metalness: 0.45,
  });
  const towerGlassMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d5e,
    emissive: 0x647d94,
    emissiveIntensity: 0.16,
    metalness: 0.72,
    roughness: 0.25,
  });
  const warmAtriumMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xffc864,
    emissiveIntensity: 0.78,
    metalness: 0.35,
    roughness: 0.22,
  });
  emissiveMaterials.push(warmAtriumMat);

  const warmShopMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xf7b955,
    emissiveIntensity: 0.62,
    roughness: 0.3,
  });
  emissiveMaterials.push(warmShopMat);

  const goldLatticeMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    metalness: 0.6,
    roughness: 0.2,
  });
  emissiveMaterials.push(goldLatticeMat);

  const pinkCubeMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xe11d48,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.82,
    roughness: 0.22,
  });
  emissiveMaterials.push(pinkCubeMat);

  // Subtle helper for crisp glowing signage canvases
  const makeBannerMat = (text: string, bg: string, fg: string, fontSize = 68, emInt = 0.85) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = fg;
    ctx.font = `bold ${fontSize}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.width / 2, c.height / 2 + 4);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(fg),
      emissiveMap: tex,
      emissiveIntensity: emInt,
      roughness: 0.25,
    });
    emissiveMaterials.push(mat);
    return mat;
  };

  // --- MAIN MALL MASS (Behind recessed center atrium) ---
  const backMass = new THREE.Mesh(new THREE.BoxGeometry(44, 21, 18), concreteMat);
  backMass.position.set(-2, 10.5, -5);
  backMass.castShadow = true;
  backMass.receiveShadow = true;
  group.add(backMass);

  // --- CENTER GRAND RECESSED GOLDEN ATRIUM ("PAVILION") ---
  const atriumGlass = new THREE.Mesh(new THREE.BoxGeometry(11.6, 17.5, 1.2), warmAtriumMat);
  atriumGlass.position.set(-1, 8.8, 3.8);
  group.add(atriumGlass);

  // Interior floor deck slabs visible through the golden atrium glass
  for (let fy = 3.2; fy <= 16; fy += 3.2) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.35, 2.0), darkTrimMat);
    slab.position.set(-1, fy, 4.4);
    group.add(slab);
  }
  // Vertical mullions across center atrium
  [-4.4, -1.0, 2.4].forEach((mx) => {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.24, 17.5, 1.5), darkTrimMat);
    mullion.position.set(mx, 8.8, 4.2);
    group.add(mullion);
  });

  // Cantilevered Steel-Framed Glass Entrance Canopy + crisp white "PAVILION" serif wordmark
  const canopyFrame = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.5, 6.2), darkTrimMat);
  canopyFrame.position.set(-1, 17.6, 7.6);
  group.add(canopyFrame);
  const canopyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(13.8, 0.2, 5.6),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.45, metalness: 0.7, roughness: 0.1 }),
  );
  canopyGlass.position.set(-1, 17.85, 7.6);
  group.add(canopyGlass);

  const pavTextMat = makeBannerMat('PAVILION', 'rgba(18,18,22,0)', '#fffdf5', 86, 1.25);
  pavTextMat.transparent = true;
  const pavSign = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 2.9), pavTextMat);
  pavSign.position.set(-1, 17.5, 10.76);
  group.add(pavSign);

  // Subtle dark backplate behind letters so "PAVILION" pops cleanly in daylight & dusk
  const pavBack = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.6, 0.22), new THREE.MeshStandardMaterial({ color: 0x1e1e24, transparent: true, opacity: 0.45 }));
  pavBack.position.set(-1, 17.5, 10.6);
  group.add(pavBack);

  // --- LEFT WING (Concrete Grid Colonnade, nichii, ROYAL SELANGOR, ESPRIT, Dining Terrace, Pink Cube) ---
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(14, 15.5, 10), lightConcreteMat);
  leftWing.position.set(-13.5, 7.75, 5.5);
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;
  group.add(leftWing);

  // Far-left tall boxy corner wing with ESPRIT sign
  const farLeft = new THREE.Mesh(new THREE.BoxGeometry(7.5, 19.5, 10.5), concreteMat);
  farLeft.position.set(-23.2, 9.75, 4.8);
  group.add(farLeft);
  const espritSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.2, 0.35),
    makeBannerMat('ESPRIT', '#111115', '#ef4444', 64, 1.0),
  );
  espritSign.position.set(-21.2, 8.6, 10.2);
  group.add(espritSign);

  // Recessed warm amber shopfront windows (Ground & Level 1)
  [-16.8, -10.4].forEach((wx) => {
    const gf = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.4, 0.55), warmShopMat);
    gf.position.set(wx, 3.0, 10.55);
    group.add(gf);
    const l1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 0.55), warmShopMat);
    l1.position.set(wx, 9.2, 10.55);
    group.add(l1);
    // Horizontal concrete beam framing
    const beam = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.1, 1.2), lightConcreteMat);
    beam.position.set(wx, 6.2, 10.4);
    group.add(beam);
  });
  // Storefront signs: ROYAL SELANGOR & nichii
  const rsSign = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 0.9, 0.3),
    makeBannerMat('ROYAL SELANGOR', '#292524', '#fde68a', 40, 0.9),
  );
  rsSign.position.set(-10.4, 5.4, 10.95);
  group.add(rsSign);
  const nichiiSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.85, 0.3),
    makeBannerMat('nichii', '#1c1917', '#f8fafc', 64, 0.85),
  );
  nichiiSign.position.set(-10.4, 10.6, 10.95);
  group.add(nichiiSign);

  // Open shaded rooftop dining terrace above left wing
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.5, 9.0), darkTrimMat);
  roofDeck.position.set(-13.5, 15.6, 5.8);
  group.add(roofDeck);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.35, 5.2), new THREE.MeshStandardMaterial({ color: 0x33373e, roughness: 0.7 }));
  awning.position.set(-13.5, 18.2, 7.6);
  group.add(awning);
  [-18.8, -13.5, -8.2].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.7, 0.32), darkTrimMat);
    col.position.set(px, 16.9, 9.8);
    group.add(col);
  });

  // Iconic glowing coral-pink/red LED glass cube crowning top-left roof!
  const pinkCube = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.4, 7.2), pinkCubeMat);
  pinkCube.position.set(-13.5, 20.6, 2.2);
  group.add(pinkCube);
  for (let ly = 19.2; ly <= 22.0; ly += 1.2) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(8.65, 0.16, 7.35), new THREE.MeshBasicMaterial({ color: 0xffe4e6 }));
    band.position.set(-13.5, ly, 2.2);
    group.add(band);
  }

  // --- RIGHT WING (Gold Lattice Facade + Upper Glass + Superhero Shield Emblem) ---
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(11.5, 16.5, 10), lightConcreteMat);
  rightWing.position.set(10.0, 8.25, 5.5);
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;
  group.add(rightWing);

  // Glowing golden geometric lattice storefront on ground-mid floor
  const goldPanel = new THREE.Mesh(new THREE.BoxGeometry(8.2, 5.2, 0.5), goldLatticeMat);
  goldPanel.position.set(9.4, 4.4, 10.55);
  group.add(goldPanel);
  for (let gx = 6.2; gx <= 12.6; gx += 1.6) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.2, 0.65), darkTrimMat);
    bar.position.set(gx, 4.4, 10.62);
    group.add(bar);
  }
  // Upper glass bay + glowing red/yellow Superman-inspired shield emblem
  const upperBay = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.8, 0.5), warmShopMat);
  upperBay.position.set(9.4, 10.6, 10.55);
  group.add(upperBay);
  const shieldBack = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 2.4, 4),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  );
  shieldBack.rotation.x = Math.PI;
  shieldBack.rotation.y = Math.PI / 4;
  shieldBack.position.set(9.2, 10.6, 11.0);
  shieldBack.scale.set(1.1, 0.9, 0.25);
  group.add(shieldBack);
  const shieldCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 1.5, 4),
    new THREE.MeshBasicMaterial({ color: 0xfde047 }),
  );
  shieldCore.rotation.x = Math.PI;
  shieldCore.rotation.y = Math.PI / 4;
  shieldCore.position.set(9.2, 10.65, 11.15);
  shieldCore.scale.set(1.05, 0.85, 0.25);
  group.add(shieldCore);

  // Subtle boxy top-right roof parapet
  const rightCrown = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.2, 7.6), concreteMat);
  rightCrown.position.set(10.0, 18.6, 2.5);
  group.add(rightCrown);

  // --- FOREGROUND RIGHT: ICONIC ANGULAR FACETED SEPHORA PAVILION ---
  const sephoraGroup = new THREE.Group();
  sephoraGroup.position.set(19.6, 0, 13.8);

  const silverPanelMat = new THREE.MeshStandardMaterial({
    color: 0xc8c8c5,
    roughness: 0.42,
    metalness: 0.35,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const sephoraBlueGlass = new THREE.MeshStandardMaterial({
    color: 0x164e8c,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.38,
    metalness: 0.86,
    roughness: 0.14,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  emissiveMaterials.push(sephoraBlueGlass);

  // Sculpted angular faceted origami shell (outer grey panels + diagonal royal-blue glass triangle!)
  const sephCore = new THREE.Mesh(new THREE.BoxGeometry(11.4, 14.2, 11.8), silverPanelMat);
  sephCore.position.set(0.8, 10.5, -1.2);
  sephCore.rotation.y = -0.18;
  sephCore.castShadow = true;
  sephoraGroup.add(sephCore);

  // Dramatic angled faceted triangle cladding projecting over the Sephora entrance (matching photo!)
  const facetPts = new Float32Array([
    // Left silver slope
    -5.8, 4.2, 4.2,   0.4, 4.2, 6.2,   -2.8, 14.8, 4.8,
    // Center royal-blue dramatic glass triangle (lower + upper)
    -4.8, 4.2, 4.5,   4.8, 4.2, 4.6,   0.2, 7.6, 5.2,
  ]);
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(facetPts, 3));
  fGeo.computeVertexNormals();
  const blueFront = new THREE.Mesh(fGeo, sephoraBlueGlass);
  sephoraGroup.add(blueFront);

  // Upper dramatic diagonal blue glass shard slashing across the silver facade!
  const shardPts = new Float32Array([
    -2.6, 14.8, 5.0,   4.9, 4.4, 4.8,   4.6, 9.8, 5.2,
  ]);
  const shardGeo = new THREE.BufferGeometry();
  shardGeo.setAttribute('position', new THREE.BufferAttribute(shardPts, 3));
  shardGeo.computeVertexNormals();
  sephoraGroup.add(new THREE.Mesh(shardGeo, sephoraBlueGlass));

  // Silver left-wing overhang slab completing the angular diamond frame
  const overhangPts = new Float32Array([
    -5.9, 4.3, 4.1,   -2.6, 14.8, 4.9,   -5.6, 11.4, 2.2,
    -2.6, 14.8, 4.9,   4.8, 15.8, 2.0,    4.6, 9.8, 5.2,
  ]);
  const oGeo = new THREE.BufferGeometry();
  oGeo.setAttribute('position', new THREE.BufferAttribute(overhangPts, 3));
  oGeo.computeVertexNormals();
  sephoraGroup.add(new THREE.Mesh(oGeo, silverPanelMat));

  // Bright illuminated Sephora cosmetics interior box
  const sephInner = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 4.2, 5.2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff5d6, emissiveIntensity: 1.05 }),
  );
  sephInner.position.set(0.2, 2.1, 2.0);
  sephoraGroup.add(sephInner);

  // Signature black-and-white glowing horizontal zebra-stripe pillars flanking Sephora entrance!
  const zebraCanvas = document.createElement('canvas');
  zebraCanvas.width = 64;
  zebraCanvas.height = 256;
  const zCtx = zebraCanvas.getContext('2d')!;
  for (let y = 0; y < 256; y += 32) {
    zCtx.fillStyle = (y / 32) % 2 === 0 ? '#09090b' : '#f8fafc';
    zCtx.fillRect(0, y, 64, 32);
  }
  const zebraTex = new THREE.CanvasTexture(zebraCanvas);
  zebraTex.colorSpace = THREE.SRGBColorSpace;
  const zebraMat = new THREE.MeshStandardMaterial({
    map: zebraTex,
    emissive: 0xffffff,
    emissiveMap: zebraTex,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  emissiveMaterials.push(zebraMat);

  [-4.2, 4.2].forEach((zx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.4, 1.5), zebraMat);
    pillar.position.set(zx, 2.2, 4.6);
    sephoraGroup.add(pillar);
  });

  // Bold white "SEPHORA" fascia sign on dark band above the lit pillars
  const sephSign = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 1.35, 0.45),
    makeBannerMat('SEPHORA', '#09090b', '#ffffff', 72, 1.25),
  );
  sephSign.position.set(0.0, 4.65, 5.15);
  sephoraGroup.add(sephSign);

  group.add(sephoraGroup);

  // --- TWIN PAVILION RESIDENCES TOWERS rising directly behind the mall (stacked balcony ledges!) ---
  [
    { x: -12.5, z: -10.5, h: 66 },
    { x: 14.5, z: -11.5, h: 62 },
  ].forEach((tw) => {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(13.2, tw.h, 11.4), towerGlassMat);
    shaft.position.set(tw.x, 20 + tw.h * 0.5, tw.z);
    shaft.castShadow = true;
    group.add(shaft);
    // Crisp wrap-around concrete balcony slabs matching the real photo!
    for (let by = 22; by < 20 + tw.h; by += 3.4) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(14.1, 0.42, 12.2), concreteMat);
      slab.position.set(tw.x, by, tw.z);
      group.add(slab);
    }
  });

  // --- PAVILION CRYSTAL FOUNTAIN (Foreground Left-Center, 3-tiered bowl + water spray!) ---
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(-8.6, 0, 15.6);
  const fStoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.3 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.32,
    transparent: true,
    opacity: 0.78,
    roughness: 0.1,
  });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 0.65, 18), fStoneMat);
  basin.position.y = 0.33;
  fountainGroup.add(basin);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.45, 0.1, 18), waterMat);
  pool.position.y = 0.62;
  fountainGroup.add(pool);
  [
    { y: 1.5, rTop: 2.1, rBot: 0.9 },
    { y: 2.8, rTop: 1.35, rBot: 0.55 },
    { y: 3.9, rTop: 0.65, rBot: 0.28 },
  ].forEach((t) => {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(t.rTop, t.rBot, 0.85, 14), fStoneMat);
    bowl.position.y = t.y;
    fountainGroup.add(bowl);
  });
  const spray = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 10), waterMat);
  spray.position.y = 5.0;
  fountainGroup.add(spray);
  group.add(fountainGroup);

  // Orange traffic cones along Bukit Bintang curb (as seen in the photo!)
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
  [
    [-12.2, 18.8], [3.5, 18.5], [13.4, 18.6],
  ].forEach(([cx, cz]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.72, 8), coneMat);
    cone.position.set(cx, 0.36, cz);
    group.add(cone);
  });

  // --- UNDERGROUND CAR PARKING B1 RAMP ENTRANCE (Left front, enterable via F!) ---
  const parkGroup = new THREE.Group();
  parkGroup.position.set(-19.0, 0, 15.2);

  // Dark descended tunnel mouth + concrete side parapets
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.6, 7.2), new THREE.MeshBasicMaterial({ color: 0x06080d }));
  mouth.position.set(0, 1.4, -2.6);
  parkGroup.add(mouth);

  const rampSlope = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.3, 6.2), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
  rampSlope.position.set(0, -0.45, 1.4);
  rampSlope.rotation.x = -0.22;
  parkGroup.add(rampSlope);

  [-3.45, 3.45].forEach((px) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 7.6), lightConcreteMat);
    wall.position.set(px, 0.75, 0.8);
    parkGroup.add(wall);
  });

  // Blue illuminated "P · PARKING B1" overhead gantry + clearance bar
  const pSignMat = makeBannerMat('P  PARKING B1', '#0369a1', '#e0f2fe', 54, 1.1);
  const pGantry = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.5, 0.5), pSignMat);
  pGantry.position.set(0, 4.1, 1.2);
  parkGroup.add(pGantry);

  const clearance = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.28, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.4 }),
  );
  clearance.position.set(0, 2.75, 2.4);
  parkGroup.add(clearance);

  [-3.35, 3.35].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.1, 0.32), darkTrimMat);
    post.position.set(px, 2.05, 1.2);
    parkGroup.add(post);
  });

  group.add(parkGroup);

  // Subtle festive CNY 2027 lanterns tucked cleanly under main canopy (preserves exact photo silhouette!)
  const pavMega = buildMegaLantern(1.25, 0.9);
  pavMega.position.set(-1.0, 12.6, 8.6);
  group.add(pavMega);

  return group;
}

/** Lot 10 — iconic emerald green banded Bukit Bintang mall with Hutong corner signs */
export function buildLot10(
  textures: ProceduralTexturePack,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const group = new THREE.Group();

  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x0f7a58,
    metalness: 0.38,
    roughness: 0.32,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    map: textures.glassTeal,
    color: 0x8be2c4,
    emissive: 0xffe4b3,
    emissiveIntensity: 0.36,
    metalness: 0.65,
    roughness: 0.16,
  });
  emissiveMaterials.push(glassMat);

  const main = new THREE.Mesh(new THREE.BoxGeometry(24, 19, 22), glassMat);
  main.position.y = 9.5;
  main.castShadow = true;
  main.receiveShadow = true;
  group.add(main);

  // Signature horizontal green bands wrapping Lot 10 facade
  [4.5, 9.5, 14.5, 18.8].forEach((by) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(24.7, 1.4, 22.7), greenMat);
    band.position.y = by;
    group.add(band);
  });

  // Glowing red/white LOT 10 signage
  const lTex = makeSignTexture('LOT 10 · HUTONG', '#14532d', '#fef08a');
  const lMat = new THREE.MeshStandardMaterial({
    map: lTex,
    emissive: 0xffffff,
    emissiveMap: lTex,
    emissiveIntensity: 0.6,
  });
  emissiveMaterials.push(lMat);
  [-1, 1].forEach((side) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(16, 2.8, 0.5), lMat);
    s.position.set(0, 16.5, side * 11.4);
    if (side === -1) s.rotation.y = Math.PI;
    group.add(s);
  });
  const sideS = new THREE.Mesh(new THREE.BoxGeometry(15, 2.8, 0.5), lMat);
  sideS.position.set(12.4, 16.5, 0);
  sideS.rotation.y = Math.PI / 2;
  group.add(sideS);

  // Iconic Lot 10 corner CNY LED billboard
  const lotLed = new THREE.MeshBasicMaterial({ map: buildCNYLedTexture('恭喜发财', '新年快乐', 'gold') });
  const lotScr = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 0.55), lotLed);
  lotScr.position.set(0, 10.6, 11.45);
  group.add(lotScr);

  return group;
}

/** Menara Maybank — iconic stepped dark-bronze keris-hilt landmark tower */
export function buildMenaraMaybank(
  textures: ProceduralTexturePack,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    map: textures.glassBronze,
    color: 0xd4be9b,
    emissive: 0xffd28a,
    emissiveMap: textures.glassBronzeEmissive,
    emissiveIntensity: 0.4,
    metalness: 0.65,
    roughness: 0.25,
  });
  emissiveMaterials.push(bodyMat);

  const goldBand = new THREE.MeshStandardMaterial({ color: 0xf5b82e, metalness: 0.72, roughness: 0.25 });

  const tiers = [
    { w: 28, h: 28, d: 24, y: 14 },
    { w: 22, h: 32, d: 18, y: 44 },
    { w: 15, h: 26, d: 14, y: 73 },
  ];
  tiers.forEach((t) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), bodyMat);
    m.position.y = t.y;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });

  // Yellow-gold Maybank crown fascia
  const crown = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.4, 14.6), goldBand);
  crown.position.y = 85;
  group.add(crown);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(14, 2.4, 0.5),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('MAYBANK', '#f59e0b', '#111827'),
      emissive: 0xfbbf24,
      emissiveIntensity: 0.42,
    }),
  );
  sign.position.set(0, 81.5, 7.2);
  group.add(sign);

  const mbLed = new THREE.MeshBasicMaterial({ map: buildCNYLedTexture('新年快乐', '恭喜发财', 'royal') });
  const mbScr = new THREE.Mesh(new THREE.BoxGeometry(20, 9.2, 0.65), mbLed);
  mbScr.position.set(0, 22, 12.35);
  group.add(mbScr);

  return group;
}

/** Menara TM (Telekom Malaysia) — sweeping parabolic bamboo-shoot silhouette */
export function buildMenaraTM(
  textures: ProceduralTexturePack,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: textures.glassTeal,
    color: 0xb9d8e0,
    emissive: 0xc2f0ff,
    emissiveMap: textures.glassTealEmissive,
    emissiveIntensity: 0.42,
    metalness: 0.78,
    roughness: 0.2,
  });
  emissiveMaterials.push(mat);

  const shape = new THREE.Shape();
  shape.moveTo(-9, 0);
  shape.quadraticCurveTo(-13, 38, -7, 88);
  shape.lineTo(0, 96);
  shape.lineTo(7, 82);
  shape.quadraticCurveTo(13, 34, 9, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 18, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.4 });
  geo.translate(0, 0, -9);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 108, 2.4), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }));
  fin.position.set(0, 54, 9.6);
  group.add(fin);

  return group;
}

/** Berjaya Times Square — massive twin amber commercial & hotel towers */
export function buildBerjayaTimesSquare(
  textures: ProceduralTexturePack,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const group = new THREE.Group();
  const mallMat = new THREE.MeshStandardMaterial({
    map: textures.mallFacade,
    color: 0xf0e1cc,
    roughness: 0.48,
    metalness: 0.14,
  });
  const towerMat = new THREE.MeshStandardMaterial({
    map: textures.glassBronze,
    color: 0xe6cfb2,
    emissive: 0xffd69a,
    emissiveMap: textures.glassBronzeEmissive,
    emissiveIntensity: 0.42,
    metalness: 0.6,
    roughness: 0.25,
  });
  emissiveMaterials.push(towerMat);

  // Massive wide retail podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(40, 18, 24), mallMat);
  podium.position.y = 9;
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  // Twin hotel towers
  [-11, 11].forEach((tx) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(14, 46, 15), towerMat);
    t.position.set(tx, 41, 0);
    t.castShadow = true;
    group.add(t);
  });

  const signTex = makeSignTexture('BERJAYA TIMES SQUARE', '#7c2d12', '#fef3c7');
  const sMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 0.5,
  });
  emissiveMaterials.push(sMat);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(28, 3.2, 0.5), sMat);
  sign.position.set(0, 14.5, 12.3);
  group.add(sign);

  const btsLed = new THREE.MeshBasicMaterial({ map: buildCNYLedTexture('恭喜发财', '新年快乐', 'crimson') });
  const btsScr = new THREE.Mesh(new THREE.BoxGeometry(24, 7.5, 0.6), btsLed);
  btsScr.position.set(0, 8.2, 12.35);
  group.add(btsScr);

  return group;
}

/** Authentic green Malaysian PLUS/AKLEH overhead highway signboard gantry */
export function buildHighwayGantry(label: string, width: number): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 });

  [-1, 1].forEach((side) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 7.6, 8), steelMat);
    post.position.set(side * (width * 0.5 + 0.6), 3.8, 0);
    g.add(post);
  });
  const truss = new THREE.Mesh(new THREE.BoxGeometry(width + 1.8, 0.55, 0.55), steelMat);
  truss.position.y = 7.4;
  g.add(truss);

  const signTex = makeSignTexture(label, '#046c4e', '#f8fafc');
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(Math.min(12, width * 0.72), 2.1, 0.28), signMat);
  panel.position.y = 6.9;
  g.add(panel);

  return g;
}

export interface PlazaTolLaneRig {
  laneIndex: 0 | 1 | 2 | 3;
  mode: 'tng' | 'rfid' | 'smarttag';
  localX: number; // local X across canopy (- = dir B lanes, + = dir A lanes)
  dirSign: 1 | -1; // +1 moves local +Z, -1 moves local -Z
  barrierPivot: THREE.Group;
  statusLightMat: THREE.MeshBasicMaterial;
  alertBanner: THREE.Mesh;
  readerGlowMat: THREE.MeshBasicMaterial;
  angle: number;
  targetAngle: number;
  modeState: 'closed' | 'open' | 'paying' | 'error';
  alertPhase: number;
}

export interface PlazaTolRig {
  group: THREE.Group;
  lanes: PlazaTolLaneRig[];
  dynamicObjects: THREE.Object3D[];
}

/** Authentic 4-lane Malaysian Highway Plaza Tol (T'nG stop-and-pay, RFID/SmartTAG auto-open, animated boom arms, NO BALANCE alert banners) */
export function buildPlazaTol(label: string, roadWidth: number): PlazaTolRig {
  const g = new THREE.Group();
  const canopyW = roadWidth + 8.6;
  const canopyD = 14.0;
  const clearH = 5.6;

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.15 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
  const islandMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.75 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.38 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, metalness: 0.65, roughness: 0.12 });
  const barrierRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const barrierWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

  // Sculpted cantilevered white canopy roof + blue/red Malaysian highway fascia
  const roof = new THREE.Mesh(new THREE.BoxGeometry(canopyW, 0.95, canopyD), whiteMat);
  roof.position.y = clearH + 0.5;
  g.add(roof);

  const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(canopyW + 0.9, 0.38, canopyD + 1.1), blueMat);
  roofCrown.position.y = clearH + 1.1;
  g.add(roofCrown);

  // Overhead Plaza Tol illuminated name signage on both sides
  const tolTex = makeSignTexture(label, '#0f3f7a', '#fef08a');
  const tolMat = new THREE.MeshBasicMaterial({ map: tolTex });
  [-1, 1].forEach((side) => {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(Math.min(canopyW - 2, 18), 1.65, 0.25), tolMat);
    sign.position.set(0, clearH + 2.05, side * (canopyD * 0.5 + 0.1));
    if (side === -1) sign.rotation.y = Math.PI;
    g.add(sign);
  });

  // 4 separated LHT lanes:
  //   Left side  (dirSign = -1, moving local -Z): Lane 0 = T'nG (-5.4), Lane 1 = RFID (-1.9)
  //   Right side (dirSign = +1, moving local +Z): Lane 2 = SmartTAG (+1.9), Lane 3 = T'nG (+5.4)
  const laneSpecs: Array<{
    idx: 0 | 1 | 2 | 3;
    localX: number;
    dirSign: 1 | -1;
    mode: 'tng' | 'rfid' | 'smarttag';
    txt: string;
    bg: string;
    fg: string;
  }> = [
    { idx: 0, localX: -5.4, dirSign: -1, mode: 'tng', txt: "T'nG", bg: '#1d4ed8', fg: '#ffffff' },
    { idx: 1, localX: -1.9, dirSign: -1, mode: 'rfid', txt: 'RFID', bg: '#15803d', fg: '#fef08a' },
    { idx: 2, localX: 1.9, dirSign: 1, mode: 'smarttag', txt: 'SmartTAG', bg: '#eab308', fg: '#0f172a' },
    { idx: 3, localX: 5.4, dirSign: 1, mode: 'tng', txt: "T'nG", bg: '#1d4ed8', fg: '#ffffff' },
  ];

  // Toll concrete islands, operator booths & pillars flanking the 4 lanes
  const islandXs = [-roadWidth * 0.5 - 0.55, -3.65, 0, 3.65, roadWidth * 0.5 + 0.55];
  islandXs.forEach((ix, i) => {
    const islandW = i === 2 ? 1.1 : 0.85;
    const island = new THREE.Mesh(new THREE.BoxGeometry(islandW, 0.45, 11.8), islandMat);
    island.position.set(ix, 0.22, 0);
    g.add(island);

    if (i === 0 || i === 1 || i === 3 || i === 4) {
      const boothBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 2.7), blueMat);
      boothBase.position.set(ix, 0.98, 0);
      g.add(boothBase);

      const boothGlass = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.05, 2.5), glassMat);
      boothGlass.position.set(ix, 2.08, 0);
      g.add(boothGlass);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), goldMat);
      beacon.position.set(ix, 2.7, i <= 1 ? -1.6 : 1.6);
      g.add(beacon);
    } else {
      // Heavy center divider wall separating opposing highway directions
      const div = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.25, 12.6), islandMat);
      div.position.set(0, 0.62, 0);
      g.add(div);
    }

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, clearH, 0.46), steelMat);
    pillar.position.set(ix, clearH * 0.5, 0);
    g.add(pillar);
  });

  // Shared "NO BALANCE!" flashing error banner texture
  const noBalTex = makeSignTexture('NO BALANCE · TOP UP', '#dc2626', '#fef08a');
  const noBalMat = new THREE.MeshBasicMaterial({ map: noBalTex, side: THREE.DoubleSide });

  const lanes: PlazaTolLaneRig[] = [];
  const dynamicObjects: THREE.Object3D[] = [];

  laneSpecs.forEach((spec) => {
    const lTex = makeSignTexture(spec.txt, spec.bg, spec.fg);
    const lMat = new THREE.MeshBasicMaterial({ map: lTex });
    [-1, 1].forEach((side) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.9, 0.24), lMat);
      box.position.set(spec.localX, clearH - 0.12, side * (canopyD * 0.5 + 0.15));
      if (side === -1) box.rotation.y = Math.PI;
      g.add(box);
    });

    // Overhead lane status lamp (green = open/ready, amber = card scanning, red = no balance jam!)
    const statusLightMat = new THREE.MeshBasicMaterial({
      color: spec.mode === 'tng' ? 0xf59e0b : 0x22c55e,
    });
    [-1, 1].forEach((side) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, 0.28), statusLightMat);
      lamp.position.set(spec.localX, clearH - 0.95, side * (canopyD * 0.5 + 0.16));
      g.add(lamp);
      dynamicObjects.push(lamp);
    });

    // Card-reader / RFID overhead scanner pad glow
    const readerGlowMat = new THREE.MeshBasicMaterial({
      color: spec.mode === 'rfid' ? 0x22c55e : spec.mode === 'smarttag' ? 0xfacc15 : 0x38bdf8,
    });
    const readerZ = -spec.dirSign * 1.4;
    if (spec.mode === 'tng') {
      // Roadside Touch 'n Go tap terminal on booth side
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.3, 0.24), steelMat);
      post.position.set(spec.localX + (spec.localX < 0 ? -1.42 : 1.42), 0.72, readerZ);
      g.add(post);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.36), readerGlowMat);
      pad.position.set(spec.localX + (spec.localX < 0 ? -1.42 : 1.42), 1.38, readerZ);
      g.add(pad);
      dynamicObjects.push(pad);
    } else {
      // Overhead RFID/SmartTAG gantry sensor bar
      const sensor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.5), readerGlowMat);
      sensor.position.set(spec.localX, clearH - 0.5, -spec.dirSign * 3.8);
      g.add(sensor);
      dynamicObjects.push(sensor);
    }

    // Animated pivoted boom barrier arm seated on outer edge of each lane
    const hingeX = spec.localX + (spec.localX < 0 ? -1.35 : 1.35);
    const armDir = spec.localX < 0 ? 1 : -1;
    const barrierZ = spec.dirSign * 2.15;
    const barrierPivot = new THREE.Group();
    barrierPivot.position.set(hingeX, 1.05, barrierZ);

    const postBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.1, 0.28), whiteMat);
    postBase.position.set(hingeX, 0.55, barrierZ);
    g.add(postBase);

    const segCount = 5;
    const armLen = 2.65;
    const segLen = armLen / segCount;
    for (let s = 0; s < segCount; s++) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(segLen, 0.13, 0.13),
        s % 2 === 0 ? barrierRedMat : barrierWhiteMat,
      );
      seg.position.set(armDir * (s + 0.5) * segLen, 0, 0);
      barrierPivot.add(seg);
    }
    g.add(barrierPivot);
    dynamicObjects.push(barrierPivot);

    // Overhead flashing "NO BALANCE · TOP UP" alert banner (hidden until jam occurs!)
    const alertBanner = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 0.18), noBalMat);
    alertBanner.position.set(spec.localX, 3.85, -spec.dirSign * 0.5);
    alertBanner.visible = false;
    g.add(alertBanner);
    dynamicObjects.push(alertBanner);

    lanes.push({
      laneIndex: spec.idx,
      mode: spec.mode,
      localX: spec.localX,
      dirSign: spec.dirSign,
      barrierPivot,
      statusLightMat,
      alertBanner,
      readerGlowMat,
      angle: 0,
      targetAngle: spec.mode === 'tng' ? 0 : 1.18,
      modeState: spec.mode === 'tng' ? 'closed' : 'open',
      alertPhase: 0,
    });
  });

  // Festive CNY 2027 red lanterns hung under the Plaza Tol canopy eaves!
  const lGeo = new THREE.SphereGeometry(0.42, 7, 5);
  for (let lx = -canopyW * 0.42; lx <= canopyW * 0.42; lx += 3.2) {
    [-1, 1].forEach((side) => {
      const lant = new THREE.Mesh(lGeo, lanternMat);
      lant.scale.set(1, 0.82, 1);
      lant.position.set(lx, clearH - 0.55, side * (canopyD * 0.45));
      g.add(lant);
    });
  }

  return { group: g, lanes, dynamicObjects };
}

/** Lightweight InstancedMesh crowd of Malaysian commuters for busy LRT/MRT platforms (2 draw calls total!) */
function buildCrowdCommuters(
  count: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  baseY: number,
): THREE.Group {
  const g = new THREE.Group();
  const bodyGeo = new THREE.CylinderGeometry(0.2, 0.24, 1.15, 6);
  const headGeo = new THREE.SphereGeometry(0.16, 6, 5);
  const bodyMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xd9a982 });

  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const heads = new THREE.InstancedMesh(headGeo, headMat, count);
  const palette = [0xdc2626, 0x2563eb, 0x0f766e, 0xf59e0b, 0x7c3aed, 0x334155, 0xec4899, 0x16a34a, 0xe2e8f0];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const px = minX + ((i * 73) % 100) * 0.01 * (maxX - minX);
    const pz = minZ + (((i * 41 + 19) % 100) * 0.01) * (maxZ - minZ);
    const sc = 0.88 + ((i * 17) % 10) * 0.025;
    dummy.position.set(px, baseY + 0.58 * sc, pz);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);

    col.setHex(palette[i % palette.length]);
    bodies.setColorAt(i, col);

    dummy.position.set(px, baseY + 1.32 * sc, pz);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
  }
  bodies.instanceMatrix.needsUpdate = true;
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  bodies.computeBoundingSphere();
  heads.computeBoundingSphere();
  g.add(bodies);
  g.add(heads);
  return g;
}

/** Authentic Malaysian Taman-Taman Perumahan (terraced link houses, bungalows, guardhouse, driveways) */
export function buildTamanNeighborhood(
  taman: {
    name: string;
    centerX: number;
    centerZ: number;
    width: number;
    depth: number;
    houseStyle: 'terrace' | 'bungalow';
    roofColor: number;
    wallColor: number;
    gateSide: 'south' | 'north' | 'west' | 'east';
  },
  textures: ProceduralTexturePack,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(taman.centerX, 0, taman.centerZ);

  const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x383d45, roughness: 0.88 });
  const wallMat = new THREE.MeshStandardMaterial({ color: taman.wallColor, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: taman.roofColor, roughness: 0.7, metalness: 0.08 });
  const gateMat = new THREE.MeshStandardMaterial({ color: 0x2c3440, metalness: 0.6, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x263f4d,
    emissive: 0xffd599,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0xc2beb6, roughness: 0.8 });

  // Suburb green compound lawn
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(taman.width, taman.depth), grassMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = 0.04;
  lawn.receiveShadow = true;
  group.add(lawn);

  // Main residential access road (lorong) running straight through the taman so cars drive in & out!
  const lorong = new THREE.Mesh(new THREE.PlaneGeometry(taman.width + 18, 9.5), roadMat);
  lorong.rotation.x = -Math.PI / 2;
  lorong.position.set(0, 0.06, 0);
  lorong.receiveShadow = true;
  group.add(lorong);

  // Cross-loop residential cul-de-sac street
  const crossLane = new THREE.Mesh(new THREE.PlaneGeometry(9.0, taman.depth - 14), roadMat);
  crossLane.rotation.x = -Math.PI / 2;
  crossLane.position.set(0, 0.065, 0);
  crossLane.receiveShadow = true;
  group.add(crossLane);

  // Perimeter low brick fence walls leaving entrance opening for cars
  const fenceH = 2.0;
  [-1, 1].forEach((side) => {
    const fz = new THREE.Mesh(new THREE.BoxGeometry(taman.width, fenceH, 0.6), wallMat);
    fz.position.set(0, fenceH * 0.5, side * (taman.depth * 0.5));
    fz.castShadow = true;
    group.add(fz);
  });
  const closedX = taman.gateSide === 'east' ? -taman.width * 0.5 : taman.width * 0.5;
  const closedWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, fenceH, taman.depth), wallMat);
  closedWall.position.set(closedX, fenceH * 0.5, 0);
  group.add(closedWall);

  // Entrance wall flanking the guardhouse opening
  const gateX = taman.gateSide === 'east' ? taman.width * 0.5 : -taman.width * 0.5;
  [-1, 1].forEach((side) => {
    const wingLen = (taman.depth - 14) * 0.5;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.7, fenceH + 0.3, wingLen), wallMat);
    wing.position.set(gateX, (fenceH + 0.3) * 0.5, side * (7 + wingLen * 0.5));
    group.add(wing);
  });

  // Pondok Pengawal (Malaysian Taman Security Guardhouse) + Signage Arch
  const guardHouse = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 3.2), wallMat);
  guardHouse.position.set(gateX, 1.6, 6.2);
  guardHouse.castShadow = true;
  group.add(guardHouse);
  const gRoof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.8, 4), roofMat);
  gRoof.rotation.y = Math.PI / 4;
  gRoof.position.set(gateX, 4.1, 6.2);
  group.add(gRoof);

  // Overhead entrance sign arch
  const archSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 1.8, 12.6),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture(taman.name.toUpperCase(), '#14532d', '#fef3c7'),
      emissive: 0xffe4b3,
      emissiveIntensity: 0.18,
    }),
  );
  archSign.position.set(gateX, 4.8, 0);
  group.add(archSign);

  // Open striped boom barrier arm
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 5.2), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
  arm.position.set(gateX, 2.2, 2.4);
  arm.rotation.x = 0.68; // raised up so resident cars flow right in!
  group.add(arm);

  // Helper to build a single Malaysian Double-Storey Terrace or Bungalow House
  const sideClear = 5.4; // keep central crossLane wide open for cars
  const outerPad = 3.2;
  const sideSpan = Math.max(22, taman.width * 0.5 - sideClear - outerPad);
  const housesPerQuad = 5; // 5 west + 5 east = 10 per row × 2 rows = EXACTLY 20 houses per Taman!
  const bayW = sideSpan / housesPerQuad;
  const dynHw = Math.max(4.4, Math.min(taman.houseStyle === 'terrace' ? 7.6 : 8.4, bayW - 0.5));
  const dynHd = taman.houseStyle === 'terrace' ? 10.2 : 11.2;
  const rowZ = Math.min(21, taman.depth * 0.5 - dynHd * 0.5 - 3.6);

  const buildHouse = (hx: number, hz: number, facingZ: number) => {
    const hGroup = new THREE.Group();
    hGroup.position.set(hx, 0, hz);
    if (facingZ < 0) hGroup.rotation.y = Math.PI;

    const hw = dynHw;
    const hd = dynHd;
    const hh = taman.houseStyle === 'terrace' ? 6.4 : 7.3;

    // Concrete driveway apron facing the street
    const drive = new THREE.Mesh(new THREE.PlaneGeometry(hw - 0.7, 4.4), concreteMat);
    drive.rotation.x = -Math.PI / 2;
    drive.position.set(0, 0.08, hd * 0.5 + 2.2);
    hGroup.add(drive);

    // Main double-storey body
    const body = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), wallMat);
    body.position.y = hh * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    hGroup.add(body);

    // Pitched clay-tile roof (4-sided hip roof)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(hw, hd) * 0.78, 3.0, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(hw / Math.max(hw, hd), 1, hd / Math.max(hw, hd));
    roof.position.y = hh + 1.45;
    roof.castShadow = true;
    hGroup.add(roof);

    // Covered car porch awning
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.88, 0.32, 3.8), roofMat);
    porchRoof.position.set(0, 3.1, hd * 0.5 + 1.7);
    hGroup.add(porchRoof);
    [-1, 1].forEach((side) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.1, 0.28), concreteMat);
      col.position.set(side * (hw * 0.38), 1.55, hd * 0.5 + 3.4);
      hGroup.add(col);
    });

    // Upper & lower windows
    const winOff = Math.min(2.1, hw * 0.26);
    [-winOff, winOff].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(Math.min(1.8, hw * 0.28), 1.4, 0.16), glassMat);
      win.position.set(wx, 4.8, hd * 0.5 + 0.08);
      hGroup.add(win);
    });
    const door = new THREE.Mesh(new THREE.BoxGeometry(Math.min(1.4, hw * 0.28), 2.3, 0.18), gateMat);
    door.position.set(0, 1.15, hd * 0.5 + 0.09);
    hGroup.add(door);

    return hGroup;
  };

  // EXACTLY 20 houses per Taman-Taman Perumahan (10 on north row + 10 on south row!)
  const xs: number[] = [];
  for (let i = 0; i < housesPerQuad; i++) {
    const cx = sideClear + (i + 0.5) * bayW;
    xs.push(-cx, cx);
  }
  xs.sort((a, b) => a - b);

  const lanternRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.95,
    roughness: 0.35,
  });
  const lanternGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });
  const sharedLanternGeo = new THREE.SphereGeometry(0.42, 8, 6);
  const sharedCapGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.13, 6);

  xs.forEach((hx) => {
    group.add(buildHouse(hx, -rowZ, 1));
    group.add(buildHouse(hx, rowZ, -1));

    // Pair of festive red lanterns hanging under each house car porch!
    [-1, 1].forEach((row) => {
      const porchZ = row === -1 ? -rowZ + dynHd * 0.5 + 3.0 : rowZ - dynHd * 0.5 - 3.0;
      const lantOff = Math.min(2.1, dynHw * 0.32);
      [-lantOff, lantOff].forEach((ox) => {
        const lant = new THREE.Mesh(sharedLanternGeo, lanternRedMat);
        lant.scale.set(1, 0.82, 1);
        lant.position.set(hx + ox, 2.65, porchZ);
        group.add(lant);
        const cap = new THREE.Mesh(sharedCapGeo, lanternGoldMat);
        cap.position.set(hx + ox, 2.98, porchZ);
        group.add(cap);
      });
    });
  });
  group.userData.houseCount = xs.length * 2; // 20 houses per Taman

  // Festive CNY 2027 Entrance Archway above the Taman guardhouse gate
  const cnyArch = buildCNYArch(13.5, '恭喜发财 · CNY 2027');
  cnyArch.rotation.y = Math.PI / 2;
  cnyArch.position.set(gateX + (taman.gateSide === 'east' ? 1.8 : -1.8), 0, 0);
  group.add(cnyArch);

  // Hero CHOI SHEN (God of Prosperity) greeting visitors inside every Taman-Taman Perumahan!
  const choiShenPlaza = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.9, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 }),
  );
  const csX = taman.gateSide === 'east' ? 16 : -16;
  choiShenPlaza.position.set(csX, 0.11, -10.2);
  group.add(choiShenPlaza);

  const choiShen = buildChoiShenStatue(1.38);
  choiShen.position.set(csX, 0.22, -10.2);
  choiShen.rotation.y = taman.gateSide === 'east' ? Math.PI * 0.3 : -Math.PI * 0.3;
  group.add(choiShen);

  // Second joyful Choi Shen near the opposite side of the lorong
  const choiShen2 = buildChoiShenStatue(0.95);
  choiShen2.position.set(-csX * 0.5, 0.08, 10.0);
  choiShen2.rotation.y = Math.PI;
  group.add(choiShen2);

  // Overhead festive red lantern strings crisscrossing the Taman central lorong
  for (let lx = -38; lx <= 38; lx += 9.5) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 13.0), lanternGoldMat);
    line.position.set(lx, 6.2, 0);
    group.add(line);
    for (let lz = -5.2; lz <= 5.2; lz += 2.6) {
      const l = new THREE.Mesh(sharedLanternGeo, lanternRedMat);
      l.scale.set(0.95, 0.78, 0.95);
      l.position.set(lx, 5.75, lz);
      group.add(l);
    }
  }

  // Cherry Blossom trees + palm trees for rich Malaysian CNY suburb atmosphere
  [
    [csX - 5.5, -10.5],
    [csX + 5.5, -10.5],
    [-csX * 0.5 + 5, 10.2],
  ].forEach(([bx, bz]) => {
    const blossom = buildCherryBlossomTree(0.92);
    blossom.position.set(bx, 0, bz);
    group.add(blossom);
  });

  [-42, 42].forEach((px) => {
    const p = buildPalmTree(7.2);
    p.position.set(px, 0, -34);
    group.add(p);
  });

  return group;
}

/** Sculpted Choi Shen (Cai Shen / God of Prosperity) holding a golden Yuanbao ingot */
export function buildChoiShenStatue(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const crimson = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.38, metalness: 0.12 });
  const deepRed = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.42,
    metalness: 0.82,
    roughness: 0.22,
  });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf3cba8, roughness: 0.55 });
  const black = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 });

  // Octagonal red-and-gold pedestal base
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.8, 0.7, 8), deepRed);
  plinth.position.y = 0.35;
  g.add(plinth);
  const plinthRim = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.14, 8), gold);
  plinthRim.position.y = 0.72;
  g.add(plinthRim);

  // Emperor crimson robe (wide flared skirt + torso + golden sash)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.32, 1.65, 10), crimson);
  skirt.position.y = 1.6;
  g.add(skirt);
  const robeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.65, 2.05), gold);
  robeTrim.position.y = 1.62;
  g.add(robeTrim);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.0, 1.35, 10), crimson);
  torso.position.y = 2.95;
  g.add(torso);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.13, 8, 16), gold);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 2.38;
  g.add(belt);
  const jade = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.18), gold);
  jade.position.set(0, 2.38, 1.0);
  g.add(jade);

  // Wide sleeves holding golden ingot forward
  [-1, 1].forEach((side) => {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.48, 1.1, 8), crimson);
    sleeve.rotation.z = side * 0.65;
    sleeve.rotation.x = 0.6;
    sleeve.position.set(side * 0.85, 2.85, 0.42);
    g.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 8), gold);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.56, 2.68, 0.92);
    g.add(cuff);
  });

  // Glowing golden Yuanbao (lucky sycee ingot)
  const ingotBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 0.58), gold);
  ingotBase.position.set(0, 2.66, 1.12);
  g.add(ingotBase);
  const ingotDome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), gold);
  ingotDome.scale.set(1.25, 0.68, 0.82);
  ingotDome.position.set(0, 2.9, 1.12);
  g.add(ingotDome);
  [-0.55, 0.55].forEach((ox) => {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), gold);
    wing.scale.set(0.85, 1.15, 0.9);
    wing.position.set(ox, 2.86, 1.12);
    g.add(wing);
  });

  // Joyful round head, rosy cheeks, smiling eyes, and iconic long black beard
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), skin);
  head.position.y = 4.02;
  g.add(head);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.95, 8), black);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 3.38, 0.36);
  g.add(beard);
  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.18), black);
  mustache.position.set(0, 3.78, 0.55);
  g.add(mustache);

  // Iconic magistrate winged hat (Wushamao / 乌纱帽) in crimson & gold
  const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.42, 10), crimson);
  hatBase.position.y = 4.58;
  g.add(hatBase);
  const hatCrown = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.62), gold);
  hatCrown.position.set(0, 4.92, -0.04);
  g.add(hatCrown);
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.28), gold);
    ear.position.set(side * 1.0, 4.66, -0.05);
    g.add(ear);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), crimson);
    tip.position.set(side * 1.56, 4.66, -0.05);
    g.add(tip);
  });

  g.scale.setScalar(scale);
  return g;
}

/** Blooming Chinese New Year Plum / Cherry Blossom Tree (梅花) */
export function buildCherryBlossomTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b261b, roughness: 0.92 });
  const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 0.22,
    roughness: 0.72,
  });
  const softPink = new THREE.MeshStandardMaterial({
    color: 0xfbcfe8,
    emissive: 0xf472b6,
    emissiveIntensity: 0.18,
    roughness: 0.75,
  });

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.72, 0.7, 8),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 }),
  );
  pot.position.y = 0.35;
  g.add(pot);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 3.6, 7), trunkMat);
  trunk.position.y = 2.2;
  trunk.rotation.z = 0.08;
  g.add(trunk);

  const puffs: Array<[number, number, number, number, boolean]> = [
    [0, 4.6, 0, 1.35, true],
    [-1.15, 4.1, 0.55, 0.98, false],
    [1.1, 4.2, -0.45, 1.05, true],
    [0.4, 5.15, 0.55, 0.88, false],
    [-0.5, 4.8, -0.75, 0.92, true],
    [1.35, 3.65, 0.65, 0.78, false],
  ];
  puffs.forEach(([x, y, z, r, bright]) => {
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), bright ? pinkMat : softPink);
    p.position.set(x, y, z);
    g.add(p);
  });

  g.scale.setScalar(scale);
  return g;
}

/** Traditional Crimson-and-Gold CNY Street / Taman Overhead Archway */
export function buildCNYArch(width = 14, label = '恭喜发财 · 2027'): THREE.Group {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.38 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    metalness: 0.75,
    roughness: 0.28,
  });
  const lantMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 1.0,
    roughness: 0.35,
  });

  const h = 7.4;
  [-1, 1].forEach((side) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, h, 8), red);
    pillar.position.set(side * (width * 0.5), h * 0.5, 0);
    g.add(pillar);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 1.3), gold);
    base.position.set(side * (width * 0.5), 0.42, 0);
    g.add(base);
  });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(width + 1.8, 1.3, 0.9), red);
  beam.position.set(0, h, 0);
  g.add(beam);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 3.2, 0.55, 2.2), gold);
  roof.position.set(0, h + 0.9, 0);
  g.add(roof);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.72, 1.15, 0.98),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture(label, '#991b1b', '#fde047'),
      emissive: 0xfbbf24,
      emissiveIntensity: 0.35,
    }),
  );
  sign.position.set(0, h, 0);
  g.add(sign);

  // Hanging lanterns under archway
  for (let lx = -width * 0.36; lx <= width * 0.36; lx += width * 0.18) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), lantMat);
    l.scale.set(1, 0.82, 1);
    l.position.set(lx, h - 1.15, 0);
    g.add(l);
  }

  return g;
}

/** Realistic Walk-In Interior Environments (Bigger KL Malls with CNY 2027 Sales & Skydeck) */
export interface MallEscalatorDef {
  id: string;
  x: number; // local X relative to room center
  halfWidth: number;
  startZ: number; // local Z at lower landing
  endZ: number; // local Z at upper landing
  startY: number; // local Y at lower landing
  endY: number; // local Y at upper landing
  fromFloor: number;
  toFloor: number;
  dir: 'up' | 'down'; // travel direction for player auto-ride
  staticRamp?: boolean; // true for walkable stairs/ramps without escalator auto-drift
}

export interface MallStoreDef {
  name: string;
  category: 'fashion' | 'food' | 'cafe' | 'beauty' | 'tech' | 'sports' | 'lifestyle' | 'cinema';
  floor: number;
  floorLabel: string;
  minX: number; // local X bounds relative to room center
  maxX: number;
  minZ: number; // local Z bounds
  maxZ: number;
}

export interface MallWalkAgent {
  x: number;
  z: number;
  y: number;
  dir: 1 | -1;
  minZ: number;
  maxZ: number;
  speed: number;
  phase: number;
  scale: number;
}

export interface MallLandingDeck {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

export interface LionDanceRig {
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  jawGroup: THREE.Group;
  tailGroup: THREE.Group;
  eyelids: THREE.Mesh[];
  legs: THREE.Group[]; // [frontLeft, frontRight, backLeft, backRight]
  baseX: number;
  baseY: number;
  baseZ: number;
  patrolRx: number;
  patrolRz: number;
  speed: number;
  phase: number;
}

export interface InteriorAnimatedProp {
  kind: 'coaster' | 'fountain' | 'holoCube' | 'drummerArm';
  obj: THREE.Object3D;
  phase: number;
  baseY?: number;
  baseH?: number;
}

export interface InteriorRoomRig {
  group: THREE.Group;
  light: THREE.PointLight;
  floorY: number;
  centerX: number;
  centerZ: number;
  halfW: number;
  halfD: number;
  spawnX: number;
  spawnZ: number;
  exitX: number;
  exitZ: number;
  pickupPos?: { x: number; z: number };
  linkDoor?: { x: number; z: number; targetId: 'pavilion' | 'pavilion_parking'; label: string };
  isMultiFloor?: boolean;
  floors?: number[];
  voidHalfW?: number;
  voidHalfD?: number;
  escalators?: MallEscalatorDef[];
  landingDecks?: MallLandingDeck[];
  stores?: MallStoreDef[];
  escalatorSteps?: Array<{
    mesh: THREE.Mesh;
    startZ: number;
    endZ: number;
    startY: number;
    endY: number;
    phase: number;
    dir: 1 | -1;
  }>;
  walkCrowds?: {
    bodies: THREE.InstancedMesh;
    heads: THREE.InstancedMesh;
    bags: THREE.InstancedMesh;
    agents: MallWalkAgent[];
  };
  lionDancers?: THREE.Group[];
  animatedProps?: InteriorAnimatedProp[];
  shopGems?: {
    mesh: THREE.InstancedMesh;
    items: Array<{ x: number; y: number; z: number; phase: number }>;
  };
}

/** Authentic articulated Lion Dance troupe performer for CNY 2027 events */
function buildLionDancer(primaryHex: number, accentHex: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.42 });
  const goldMat = new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.72, roughness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 });

  // Articulated upper body group (bows, rears up, sways during prancing & leaps)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 1.0, 0);
  g.add(bodyGroup);

  // Flowing layered lion cape with ornate trim & golden spine ridge
  const cape = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 2.38), bodyMat);
  cape.position.set(0, 0.34, -0.32);
  bodyGroup.add(cape);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.18, 2.46), goldMat);
  trim.position.set(0, -0.08, -0.32);
  bodyGroup.add(trim);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 2.2), goldMat);
  spine.position.set(0, 0.84, -0.35);
  bodyGroup.add(spine);

  // Wagging tail pivot at rear
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.42, -1.52);
  bodyGroup.add(tailGroup);
  const tailStem = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.58), goldMat);
  tailStem.position.set(0, 0.08, -0.25);
  tailGroup.add(tailStem);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), whiteMat);
  tailTuft.position.set(0, 0.22, -0.58);
  tailGroup.add(tailTuft);

  // Four articulated performer legs (pivoted at hips for marching/kicking animation)
  const makeLeg = (lx: number, lz: number, mat: THREE.Material) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.92, lz);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.84, 6), mat);
    legMesh.position.set(0, -0.42, 0);
    pivot.add(legMesh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.4), darkMat);
    shoe.position.set(0, -0.84, 0.08);
    pivot.add(shoe);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 6), whiteMat);
    cuff.position.set(0, -0.72, 0);
    pivot.add(cuff);
    g.add(pivot);
    return pivot;
  };
  const legs = [
    makeLeg(-0.3, 0.55, goldMat), // frontLeft
    makeLeg(0.3, 0.55, goldMat),  // frontRight
    makeLeg(-0.3, -0.78, bodyMat), // backLeft
    makeLeg(0.3, -0.78, bodyMat),  // backRight
  ];

  // Articulated Lion Head group (nods, tilts, peers around!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.96);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 10), bodyMat);
  skull.scale.set(1.08, 0.95, 1.12);
  skull.position.set(0, 0.16, 0.08);
  headGroup.add(skull);

  // Fluffy golden cheek ruffs & mane collar
  [-0.7, 0.7].forEach((cx) => {
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), whiteMat);
    ruff.position.set(cx, 0.04, 0.12);
    headGroup.add(ruff);
  });
  const maneCollar = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.16, 8, 14), whiteMat);
  maneCollar.position.set(0, 0.08, -0.32);
  headGroup.add(maneCollar);

  // Upper snout & forehead mirror badge + curved ears + golden horn
  const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.34, 0.62), goldMat);
  upperSnout.position.set(0, 0.05, 0.74);
  headGroup.add(upperSnout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), crimsonMat);
  nose.scale.set(1.2, 0.85, 0.9);
  nose.position.set(0, 0.18, 1.02);
  headGroup.add(nose);

  const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 10), goldMat);
  mirror.rotation.x = Math.PI / 2;
  mirror.position.set(0, 0.64, 0.64);
  headGroup.add(mirror);

  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.58, 6), goldMat);
  horn.position.set(0, 1.02, 0.08);
  horn.rotation.x = 0.22;
  headGroup.add(horn);

  [-0.46, 0.46].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 6), goldMat);
    ear.position.set(ex, 0.82, -0.04);
    ear.rotation.z = ex < 0 ? 0.35 : -0.35;
    headGroup.add(ear);
  });

  // Big glossy blinking eyes
  const eyelids: THREE.Mesh[] = [];
  [-0.36, 0.36].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), whiteMat);
    eye.position.set(ex, 0.38, 0.72);
    headGroup.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), darkMat);
    pupil.position.set(ex, 0.38, 0.88);
    headGroup.add(pupil);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.24), bodyMat);
    lid.position.set(ex, 0.52, 0.76);
    lid.scale.y = 0.12;
    headGroup.add(lid);
    eyelids.push(lid);
  });

  // Hinged articulated lower jaw that opens & chomps to the drumbeat!
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.14, 0.44);
  headGroup.add(jawGroup);
  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.56), crimsonMat);
  lowerJaw.position.set(0, -0.05, 0.28);
  jawGroup.add(lowerJaw);
  const chinBeard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.16), whiteMat);
  chinBeard.position.set(0, -0.2, 0.5);
  jawGroup.add(chinBeard);

  const rig: LionDanceRig = {
    bodyGroup,
    headGroup,
    jawGroup,
    tailGroup,
    eyelids,
    legs,
    baseX: 0,
    baseY: 0,
    baseZ: 0,
    patrolRx: 2.6,
    patrolRz: 1.8,
    speed: 1.0,
    phase: 0,
  };
  g.userData.lionRig = rig;
  return g;
}

/** Festive CNY Tanggu barrel drum + animated drummer performing beside the lion dance */
function buildCNYDrummer(animatedProps: InteriorAnimatedProp[], phase: number): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.25 });
  const suitMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xdca982, roughness: 0.7 });

  // Drum stand & giant red barrel drum
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 0.85), goldMat);
  stand.position.set(0, 0.4, 0.55);
  g.add(stand);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.78, 12), redMat);
  drum.position.set(0, 1.08, 0.55);
  g.add(drum);
  const drumTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 12), skinMat);
  drumTop.position.set(0, 1.48, 0.55);
  g.add(drumTop);

  // Drummer figure behind drum
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.18, 6), suitMat);
  torso.position.set(0, 0.62, -0.35);
  g.add(torso);
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), headMat);
  pHead.position.set(0, 1.42, -0.35);
  g.add(pHead);

  [-0.28, 0.28].forEach((ax, idx) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(ax, 1.18, -0.25);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.68), goldMat);
    arm.position.set(0, 0, 0.34);
    armPivot.add(arm);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.5, 6), skinMat);
    stick.rotation.x = Math.PI / 2;
    stick.position.set(0, 0, 0.74);
    armPivot.add(stick);
    g.add(armPivot);
    animatedProps.push({ kind: 'drummerArm', obj: armPivot, phase: phase + idx * Math.PI });
  });

  return g;
}

type MallInteriorKey = 'pavilion' | 'suria' | 'trx' | 'berjaya_ts' | 'low_yat' | 'sungei_wang';

interface MallInteriorTheme {
  floorHex: number;
  wallHex: number;
  trimHex: number;
  accentHex: number;
  skylightHex: number;
  skylightEmissive: number;
  storePartitionHex: number;
  storeFrontLightHex: number;
  floorRoughness: number;
  floorMetalness: number;
  halfW: number;
  halfD: number;
  voidHalfW: number;
  voidHalfD: number;
  stageX: number;
  stageZ: number;
  stageShape: 'circle' | 'oval' | 'diamond' | 'square' | 'hex';
  escalatorOrder: 'south_north' | 'north_south' | 'staggered_trx';
  escalatorX: number;
  ceilingStyle: 'gold_arches' | 'aqua_skylight' | 'wood_slats' | 'carnival_ribs' | 'neon_truss' | 'lantern_canopy';
  kioskLayout: 'corners' | 'west_east_stagger' | 'center_spine' | 'north_bazaar' | 'tech_spine' | 'twin_lane';
  decorStyle: 'cherry' | 'palms' | 'garden' | 'festive_mix' | 'neon_pillars' | 'bazaar_lanterns';
  kioskNames: string[];
  lightHex: number;
  bannerLabels: [string, string, string];
  stageLabel: string;
}

const MALL_INTERIOR_THEMES: Record<MallInteriorKey, MallInteriorTheme> = {
  pavilion: {
    floorHex: 0xf6ecdc,
    wallHex: 0xf0e4ce,
    trimHex: 0xd4a84f,
    accentHex: 0xb91c1c,
    skylightHex: 0xfff5f5,
    skylightEmissive: 0xffe4e6,
    storePartitionHex: 0xe7dfd1,
    storeFrontLightHex: 0xf8fafc,
    floorRoughness: 0.2,
    floorMetalness: 0.16,
    halfW: 48,
    halfD: 54,
    voidHalfW: 20,
    voidHalfD: 36,
    stageX: 0,
    stageZ: -10,
    stageShape: 'circle',
    escalatorOrder: 'south_north',
    escalatorX: 16.5,
    ceilingStyle: 'gold_arches',
    kioskLayout: 'corners',
    decorStyle: 'cherry',
    kioskNames: ['BAK KWA SALE', 'ANG PAO & TEA', 'QIPAO 50% OFF', 'GOLD JEWELRY'],
    lightHex: 0xffe4c4,
    bannerLabels: ['PAVILION KL · CNY 2027 MEGA SALE', '恭喜发财 · COUTURE ATRIUM', '5 FLOORS · FOOD REPUBLIC L4'],
    stageLabel: 'PAVILION · LION DANCE & GALA',
  },
  suria: {
    floorHex: 0xe7f3fa,
    wallHex: 0xdee9f2,
    trimHex: 0x0ea5e9,
    accentHex: 0x0f766e,
    skylightHex: 0xe0f7ff,
    skylightEmissive: 0xbbeeff,
    storePartitionHex: 0xd9e4ed,
    storeFrontLightHex: 0xf8fafc,
    floorRoughness: 0.18,
    floorMetalness: 0.22,
    halfW: 50,
    halfD: 52,
    voidHalfW: 22,
    voidHalfD: 34,
    stageX: 0,
    stageZ: 14,
    stageShape: 'oval',
    escalatorOrder: 'north_south',
    escalatorX: 18.2,
    ceilingStyle: 'aqua_skylight',
    kioskLayout: 'west_east_stagger',
    decorStyle: 'palms',
    kioskNames: ['KLCC SOUVENIRS', 'SKINCARE FAIR', 'CNY HAMPERS', 'MACARON BAR'],
    lightHex: 0xdcf4ff,
    bannerLabels: ['SURIA KLCC · WATERFRONT ATRIUM', 'CNY 2027 · SPRING SYMPHONY', 'SIGNATURES FOOD COURT L4'],
    stageLabel: 'SURIA KLCC · SYMPHONY STAGE',
  },
  trx: {
    floorHex: 0xebe4d6,
    wallHex: 0xe2ddd2,
    trimHex: 0xc8a45e,
    accentHex: 0x065f46,
    skylightHex: 0xf3f7f2,
    skylightEmissive: 0xdcfce7,
    storePartitionHex: 0xdcd7cb,
    storeFrontLightHex: 0xfafaf9,
    floorRoughness: 0.26,
    floorMetalness: 0.12,
    halfW: 45,
    halfD: 56,
    voidHalfW: 16,
    voidHalfD: 38,
    stageX: 0,
    stageZ: 6,
    stageShape: 'diamond',
    escalatorOrder: 'staggered_trx',
    escalatorX: 12.8,
    ceilingStyle: 'wood_slats',
    kioskLayout: 'center_spine',
    decorStyle: 'garden',
    kioskNames: ['MATCHA STUDIO', 'FLORAL BOUTIQUE', 'ARTISAN TEA', 'LUXE WATCHES'],
    lightHex: 0xecfdf5,
    bannerLabels: ['THE EXCHANGE TRX · PARK ATRIUM', 'BOTANICAL CNY 2027 GARDEN', 'ROOFTOP DINING & MARKET L4'],
    stageLabel: 'THE EXCHANGE TRX · CNY GARDEN',
  },
  berjaya_ts: {
    floorHex: 0xfbe8d8,
    wallHex: 0xf1dfd2,
    trimHex: 0xf59e0b,
    accentHex: 0xdc2626,
    skylightHex: 0xfff3e0,
    skylightEmissive: 0xfde68a,
    storePartitionHex: 0xe8d5c8,
    storeFrontLightHex: 0xfff7ed,
    floorRoughness: 0.28,
    floorMetalness: 0.1,
    halfW: 52,
    halfD: 54,
    voidHalfW: 23,
    voidHalfD: 35,
    stageX: 0,
    stageZ: 16,
    stageShape: 'square',
    escalatorOrder: 'south_north',
    escalatorX: 19.2,
    ceilingStyle: 'carnival_ribs',
    kioskLayout: 'north_bazaar',
    decorStyle: 'festive_mix',
    kioskNames: ['THEME PARK PASS', 'COTTON CANDY', 'ARCADE TOKENS', 'CNY TOY FAIR'],
    lightHex: 0xffedd5,
    bannerLabels: ['BERJAYA TIMES SQUARE · THEME PARK', 'INDOOR COASTER · CNY CARNIVAL', '5 FLOORS · BOWLING & CINEMA'],
    stageLabel: 'TIMES SQUARE · CARNIVAL STAGE',
  },
  low_yat: {
    floorHex: 0x202736,
    wallHex: 0x2a3547,
    trimHex: 0x38bdf8,
    accentHex: 0x2563eb,
    skylightHex: 0x1e293b,
    skylightEmissive: 0x0284c7,
    storePartitionHex: 0x334155,
    storeFrontLightHex: 0x1e293b,
    floorRoughness: 0.22,
    floorMetalness: 0.45,
    halfW: 44,
    halfD: 54,
    voidHalfW: 15,
    voidHalfD: 36,
    stageX: 0,
    stageZ: -16,
    stageShape: 'hex',
    escalatorOrder: 'north_south',
    escalatorX: 12.0,
    ceilingStyle: 'neon_truss',
    kioskLayout: 'tech_spine',
    decorStyle: 'neon_pillars',
    kioskNames: ['GPU CLEARANCE', 'MECH KEYBOARDS', 'PHONE REPAIR', 'VR & ESPORTS'],
    lightHex: 0xbae6fd,
    bannerLabels: ['PLAZA LOW YAT · KL IT & GAMING HUB', 'CNY 2027 TECH MEGA DEALS', 'ESPORTS ARENA & PC RIGS L4'],
    stageLabel: 'LOW YAT · ESPORTS & LION SHOW',
  },
  sungei_wang: {
    floorHex: 0xf4e1e8,
    wallHex: 0xefe0d6,
    trimHex: 0xf43f5e,
    accentHex: 0xbe123c,
    skylightHex: 0xfff1f2,
    skylightEmissive: 0xfecdd3,
    storePartitionHex: 0xe7d4da,
    storeFrontLightHex: 0xfff1f2,
    floorRoughness: 0.32,
    floorMetalness: 0.08,
    halfW: 46,
    halfD: 52,
    voidHalfW: 18,
    voidHalfD: 33,
    stageX: -2,
    stageZ: -18,
    stageShape: 'circle',
    escalatorOrder: 'staggered_trx',
    escalatorX: 14.8,
    ceilingStyle: 'lantern_canopy',
    kioskLayout: 'twin_lane',
    decorStyle: 'bazaar_lanterns',
    kioskNames: ['RETRO STREETWEAR', 'NAIL & BEAUTY', 'BUBBLE TEA', 'THRIFT & VINYL', 'CNY COOKIES', 'PHONE CASES'],
    lightHex: 0xffe4e6,
    bannerLabels: ['SUNGEI WANG · JUMPA BAZAAR', '恭喜发财 · RETRO CNY MARKET', 'STREET FOOD & ARCADE L4'],
    stageLabel: 'SUNGEI WANG · STREET GALA',
  },
};

const MALAYSIAN_MALL_STORES: Record<
  MallInteriorKey,
  Array<Array<{ name: string; color: string; category: MallStoreDef['category'] }>>
> = {
  pavilion: [
    // G — Flagship, Cafes & Dining
    [
      { name: 'PADINI', color: '#111827', category: 'fashion' },
      { name: 'H&M', color: '#991b1b', category: 'fashion' },
      { name: 'ORIENTAL KOPI', color: '#7f1d1d', category: 'cafe' },
      { name: 'STARBUCKS', color: '#14532d', category: 'cafe' },
      { name: 'ZUS COFFEE', color: '#1e3a8a', category: 'cafe' },
      { name: 'DIN TAI FUNG', color: '#92400e', category: 'food' },
      { name: 'CHAGEE', color: '#7c2d12', category: 'cafe' },
      { name: 'ROLEX', color: '#064e3b', category: 'lifestyle' },
      { name: 'SEPHORA', color: '#09090b', category: 'beauty' },
      { name: 'UNIQLO', color: '#dc2626', category: 'fashion' },
      { name: 'HAI DI LAO', color: '#991b1b', category: 'food' },
      { name: 'TEALIVE', color: '#4c1d95', category: 'cafe' },
    ],
    // L1 — Fashion Street
    [
      { name: 'H&M', color: '#b91c1c', category: 'fashion' },
      { name: 'PADINI CONCEPT', color: '#18181b', category: 'fashion' },
      { name: 'COTTON ON', color: '#334155', category: 'fashion' },
      { name: 'ZARA', color: '#0f172a', category: 'fashion' },
      { name: 'MANGO', color: '#3f3f46', category: 'fashion' },
      { name: 'PULL & BEAR', color: '#1f2937', category: 'fashion' },
      { name: 'UNIQLO', color: '#dc2626', category: 'fashion' },
      { name: 'PARKSON', color: '#0f766e', category: 'lifestyle' },
      { name: 'CHARLES & KEITH', color: '#27272a', category: 'fashion' },
      { name: 'BONIA', color: '#78350f', category: 'fashion' },
      { name: 'BRANDS OUTLET', color: '#1d4ed8', category: 'fashion' },
      { name: 'VINCCI', color: '#831843', category: 'fashion' },
    ],
    // L2 — Beauty, Books, Tech & Variety
    [
      { name: 'SEPHORA', color: '#09090b', category: 'beauty' },
      { name: 'WATSONS', color: '#0d9488', category: 'beauty' },
      { name: 'GUARDIAN', color: '#ea580c', category: 'beauty' },
      { name: 'POPULAR', color: '#b91c1c', category: 'lifestyle' },
      { name: 'MR. DIY', color: '#ca8a04', category: 'lifestyle' },
      { name: 'DAISO', color: '#be185d', category: 'lifestyle' },
      { name: 'APPLE STORE', color: '#1e293b', category: 'tech' },
      { name: 'HARVEY NORMAN', color: '#1e3a8a', category: 'tech' },
      { name: 'SAMSUNG', color: '#1d4ed8', category: 'tech' },
      { name: 'MINISO', color: '#dc2626', category: 'lifestyle' },
      { name: 'BATH & BODY', color: '#1e40af', category: 'beauty' },
      { name: 'FAMILY MART', color: '#0284c7', category: 'food' },
    ],
    // L3 — Sports, Shoes & Watches
    [
      { name: 'NIKE', color: '#09090b', category: 'sports' },
      { name: 'ADIDAS', color: '#111827', category: 'sports' },
      { name: 'JD SPORTS', color: '#18181b', category: 'sports' },
      { name: 'PUMA', color: '#7f1d1d', category: 'sports' },
      { name: 'SKECHERS', color: '#1e3a8a', category: 'sports' },
      { name: 'NEW BALANCE', color: '#991b1b', category: 'sports' },
      { name: 'PANDORA', color: '#831843', category: 'lifestyle' },
      { name: 'SWATCH', color: '#dc2626', category: 'lifestyle' },
      { name: 'FOSSIL', color: '#78350f', category: 'lifestyle' },
      { name: 'DECATHLON', color: '#0369a1', category: 'sports' },
      { name: 'VANS', color: '#18181b', category: 'sports' },
      { name: 'POH KONG', color: '#92400e', category: 'lifestyle' },
    ],
    // L4 — Food Court, Restaurants & Cinema
    [
      { name: 'HAI DI LAO', color: '#991b1b', category: 'food' },
      { name: 'DIN TAI FUNG', color: '#92400e', category: 'food' },
      { name: 'OLDTOWN COFFEE', color: '#78350f', category: 'cafe' },
      { name: 'NANDO\'S', color: '#7f1d1d', category: 'food' },
      { name: 'SUSHI KING', color: '#b45309', category: 'food' },
      { name: 'GSC CINEMA', color: '#713f12', category: 'cinema' },
      { name: 'SECRET RECIPE', color: '#111827', category: 'cafe' },
      { name: 'SUSHIRAMA', color: '#b91c1c', category: 'food' },
      { name: 'MIXUE', color: '#dc2626', category: 'cafe' },
      { name: 'KOPI KENANGAN', color: '#1f2937', category: 'cafe' },
      { name: 'MCDONALD\'S', color: '#991b1b', category: 'food' },
      { name: 'KFC', color: '#7f1d1d', category: 'food' },
    ],
  ],
  suria: [
    [
      { name: 'UNIQLO', color: '#dc2626', category: 'fashion' },
      { name: 'PADINI', color: '#111827', category: 'fashion' },
      { name: 'H&M', color: '#991b1b', category: 'fashion' },
      { name: 'ORIENTAL KOPI', color: '#7f1d1d', category: 'cafe' },
      { name: 'ZUS COFFEE', color: '#1e3a8a', category: 'cafe' },
      { name: 'CHAGEE', color: '#7c2d12', category: 'cafe' },
      { name: 'STARBUCKS', color: '#14532d', category: 'cafe' },
      { name: 'DIOR', color: '#18181b', category: 'beauty' },
      { name: 'LOUIS VUITTON', color: '#451a03', category: 'fashion' },
      { name: 'SEPHORA', color: '#09090b', category: 'beauty' },
      { name: 'MADAM KWAN\'S', color: '#92400e', category: 'food' },
      { name: 'TEALIVE', color: '#4c1d95', category: 'cafe' },
    ],
    [
      { name: 'ZARA', color: '#0f172a', category: 'fashion' },
      { name: 'PADINI', color: '#111827', category: 'fashion' },
      { name: 'COTTON ON', color: '#334155', category: 'fashion' },
      { name: 'H&M', color: '#b91c1c', category: 'fashion' },
      { name: 'MANGO', color: '#3f3f46', category: 'fashion' },
      { name: 'CHARLES & KEITH', color: '#27272a', category: 'fashion' },
      { name: 'ISETAN', color: '#0f766e', category: 'lifestyle' },
      { name: 'PARKSON', color: '#1e40af', category: 'lifestyle' },
      { name: 'UNIQLO', color: '#dc2626', category: 'fashion' },
      { name: 'BONIA', color: '#78350f', category: 'fashion' },
      { name: 'BRANDS OUTLET', color: '#1d4ed8', category: 'fashion' },
      { name: 'VINCCI', color: '#831843', category: 'fashion' },
    ],
    [
      { name: 'KINOKUNIYA', color: '#1e3a8a', category: 'lifestyle' },
      { name: 'WATSONS', color: '#0d9488', category: 'beauty' },
      { name: 'GUARDIAN', color: '#ea580c', category: 'beauty' },
      { name: 'MR. DIY', color: '#ca8a04', category: 'lifestyle' },
      { name: 'DAISO', color: '#be185d', category: 'lifestyle' },
      { name: 'POPULAR', color: '#b91c1c', category: 'lifestyle' },
      { name: 'APPLE KLCC', color: '#1e293b', category: 'tech' },
      { name: 'SONY STORE', color: '#0f172a', category: 'tech' },
      { name: 'SAMSUNG', color: '#1d4ed8', category: 'tech' },
      { name: 'MINISO', color: '#dc2626', category: 'lifestyle' },
      { name: 'BATH & BODY', color: '#1e40af', category: 'beauty' },
      { name: 'FAMILY MART', color: '#0284c7', category: 'food' },
    ],
    [
      { name: 'NIKE', color: '#09090b', category: 'sports' },
      { name: 'ADIDAS', color: '#111827', category: 'sports' },
      { name: 'JD SPORTS', color: '#18181b', category: 'sports' },
      { name: 'PUMA', color: '#7f1d1d', category: 'sports' },
      { name: 'NEW BALANCE', color: '#991b1b', category: 'sports' },
      { name: 'SKECHERS', color: '#1e3a8a', category: 'sports' },
      { name: 'TOMEI', color: '#92400e', category: 'lifestyle' },
      { name: 'HABIB', color: '#7c2d12', category: 'lifestyle' },
      { name: 'PANDORA', color: '#831843', category: 'lifestyle' },
      { name: 'FOSSIL', color: '#78350f', category: 'lifestyle' },
      { name: 'SWATCH', color: '#dc2626', category: 'lifestyle' },
      { name: 'POH KONG', color: '#92400e', category: 'lifestyle' },
    ],
    [
      { name: 'MADAM KWAN\'S', color: '#92400e', category: 'food' },
      { name: 'DIN TAI FUNG', color: '#991b1b', category: 'food' },
      { name: 'SIGNATURES', color: '#b45309', category: 'food' },
      { name: 'OLDTOWN COFFEE', color: '#78350f', category: 'cafe' },
      { name: 'SUSHI KING', color: '#b91c1c', category: 'food' },
      { name: 'TGV CINEMAS', color: '#7f1d1d', category: 'cinema' },
      { name: 'NANDO\'S', color: '#991b1b', category: 'food' },
      { name: 'SECRET RECIPE', color: '#111827', category: 'cafe' },
      { name: 'MIXUE', color: '#dc2626', category: 'cafe' },
      { name: 'KOPI KENANGAN', color: '#1f2937', category: 'cafe' },
      { name: 'MCDONALD\'S', color: '#991b1b', category: 'food' },
      { name: 'KFC', color: '#7f1d1d', category: 'food' },
    ],
  ],
  trx: [
    [
      { name: 'APPLE TRX', color: '#0f172a', category: 'tech' },
      { name: 'SEPHORA', color: '#09090b', category: 'beauty' },
      { name: 'H&M', color: '#991b1b', category: 'fashion' },
      { name: 'PADINI', color: '#111827', category: 'fashion' },
      { name: 'UNIQLO', color: '#dc2626', category: 'fashion' },
      { name: 'ORIENTAL KOPI', color: '#7f1d1d', category: 'cafe' },
      { name: 'ZUS COFFEE', color: '#1e3a8a', category: 'cafe' },
      { name: 'CHAGEE', color: '#7c2d12', category: 'cafe' },
      { name: 'STARBUCKS', color: '#14532d', category: 'cafe' },
      { name: 'SHAKE SHACK', color: '#166534', category: 'food' },
      { name: 'DIOR BEAUTY', color: '#18181b', category: 'beauty' },
      { name: 'TEALIVE', color: '#4c1d95', category: 'cafe' },
    ],
    [
      { name: 'ZARA', color: '#0f172a', category: 'fashion' },
      { name: 'H&M', color: '#b91c1c', category: 'fashion' },
      { name: 'PADINI CONCEPT', color: '#18181b', category: 'fashion' },
      { name: 'COTTON ON', color: '#334155', category: 'fashion' },
      { name: 'UNIQLO', color: '#dc2626', category: 'fashion' },
      { name: 'SEIBU', color: '#0f766e', category: 'lifestyle' },
      { name: 'CHARLES & KEITH', color: '#27272a', category: 'fashion' },
      { name: 'GENTLE MONSTER', color: '#111827', category: 'fashion' },
      { name: 'MANGO', color: '#3f3f46', category: 'fashion' },
      { name: 'BONIA', color: '#78350f', category: 'fashion' },
      { name: 'BRANDS OUTLET', color: '#1d4ed8', category: 'fashion' },
      { name: 'VINCCI', color: '#831843', category: 'fashion' },
    ],
    [
      { name: 'APPLE TRX', color: '#1e293b', category: 'tech' },
      { name: 'WATSONS', color: '#0d9488', category: 'beauty' },
      { name: 'GUARDIAN', color: '#ea580c', category: 'beauty' },
      { name: 'MR. DIY', color: '#ca8a04', category: 'lifestyle' },
      { name: 'DAISO', color: '#be185d', category: 'lifestyle' },
      { name: 'POPULAR', color: '#b91c1c', category: 'lifestyle' },
      { name: 'HARVEY NORMAN', color: '#1e3a8a', category: 'tech' },
      { name: 'SAMSUNG', color: '#1d4ed8', category: 'tech' },
      { name: 'DYSON', color: '#334155', category: 'tech' },
      { name: 'MINISO', color: '#dc2626', category: 'lifestyle' },
      { name: 'BATH & BODY', color: '#1e40af', category: 'beauty' },
      { name: 'FAMILY MART', color: '#0284c7', category: 'food' },
    ],
    [
      { name: 'NIKE', color: '#09090b', category: 'sports' },
      { name: 'ADIDAS', color: '#111827', category: 'sports' },
      { name: 'JD SPORTS', color: '#18181b', category: 'sports' },
      { name: 'LULULEMON', color: '#991b1b', category: 'sports' },
      { name: 'NEW BALANCE', color: '#7f1d1d', category: 'sports' },
      { name: 'PUMA', color: '#1f2937', category: 'sports' },
      { name: 'PANDORA', color: '#831843', category: 'lifestyle' },
      { name: 'FOSSIL', color: '#78350f', category: 'lifestyle' },
      { name: 'TOMEI', color: '#92400e', category: 'lifestyle' },
      { name: 'SWATCH', color: '#dc2626', category: 'lifestyle' },
      { name: 'SKECHERS', color: '#1e3a8a', category: 'sports' },
      { name: 'POH KONG', color: '#92400e', category: 'lifestyle' },
    ],
    [
      { name: 'DIN TAI FUNG', color: '#92400e', category: 'food' },
      { name: 'HAI DI LAO', color: '#991b1b', category: 'food' },
      { name: 'OLDTOWN COFFEE', color: '#78350f', category: 'cafe' },
      { name: 'NANDO\'S', color: '#7f1d1d', category: 'food' },
      { name: 'SUSHI KING', color: '#b45309', category: 'food' },
      { name: 'AURUM CINEMA', color: '#713f12', category: 'cinema' },
      { name: 'SECRET RECIPE', color: '#111827', category: 'cafe' },
      { name: 'SHAKE SHACK', color: '#166534', category: 'food' },
      { name: 'MIXUE', color: '#dc2626', category: 'cafe' },
      { name: 'KOPI KENANGAN', color: '#1f2937', category: 'cafe' },
      { name: 'MCDONALD\'S', color: '#991b1b', category: 'food' },
      { name: 'KFC', color: '#7f1d1d', category: 'food' },
    ],
  ],
  berjaya_ts: [
    // G — Theme Park Entrance, Cafes & Fashion
    [
      { name: 'H&M', color: '#991b1b', category: 'fashion' },
      { name: 'UNIQLO', color: '#dc2626', category: 'fashion' },
      { name: 'PADINI', color: '#111827', category: 'fashion' },
      { name: 'STARBUCKS', color: '#14532d', category: 'cafe' },
      { name: 'ZUS COFFEE', color: '#1e3a8a', category: 'cafe' },
      { name: 'ORIENTAL KOPI', color: '#7f1d1d', category: 'cafe' },
      { name: 'TEALIVE', color: '#4c1d95', category: 'cafe' },
      { name: 'MIXUE', color: '#dc2626', category: 'cafe' },
      { name: 'WATSONS', color: '#0d9488', category: 'beauty' },
      { name: 'GUARDIAN', color: '#ea580c', category: 'beauty' },
      { name: 'OLDTOWN COFFEE', color: '#78350f', category: 'cafe' },
      { name: 'MCDONALD\'S', color: '#991b1b', category: 'food' },
    ],
    // L1 — Fashion & Youth Street
    [
      { name: 'COTTON ON', color: '#334155', category: 'fashion' },
      { name: 'BRANDS OUTLET', color: '#1d4ed8', category: 'fashion' },
      { name: 'VINCCI', color: '#831843', category: 'fashion' },
      { name: 'BONIA', color: '#78350f', category: 'fashion' },
      { name: 'POPULAR', color: '#b91c1c', category: 'lifestyle' },
      { name: 'MINISO', color: '#dc2626', category: 'lifestyle' },
      { name: 'DAISO', color: '#be185d', category: 'lifestyle' },
      { name: 'MR. DIY', color: '#ca8a04', category: 'lifestyle' },
      { name: 'KKV', color: '#f59e0b', category: 'lifestyle' },
      { name: 'SEPHORA', color: '#09090b', category: 'beauty' },
      { name: 'MANGO', color: '#3f3f46', category: 'fashion' },
      { name: 'POH KONG', color: '#92400e', category: 'lifestyle' },
    ],
    // L2 — Indoor Theme Park & Arcade Wing
    [
      { name: 'THEME PARK GATE', color: '#9a3412', category: 'cinema' },
      { name: 'ODYSSEY COASTER', color: '#b91c1c', category: 'cinema' },
      { name: 'COSMO\'S WORLD', color: '#6d28d9', category: 'cinema' },
      { name: 'VR ARENA', color: '#1e3a8a', category: 'tech' },
      { name: 'CLAW ARCADE', color: '#be185d', category: 'lifestyle' },
      { name: 'BOWLING KL', color: '#0f766e', category: 'sports' },
      { name: 'POPCORN STAND', color: '#d97706', category: 'food' },
      { name: 'FAMILY MART', color: '#0284c7', category: 'food' },
      { name: '7-ELEVEN', color: '#15803d', category: 'food' },
      { name: 'CHAGEE', color: '#7c2d12', category: 'cafe' },
      { name: 'SECRET RECIPE', color: '#111827', category: 'cafe' },
      { name: 'KFC', color: '#7f1d1d', category: 'food' },
    ],
    // L3 — Sports, Sneakers & Lifestyle
    [
      { name: 'NIKE', color: '#09090b', category: 'sports' },
      { name: 'ADIDAS', color: '#111827', category: 'sports' },
      { name: 'JD SPORTS', color: '#18181b', category: 'sports' },
      { name: 'PUMA', color: '#7f1d1d', category: 'sports' },
      { name: 'SKECHERS', color: '#1e3a8a', category: 'sports' },
      { name: 'NEW BALANCE', color: '#991b1b', category: 'sports' },
      { name: 'SONY STORE', color: '#0f172a', category: 'tech' },
      { name: 'SAMSUNG', color: '#1d4ed8', category: 'tech' },
      { name: 'TOMEI', color: '#92400e', category: 'lifestyle' },
      { name: 'FOSSIL', color: '#78350f', category: 'lifestyle' },
      { name: 'SWATCH', color: '#dc2626', category: 'lifestyle' },
      { name: 'BATA', color: '#b91c1c', category: 'fashion' },
    ],
    // L4 — Food Court & Cinema
    [
      { name: 'TASTE OF ASIA', color: '#92400e', category: 'food' },
      { name: 'GSC MAXX', color: '#1e293b', category: 'cinema' },
      { name: 'DIN TAI FUNG', color: '#991b1b', category: 'food' },
      { name: 'SUSHI KING', color: '#b45309', category: 'food' },
      { name: 'NANDO\'S', color: '#7f1d1d', category: 'food' },
      { name: 'CHICKEN RICE SHOP', color: '#d97706', category: 'food' },
      { name: 'KENNY ROGERS', color: '#991b1b', category: 'food' },
      { name: 'A&W', color: '#9a3412', category: 'food' },
      { name: 'PIZZA HUT', color: '#b91c1c', category: 'food' },
      { name: 'KOPI KENANGAN', color: '#1f2937', category: 'cafe' },
      { name: 'BOOST JUICE', color: '#15803d', category: 'cafe' },
      { name: 'DUNKIN\'', color: '#db2777', category: 'cafe' },
    ],
  ],
  low_yat: [
    // G — Flagship Tech & Mobile Concourse
    [
      { name: 'APPLE ZONE', color: '#0f172a', category: 'tech' },
      { name: 'SAMSUNG', color: '#1d4ed8', category: 'tech' },
      { name: 'HUAWEI', color: '#b91c1c', category: 'tech' },
      { name: 'XIAOMI', color: '#ea580c', category: 'tech' },
      { name: 'OPPO', color: '#15803d', category: 'tech' },
      { name: 'VIVO', color: '#1e40af', category: 'tech' },
      { name: 'ASUS ROG', color: '#991b1b', category: 'tech' },
      { name: 'LENOVO', color: '#7f1d1d', category: 'tech' },
      { name: 'STARBUCKS', color: '#14532d', category: 'cafe' },
      { name: 'ZUS COFFEE', color: '#1e3a8a', category: 'cafe' },
      { name: 'FAMILY MART', color: '#0284c7', category: 'food' },
      { name: 'TEALIVE', color: '#4c1d95', category: 'cafe' },
    ],
    // L1 — Laptops & Ultrabooks
    [
      { name: 'DELL', color: '#1e3a8a', category: 'tech' },
      { name: 'HP STORE', color: '#0369a1', category: 'tech' },
      { name: 'ACER PREDATOR', color: '#0f766e', category: 'tech' },
      { name: 'MSI GAMING', color: '#991b1b', category: 'tech' },
      { name: 'MACBOOK HUB', color: '#18181b', category: 'tech' },
      { name: 'SURFACE SHOP', color: '#334155', category: 'tech' },
      { name: 'ROZER TECH', color: '#166534', category: 'tech' },
      { name: 'THUNDER MATCH', color: '#1e40af', category: 'tech' },
      { name: 'ALL IT', color: '#b91c1c', category: 'tech' },
      { name: 'VIEWNET', color: '#0e7490', category: 'tech' },
      { name: 'SRI COMPUTERS', color: '#1e3a5f', category: 'tech' },
      { name: 'C-ZONE', color: '#3730a3', category: 'tech' },
    ],
    // L2 — Custom PC & GPU Street
    [
      { name: 'PC ZONE', color: '#0f172a', category: 'tech' },
      { name: 'NVIDIA HUB', color: '#166534', category: 'tech' },
      { name: 'AMD RYZEN', color: '#9a3412', category: 'tech' },
      { name: 'INTEL ARC', color: '#1d4ed8', category: 'tech' },
      { name: 'CORSAIR', color: '#ca8a04', category: 'tech' },
      { name: 'NZXT LAB', color: '#4c1d95', category: 'tech' },
      { name: 'IDEAL TECH', color: '#1e3a8a', category: 'tech' },
      { name: 'COMPUBYTE', color: '#334155', category: 'tech' },
      { name: 'JAYACOM', color: '#0f766e', category: 'tech' },
      { name: 'MR. DIY', color: '#ca8a04', category: 'lifestyle' },
      { name: 'MINISO', color: '#dc2626', category: 'lifestyle' },
      { name: 'MIXUE', color: '#dc2626', category: 'cafe' },
    ],
    // L3 — Gaming Gear, Audio & Cameras
    [
      { name: 'RAZER', color: '#15803d', category: 'tech' },
      { name: 'LOGITECH G', color: '#0284c7', category: 'tech' },
      { name: 'STEELSERIES', color: '#ea580c', category: 'tech' },
      { name: 'SONY ALPHA', color: '#0f172a', category: 'tech' },
      { name: 'CANON KL', color: '#991b1b', category: 'tech' },
      { name: 'FUJIFILM', color: '#166534', category: 'tech' },
      { name: 'AUDIO HOUSE', color: '#1e293b', category: 'tech' },
      { name: 'GAMING HUB', color: '#6d28d9', category: 'cinema' },
      { name: 'PS5 LOUNGE', color: '#1e40af', category: 'cinema' },
      { name: 'GADGET FIX', color: '#475569', category: 'tech' },
      { name: 'PHONE DOCTOR', color: '#0e7490', category: 'tech' },
      { name: 'DJI DRONES', color: '#18181b', category: 'tech' },
    ],
    // L4 — Kopitiam, Food & Repairs
    [
      { name: 'OLDTOWN COFFEE', color: '#78350f', category: 'cafe' },
      { name: 'ORIENTAL KOPI', color: '#7f1d1d', category: 'cafe' },
      { name: 'MCDONALD\'S', color: '#991b1b', category: 'food' },
      { name: 'KFC', color: '#7f1d1d', category: 'food' },
      { name: 'SUSHI KING', color: '#b45309', category: 'food' },
      { name: 'FOOD AVENUE', color: '#b91c1c', category: 'food' },
      { name: 'CHAGEE', color: '#7c2d12', category: 'cafe' },
      { name: 'SECRET RECIPE', color: '#111827', category: 'cafe' },
      { name: 'PC REPAIR PRO', color: '#334155', category: 'tech' },
      { name: 'DATA RECOVERY', color: '#1e3a8a', category: 'tech' },
      { name: 'KOPI KENANGAN', color: '#1f2937', category: 'cafe' },
      { name: '7-ELEVEN', color: '#15803d', category: 'food' },
    ],
  ],
  sungei_wang: [
    // G — Bukit Bintang Bazaar & JUMPA
    [
      { name: 'JUMPA ANNEX', color: '#be185d', category: 'fashion' },
      { name: 'PARKSON', color: '#0f766e', category: 'lifestyle' },
      { name: 'PADINI', color: '#111827', category: 'fashion' },
      { name: 'UNIQLO', color: '#dc2626', category: 'fashion' },
      { name: 'WATSONS', color: '#0d9488', category: 'beauty' },
      { name: 'GUARDIAN', color: '#ea580c', category: 'beauty' },
      { name: 'OLDTOWN', color: '#78350f', category: 'cafe' },
      { name: 'TEALIVE', color: '#4c1d95', category: 'cafe' },
      { name: 'MIXUE', color: '#dc2626', category: 'cafe' },
      { name: 'ZUS COFFEE', color: '#1e3a8a', category: 'cafe' },
      { name: 'FAMILY MART', color: '#0284c7', category: 'food' },
      { name: 'STARBUCKS', color: '#14532d', category: 'cafe' },
    ],
    // L1 — Streetwear & Local Boutiques
    [
      { name: 'BB STREETWEAR', color: '#991b1b', category: 'fashion' },
      { name: 'VINCCI', color: '#831843', category: 'fashion' },
      { name: 'BRANDS OUTLET', color: '#1d4ed8', category: 'fashion' },
      { name: 'COTTON ON', color: '#334155', category: 'fashion' },
      { name: 'QIPAO STUDIO', color: '#b91c1c', category: 'fashion' },
      { name: 'RETRO VINTAGE', color: '#7c2d12', category: 'fashion' },
      { name: 'BONIA', color: '#78350f', category: 'fashion' },
      { name: 'MINISO', color: '#dc2626', category: 'lifestyle' },
      { name: 'MR. DIY', color: '#ca8a04', category: 'lifestyle' },
      { name: 'DAISO', color: '#be185d', category: 'lifestyle' },
      { name: 'POPULAR', color: '#b91c1c', category: 'lifestyle' },
      { name: 'K-STYLE HUB', color: '#4c1d95', category: 'fashion' },
    ],
    // L2 — Beauty, Anime & Collectibles
    [
      { name: 'ANIME HOUSE', color: '#6d28d9', category: 'lifestyle' },
      { name: 'TOYS & FIGURES', color: '#db2777', category: 'lifestyle' },
      { name: 'NAIL & BEAUTY', color: '#be185d', category: 'beauty' },
      { name: 'HAIR SALON KL', color: '#334155', category: 'beauty' },
      { name: 'OPTICAL 88', color: '#0f766e', category: 'lifestyle' },
      { name: 'WATCH BAZAAR', color: '#92400e', category: 'lifestyle' },
      { name: 'PHONE CASES', color: '#0284c7', category: 'tech' },
      { name: 'K-BEAUTY', color: '#e11d48', category: 'beauty' },
      { name: 'SOUVENIR KL', color: '#b45309', category: 'lifestyle' },
      { name: 'CHAGEE', color: '#7c2d12', category: 'cafe' },
      { name: 'AUNTIE ANNE\'S', color: '#1e3a8a', category: 'food' },
      { name: 'BOOST JUICE', color: '#15803d', category: 'cafe' },
    ],
    // L3 — Entertainment, Karaoke & Arcade
    [
      { name: 'RED BOX KTV', color: '#991b1b', category: 'cinema' },
      { name: 'RETRO ARCADE', color: '#4c1d95', category: 'cinema' },
      { name: 'DART CLUB', color: '#0f766e', category: 'sports' },
      { name: 'BLASTAXES', color: '#b45309', category: 'sports' },
      { name: 'ADIDAS', color: '#111827', category: 'sports' },
      { name: 'NIKE', color: '#09090b', category: 'sports' },
      { name: 'SKECHERS', color: '#1e3a8a', category: 'sports' },
      { name: 'PUMA', color: '#7f1d1d', category: 'sports' },
      { name: 'AUDIO TECH', color: '#1e293b', category: 'tech' },
      { name: 'MUSIC SHOP', color: '#78350f', category: 'lifestyle' },
      { name: 'PHOTO STUDIO', color: '#334155', category: 'lifestyle' },
      { name: 'POH KONG', color: '#92400e', category: 'lifestyle' },
    ],
    // L4 — Rooftop Food Bazaar & Dim Sum
    [
      { name: 'FOOD COURT BB', color: '#991b1b', category: 'food' },
      { name: 'DIM SUM EXPRESS', color: '#92400e', category: 'food' },
      { name: 'SUSHI KING', color: '#b45309', category: 'food' },
      { name: 'NANDO\'S', color: '#7f1d1d', category: 'food' },
      { name: 'MCDONALD\'S', color: '#991b1b', category: 'food' },
      { name: 'KFC', color: '#7f1d1d', category: 'food' },
      { name: 'SECRET RECIPE', color: '#111827', category: 'cafe' },
      { name: 'KOPI KENANGAN', color: '#1f2937', category: 'cafe' },
      { name: 'STEAMBOAT KING', color: '#b91c1c', category: 'food' },
      { name: 'BAK KWA HOUSE', color: '#991b1b', category: 'food' },
      { name: 'CENDOL KL', color: '#15803d', category: 'cafe' },
      { name: 'CHICKEN RICE', color: '#d97706', category: 'food' },
    ],
  ],
};

let _shopBannerCache: {
  hengfu: THREE.MeshStandardMaterial[];
  coupletL: THREE.MeshStandardMaterial;
  coupletR: THREE.MeshStandardMaterial;
  buySign: THREE.MeshStandardMaterial;
} | null = null;

function makeHengfuTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#7f1d1d');
  grad.addColorStop(0.5, '#dc2626');
  grad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(8, 8, 240, 48);
  ctx.fillStyle = '#fde047';
  ctx.font = '800 20px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCoupletTexture(chars: string[]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#991b1b');
  grad.addColorStop(0.5, '#dc2626');
  grad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 58, 250);
  ctx.fillStyle = '#fde047';
  ctx.font = '800 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const step = 208 / Math.max(1, chars.length);
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, 32, 26 + step * (idx + 0.5));
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let _shopDecorAssets: {
  bodyGeo: THREE.SphereGeometry;
  bodyMat: THREE.MeshStandardMaterial;
  capGeo: THREE.CylinderGeometry;
  capMat: THREE.MeshStandardMaterial;
  tasselGeo: THREE.CylinderGeometry;
  tasselMat: THREE.MeshBasicMaterial;
  hGeo: THREE.BoxGeometry;
  vGeo: THREE.BoxGeometry;
  podGeo: THREE.BoxGeometry;
  podMat: THREE.MeshStandardMaterial;
  rimGeo: THREE.BoxGeometry;
  rimMat: THREE.MeshStandardMaterial;
  sGeo: THREE.BoxGeometry;
  prodGeo: THREE.BoxGeometry;
  prodMat: THREE.MeshStandardMaterial;
  ribGeo: THREE.BoxGeometry;
  ribMat: THREE.MeshBasicMaterial;
  gGeo: THREE.OctahedronGeometry;
  gMat: THREE.MeshStandardMaterial;
} | null = null;

function getShopDecorAssets() {
  if (_shopDecorAssets) return _shopDecorAssets;
  _shopDecorAssets = {
    bodyGeo: new THREE.SphereGeometry(0.42, 6, 5),
    bodyMat: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
      roughness: 0.38,
    }),
    capGeo: new THREE.CylinderGeometry(0.18, 0.18, 0.09, 6),
    capMat: new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.25 }),
    tasselGeo: new THREE.CylinderGeometry(0.03, 0.085, 0.36, 4),
    tasselMat: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    hGeo: new THREE.BoxGeometry(0.12, 1, 1),
    vGeo: new THREE.BoxGeometry(0.12, 1, 0.58),
    podGeo: new THREE.BoxGeometry(1.12, 0.88, 3.15),
    podMat: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.42, metalness: 0.12 }),
    rimGeo: new THREE.BoxGeometry(1.24, 0.09, 3.28),
    rimMat: new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.78, roughness: 0.24 }),
    sGeo: new THREE.BoxGeometry(0.08, 0.46, 2.35),
    prodGeo: new THREE.BoxGeometry(0.5, 0.46, 0.5),
    prodMat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.36, metalness: 0.14 }),
    ribGeo: new THREE.BoxGeometry(0.53, 0.08, 0.14),
    ribMat: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    gGeo: new THREE.OctahedronGeometry(0.24, 0),
    gMat: new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      metalness: 0.72,
      roughness: 0.2,
    }),
  };
  return _shopDecorAssets;
}

function getShopBannerMaterials() {
  if (_shopBannerCache) return _shopBannerCache;
  _shopBannerCache = {
    hengfu: [
      new THREE.MeshStandardMaterial({
        map: makeHengfuTexture('恭喜发财 · 新春大吉'),
        emissive: 0x991b1b,
        emissiveIntensity: 0.35,
        roughness: 0.48,
      }),
      new THREE.MeshStandardMaterial({
        map: makeHengfuTexture('大吉大利 · 招财进宝'),
        emissive: 0x991b1b,
        emissiveIntensity: 0.35,
        roughness: 0.48,
      }),
      new THREE.MeshStandardMaterial({
        map: makeHengfuTexture('新春快乐 · CNY SALE'),
        emissive: 0x991b1b,
        emissiveIntensity: 0.35,
        roughness: 0.48,
      }),
    ],
    coupletL: new THREE.MeshStandardMaterial({
      map: makeCoupletTexture(['迎', '春', '接', '福']),
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.3,
      roughness: 0.5,
    }),
    coupletR: new THREE.MeshStandardMaterial({
      map: makeCoupletTexture(['恭', '喜', '发', '财']),
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.3,
      roughness: 0.5,
    }),
    buySign: new THREE.MeshStandardMaterial({
      map: makeHengfuTexture('BUY ITEM · [E] SHOP'),
      emissive: 0xb45309,
      emissiveIntensity: 0.48,
      roughness: 0.35,
    }),
  };
  return _shopBannerCache;
}

function createShopDecorCollector() {
  const lanterns: Array<{ x: number; y: number; z: number; sc: number }> = [];
  const hengfu: Array<Array<{ x: number; y: number; z: number; w: number; h: number; rotY: number }>> = [[], [], []];
  const coupletsL: Array<{ x: number; y: number; z: number; h: number; rotY: number }> = [];
  const coupletsR: Array<{ x: number; y: number; z: number; h: number; rotY: number }> = [];
  const podiums: Array<{ x: number; y: number; z: number; rotY: number }> = [];
  const products: Array<{ x: number; y: number; z: number; colorHex: number; rotY: number; scY: number }> = [];
  const buySigns: Array<{ x: number; y: number; z: number; rotY: number }> = [];
  const gems: Array<{ x: number; y: number; z: number; phase: number }> = [];

  return {
    addShop(opts: {
      side: -1 | 1;
      frontX: number;
      backX: number;
      centerZ: number;
      storeStep: number;
      floorY: number;
      floorH: number;
      storeName: string;
      category: MallStoreDef['category'];
      index: number;
      isStall?: boolean;
    }) {
      const { side, frontX, backX, centerZ, storeStep, floorY, floorH, storeName, category, index, isStall } = opts;
      const rotY = side === 1 ? Math.PI : 0;
      const doorHalf = Math.min(storeStep * 0.42, isStall ? 4.2 : 5.4);
      const frontPosX = side * frontX;
      const outDir = -side;
      const inDir = side;

      // 1. Red lanterns (2 flanking storefront entrance + 2 hanging inside above counter/aisle)
      const frontLantY = isStall ? floorY + 3.55 : floorY + floorH - 3.05;
      [-doorHalf + 0.55, doorHalf - 0.55].forEach((dz) => {
        lanterns.push({
          x: frontPosX + outDir * (isStall ? 1.85 : 0.72),
          y: frontLantY,
          z: centerZ + dz,
          sc: isStall ? 0.96 : 1.05,
        });
      });
      const innerLantX = side * (frontX + (backX - frontX) * 0.52);
      const innerLantY = isStall ? floorY + 4.35 : floorY + floorH - 2.25;
      [-doorHalf * 0.52, doorHalf * 0.52].forEach((dz) => {
        lanterns.push({
          x: innerLantX,
          y: innerLantY,
          z: centerZ + dz,
          sc: 0.88,
        });
      });

      // 2. Horizontal CNY Hengfu banner (above doorway + inside back wall)
      const variant = Math.abs(index) % 3;
      const bannerW = Math.min(storeStep - 2.2, isStall ? 6.4 : 8.2);
      hengfu[variant].push({
        x: frontPosX + outDir * 0.52,
        y: isStall ? floorY + 4.22 : floorY + floorH - 2.95,
        z: centerZ,
        w: bannerW,
        h: isStall ? 0.68 : 0.82,
        rotY,
      });
      hengfu[(variant + 1) % 3].push({
        x: side * (backX - 0.35),
        y: isStall ? floorY + 3.55 : floorY + 3.65,
        z: centerZ,
        w: Math.min(bannerW * 0.82, 6.2),
        h: 0.72,
        rotY,
      });

      // 3. Vertical red-and-gold Chunlian couplets flanking left & right doorway pillars
      const coupH = isStall ? 2.75 : 3.35;
      const coupY = floorY + coupH * 0.5 + 0.55;
      coupletsL.push({
        x: frontPosX + outDir * 0.14,
        y: coupY,
        z: centerZ - doorHalf,
        h: coupH,
        rotY,
      });
      coupletsR.push({
        x: frontPosX + outDir * 0.14,
        y: coupY,
        z: centerZ + doorHalf,
        h: coupH,
        rotY,
      });

      // 4. Buyable item display podium inside the shop front-to-mid zone
      const podiumX = side * (frontX + Math.min(isStall ? 2.4 : 3.2, (backX - frontX) * 0.32));
      const podiumZ = centerZ + (index % 2 === 0 ? -0.9 : 0.9);
      podiums.push({ x: podiumX, y: floorY, z: podiumZ, rotY });
      buySigns.push({
        x: podiumX + outDir * 0.62,
        y: floorY + 0.58,
        z: podiumZ,
        rotY,
      });
      gems.push({
        x: podiumX,
        y: floorY + 2.05,
        z: podiumZ,
        phase: index * 0.73 + floorY * 0.11,
      });

      // 5. Place the shop's 3 real buyable items atop its podium
      const items = getShopItemsForStore(storeName, category);
      items.slice(0, 3).forEach((item, ii) => {
        const dz = (ii - 1) * 0.96;
        products.push({
          x: podiumX + inDir * 0.02,
          y: floorY + 0.96,
          z: podiumZ + dz,
          colorHex: item.colorHex,
          rotY,
          scY: ii === 1 ? 1.28 : 0.95,
        });
      });
    },

    flush(group: THREE.Group): InteriorRoomRig['shopGems'] {
      const dummy = new THREE.Object3D();
      const mats = getShopBannerMaterials();
      const a = getShopDecorAssets();

      if (lanterns.length > 0) {
        const bInst = new THREE.InstancedMesh(a.bodyGeo, a.bodyMat, lanterns.length);
        const cInst = new THREE.InstancedMesh(a.capGeo, a.capMat, lanterns.length * 2);
        const tInst = new THREE.InstancedMesh(a.tasselGeo, a.tasselMat, lanterns.length);
        lanterns.forEach((l, i) => {
          dummy.rotation.set(0, 0, 0);
          dummy.position.set(l.x, l.y, l.z);
          dummy.scale.set(l.sc, l.sc * 0.84, l.sc);
          dummy.updateMatrix();
          bInst.setMatrixAt(i, dummy.matrix);

          dummy.scale.setScalar(l.sc);
          dummy.position.set(l.x, l.y + 0.34 * l.sc, l.z);
          dummy.updateMatrix();
          cInst.setMatrixAt(i * 2, dummy.matrix);

          dummy.position.set(l.x, l.y - 0.34 * l.sc, l.z);
          dummy.updateMatrix();
          cInst.setMatrixAt(i * 2 + 1, dummy.matrix);

          dummy.position.set(l.x, l.y - 0.56 * l.sc, l.z);
          dummy.updateMatrix();
          tInst.setMatrixAt(i, dummy.matrix);
        });
        bInst.instanceMatrix.needsUpdate = true;
        cInst.instanceMatrix.needsUpdate = true;
        tInst.instanceMatrix.needsUpdate = true;
        group.add(bInst, cInst, tInst);
      }

      hengfu.forEach((arr, vi) => {
        if (arr.length === 0) return;
        const inst = new THREE.InstancedMesh(a.hGeo, mats.hengfu[vi], arr.length);
        arr.forEach((b, i) => {
          dummy.position.set(b.x, b.y, b.z);
          dummy.rotation.set(0, b.rotY, 0);
          dummy.scale.set(1, b.h, b.w);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        });
        inst.instanceMatrix.needsUpdate = true;
        group.add(inst);
      });

      if (coupletsL.length > 0) {
        const lInst = new THREE.InstancedMesh(a.vGeo, mats.coupletL, coupletsL.length);
        coupletsL.forEach((b, i) => {
          dummy.position.set(b.x, b.y, b.z);
          dummy.rotation.set(0, b.rotY, 0);
          dummy.scale.set(1, b.h, 1);
          dummy.updateMatrix();
          lInst.setMatrixAt(i, dummy.matrix);
        });
        lInst.instanceMatrix.needsUpdate = true;
        group.add(lInst);
      }
      if (coupletsR.length > 0) {
        const rInst = new THREE.InstancedMesh(a.vGeo, mats.coupletR, coupletsR.length);
        coupletsR.forEach((b, i) => {
          dummy.position.set(b.x, b.y, b.z);
          dummy.rotation.set(0, b.rotY, 0);
          dummy.scale.set(1, b.h, 1);
          dummy.updateMatrix();
          rInst.setMatrixAt(i, dummy.matrix);
        });
        rInst.instanceMatrix.needsUpdate = true;
        group.add(rInst);
      }

      if (podiums.length > 0) {
        const pInst = new THREE.InstancedMesh(a.podGeo, a.podMat, podiums.length);
        const rimInst = new THREE.InstancedMesh(a.rimGeo, a.rimMat, podiums.length);
        podiums.forEach((p, i) => {
          dummy.rotation.set(0, p.rotY, 0);
          dummy.scale.setScalar(1);
          dummy.position.set(p.x, p.y + 0.44, p.z);
          dummy.updateMatrix();
          pInst.setMatrixAt(i, dummy.matrix);
          dummy.position.set(p.x, p.y + 0.92, p.z);
          dummy.updateMatrix();
          rimInst.setMatrixAt(i, dummy.matrix);
        });
        pInst.instanceMatrix.needsUpdate = true;
        rimInst.instanceMatrix.needsUpdate = true;
        group.add(pInst, rimInst);
      }

      if (buySigns.length > 0) {
        const sInst = new THREE.InstancedMesh(a.sGeo, mats.buySign, buySigns.length);
        buySigns.forEach((s, i) => {
          dummy.position.set(s.x, s.y, s.z);
          dummy.rotation.set(0, s.rotY, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          sInst.setMatrixAt(i, dummy.matrix);
        });
        sInst.instanceMatrix.needsUpdate = true;
        group.add(sInst);
      }

      if (products.length > 0) {
        const prInst = new THREE.InstancedMesh(a.prodGeo, a.prodMat, products.length);
        const rbInst = new THREE.InstancedMesh(a.ribGeo, a.ribMat, products.length);
        const col = new THREE.Color();
        products.forEach((pr, i) => {
          const h = 0.46 * pr.scY;
          dummy.rotation.set(0, pr.rotY, 0);
          dummy.scale.set(1, pr.scY, 1);
          dummy.position.set(pr.x, pr.y + h * 0.5, pr.z);
          dummy.updateMatrix();
          prInst.setMatrixAt(i, dummy.matrix);
          col.setHex(pr.colorHex);
          prInst.setColorAt(i, col);

          dummy.scale.setScalar(1);
          dummy.position.set(pr.x, pr.y + h + 0.02, pr.z);
          dummy.updateMatrix();
          rbInst.setMatrixAt(i, dummy.matrix);
        });
        prInst.instanceMatrix.needsUpdate = true;
        if (prInst.instanceColor) prInst.instanceColor.needsUpdate = true;
        rbInst.instanceMatrix.needsUpdate = true;
        group.add(prInst, rbInst);
      }

      if (gems.length > 0) {
        const gInst = new THREE.InstancedMesh(a.gGeo, a.gMat, gems.length);
        gems.forEach((g, i) => {
          dummy.position.set(g.x, g.y, g.z);
          dummy.rotation.set(0, g.phase, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          gInst.setMatrixAt(i, dummy.matrix);
        });
        gInst.instanceMatrix.needsUpdate = true;
        gInst.frustumCulled = false;
        group.add(gInst);
        return { mesh: gInst, items: gems };
      }
      return undefined;
    },
  };
}

export function buildInteriorRoom(
  id:
    | 'pavilion'
    | 'pavilion_parking'
    | 'suria'
    | 'trx'
    | 'merdeka_deck'
    | 'berjaya_ts'
    | 'low_yat'
    | 'sungei_wang'
    | 'petaling_street',
  textures: ProceduralTexturePack,
): InteriorRoomRig {
  const group = new THREE.Group();
  const isSkydeck = id === 'merdeka_deck';
  const isParking = id === 'pavilion_parking';
  const isPetaling = id === 'petaling_street';

  // Position mall interiors safely high in dedicated space; Underground Parking sits cleanly below Pavilion space!
  const centerX = isSkydeck
    ? -148
    : id === 'pavilion' || isParking
      ? 620
      : id === 'suria'
        ? 760
        : id === 'trx'
          ? 900
          : id === 'berjaya_ts'
            ? 1060
            : id === 'low_yat'
              ? 1220
              : id === 'sungei_wang'
                ? 1380
                : 1560;
  const centerZ = isSkydeck ? 148 : isParking ? 760 : 620;
  const floorY = isSkydeck ? 148 : isParking ? 105 : 120;
  const isMallKey = !isSkydeck && !isParking && !isPetaling;
  const mallTheme = isMallKey ? MALL_INTERIOR_THEMES[id as MallInteriorKey] : null;
  const halfW = isSkydeck ? 18 : isParking ? 36 : isPetaling ? 28 : mallTheme!.halfW;
  const halfD = isSkydeck ? 18 : isParking ? 40 : isPetaling ? 56 : mallTheme!.halfD;
  const height = isSkydeck ? 6.5 : isParking ? 6.4 : isPetaling ? 22 : id === 'berjaya_ts' ? 42 : 38;

  group.position.set(centerX, floorY, centerZ);

  // Polished marble terrazzo atrium floor tailored per mall (heritage stone tiles on Jalan Petaling!)
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    color: mallTheme
      ? mallTheme.floorHex
      : isPetaling
        ? 0x4b433c
        : isSkydeck
          ? 0x1e2530
          : 0xede7de,
    roughness: mallTheme ? mallTheme.floorRoughness : isSkydeck ? 0.35 : isPetaling ? 0.85 : 0.22,
    metalness: mallTheme ? mallTheme.floorMetalness : isPetaling ? 0.04 : 0.14,
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.8, halfD * 2), floorMat);
  floor.position.y = -0.4;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    color: mallTheme ? mallTheme.wallHex : 0xe9e4db,
    roughness: id === 'low_yat' ? 0.42 : 0.55,
    metalness: id === 'low_yat' ? 0.28 : 0.05,
  });
  const glassWallMat = new THREE.MeshPhysicalMaterial({
    color: id === 'trx' ? 0xa7f3d0 : id === 'low_yat' ? 0x60a5fa : 0xb8e0f5,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.35,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: mallTheme ? mallTheme.trimHex : 0xd4a84f,
    metalness: id === 'low_yat' ? 0.72 : 0.88,
    roughness: 0.2,
  });
  const cnyRedMat = new THREE.MeshStandardMaterial({
    color: mallTheme ? mallTheme.accentHex : 0xb91c1c,
    roughness: 0.4,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 1.05,
    roughness: 0.35,
  });

  // Interior fill light — HIDDEN by default so it costs 0 FPS while player is outside!
  const interiorLight = new THREE.PointLight(
    isSkydeck ? 0xd0ebff : isParking ? 0xdbeafe : mallTheme ? mallTheme.lightHex : 0xffe4c4,
    isParking ? 2.6 : 4.0,
    190,
    0.52,
  );
  interiorLight.position.set(0, height - 3.5, 0);
  interiorLight.visible = false;
  group.add(interiorLight);

  if (isParking) {
    // === PAVILION KL UNDERGROUND CAR PARKING B1 ===
    const concreteFloor = new THREE.MeshStandardMaterial({ color: 0x333842, roughness: 0.78, metalness: 0.1 });
    floor.material = concreteFloor;

    const pWallMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.85 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

    [-1, 1].forEach((s) => {
      const wx = new THREE.Mesh(new THREE.BoxGeometry(0.8, height, halfD * 2), pWallMat);
      wx.position.set(s * halfW, height * 0.5, 0);
      group.add(wx);
      const wz = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, height, 0.8), pWallMat);
      wz.position.set(0, height * 0.5, s * halfD);
      group.add(wz);
    });
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.6, halfD * 2), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 }));
    ceil.position.y = height;
    group.add(ceil);

    for (let lx = -22; lx <= 22; lx += 11) {
      for (let lz = -26; lz <= 26; lz += 13) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 0.45), stripMat);
        lamp.position.set(lx, height - 0.35, lz);
        group.add(lamp);
      }
    }

    [-16, 0, 16].forEach((cx) => {
      [-20, 0, 20].forEach((cz) => {
        if (cx === 0 && cz === 0) return;
        const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, height, 1.4), pWallMat);
        col.position.set(cx, height * 0.5, cz);
        group.add(col);
        const band = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.1, 1.48), hazardMat);
        band.position.set(cx, 1.0, cz);
        group.add(band);
      });
    });

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    [-25, 25].forEach((bx) => {
      for (let bz = -28; bz <= 24; bz += 7) {
        const line = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.04, 0.2), lineMat);
        line.position.set(bx, 0.03, bz);
        group.add(line);
      }
    });

    // Real drivable vehicles are spawned into these exact B1 parking bays by KLGameEngine!

    const zoneSign = new THREE.Mesh(
      new THREE.BoxGeometry(14, 1.3, 0.35),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('PAVILION KL · B1 ZON A', '#0369a1', '#f0f9ff'),
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
      }),
    );
    zoneSign.position.set(0, height - 1.3, -10);
    group.add(zoneSign);

    const liftFrame = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 4.4, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.8 }),
    );
    liftFrame.position.set(0, 2.2, -halfD + 0.9);
    group.add(liftFrame);
    const liftSign = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 1.2, 0.3),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('LIFT TO PAVILION MALL', '#78350f', '#fef08a'),
        emissive: 0xfbbf24,
        emissiveIntensity: 0.65,
      }),
    );
    liftSign.position.set(0, 4.9, -halfD + 1.1);
    group.add(liftSign);

    const exitArch = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 4.2, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7 }),
    );
    exitArch.position.set(0, 2.1, halfD - 0.9);
    group.add(exitArch);

    group.visible = false;
    return {
      group,
      light: interiorLight,
      floorY,
      centerX,
      centerZ,
      halfW,
      halfD,
      spawnX: centerX,
      spawnZ: centerZ + halfD - 8,
      exitX: centerX,
      exitZ: centerZ + halfD - 3,
      linkDoor: {
        x: centerX,
        z: centerZ - halfD + 3.5,
        targetId: 'pavilion',
        label: 'take lift to Pavilion KL Mall',
      },
    };
  }

  if (isSkydeck) {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
    [-1, 1].forEach((side) => {
      const gx = new THREE.Mesh(new THREE.BoxGeometry(0.25, height, halfD * 2), glassWallMat);
      gx.position.set(side * halfW, height * 0.5, 0);
      group.add(gx);

      const gz = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, height, 0.25), glassWallMat);
      gz.position.set(0, height * 0.5, side * halfD);
      group.add(gz);
    });
    for (let i = -halfW; i <= halfW; i += 6) {
      [-1, 1].forEach((side) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, height, 0.35), steelMat);
        m.position.set(i, height * 0.5, side * halfD);
        group.add(m);
        const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, height, 0.35), steelMat);
        m2.position.set(side * halfW, height * 0.5, i);
        group.add(m2);
      });
    }
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.6, halfD * 2), steelMat);
    ceil.position.y = height;
    group.add(ceil);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 1.2, 16), goldMat);
    ped.position.set(0, 0.6, -4);
    group.add(ped);
    const briefcase = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.25, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.8 }),
    );
    briefcase.position.set(0, 1.4, -4);
    group.add(briefcase);

    const miniChoi = buildChoiShenStatue(0.75);
    miniChoi.position.set(8, 0, -8);
    group.add(miniChoi);

    [
      [0, -14], [12, 0], [-12, 0],
    ].forEach(([tx, tz]) => {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 1.4, 8), steelMat);
      stand.position.set(tx, 0.7, tz);
      group.add(stand);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 8), goldMat);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(tx, 1.45, tz);
      group.add(scope);
    });

    const exitArch = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 4.6, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7 }),
    );
    exitArch.position.set(0, 2.3, halfD - 1.1);
    group.add(exitArch);

    group.visible = false;
    return {
      group,
      light: interiorLight,
      floorY,
      centerX,
      centerZ,
      halfW,
      halfD,
      spawnX: centerX,
      spawnZ: centerZ + halfD - 8,
      exitX: centerX,
      exitZ: centerZ + halfD - 3,
      pickupPos: { x: centerX, z: centerZ - 4 },
    };
  }

  // === JALAN PETALING: FESTIVE CHINATOWN STREET, ENTERABLE STALLS & GRAND CHINESE TEMPLE ===
  if (isPetaling) {
    const shophouseWallMat = new THREE.MeshStandardMaterial({ color: 0xe8d5be, roughness: 0.78 });
    const shophouseAltMat = new THREE.MeshStandardMaterial({ color: 0xdcc5a9, roughness: 0.78 });
    const jadeMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
    const roofTileMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.55 });
    const woodMatP = new THREE.MeshStandardMaterial({ color: 0x5c341f, roughness: 0.72 });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x2c2623, roughness: 0.85 });
    const incenseSmokeMat = new THREE.MeshBasicMaterial({ color: 0xe5e7eb, transparent: true, opacity: 0.45 });
    const pStores: MallStoreDef[] = [];
    const pLions: THREE.Group[] = [];
    const pShopDecor = createShopDecorCollector();

    // Warm golden-crimson twilight sky ceiling over the old street
    const skyBox = new THREE.Mesh(
      new THREE.BoxGeometry(halfW * 2 + 1, 0.8, halfD * 2 + 1),
      new THREE.MeshBasicMaterial({ color: 0x1e1320 }),
    );
    skyBox.position.y = height;
    group.add(skyBox);

    // Heritage colonial shophouse facades framing both West & East sides
    [-1, 1].forEach((side) => {
      const outerWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, height, halfD * 2), side === -1 ? shophouseWallMat : shophouseAltMat);
      outerWall.position.set(side * halfW, height * 0.5, 0);
      group.add(outerWall);

      // Ornate upper-story jade shutter windows & roof eaves
      for (let wz = -34; wz <= 44; wz += 13) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.2, 2.8), jadeMat);
        win.position.set(side * (halfW - 0.8), 10.6, wz);
        group.add(win);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 3.4), goldMat);
        trim.position.set(side * (halfW - 0.9), 12.4, wz);
        group.add(trim);
      }
      const eave = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, halfD * 2), roofTileMat);
      eave.position.set(side * (halfW - 1.7), 8.2, 0);
      eave.rotation.z = side * 0.25;
      group.add(eave);
    });

    // South boundary wall behind Chinatown Gateway exit
    const southWall = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, height, 1.4), shophouseWallMat);
    southWall.position.set(0, height * 0.5, halfD);
    group.add(southWall);
    // North boundary wall behind Grand Chinese Temple
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, height, 1.4), roofTileMat);
    northWall.position.set(0, height * 0.5, -halfD);
    group.add(northWall);

    // 12 Enterable Chinatown Stalls & Heritage Shophouses lining Jalan Petaling (6 West + 6 East)!
    const stallCatalog: Array<{ name: string; color: string; category: MallStoreDef['category'] }> = [
      { name: 'BAK KWA HOUSE', color: '#991b1b', category: 'food' },
      { name: 'ROAST CHESTNUTS', color: '#78350f', category: 'food' },
      { name: 'HERBAL TEA 1950', color: '#065f46', category: 'cafe' },
      { name: 'CNY COOKIES', color: '#b45309', category: 'food' },
      { name: 'SILK & QIPAO', color: '#9f1239', category: 'fashion' },
      { name: 'JADE & CHARMS', color: '#0f766e', category: 'lifestyle' },
      { name: 'KIM SENG KOPI', color: '#7c2d12', category: 'cafe' },
      { name: 'MUI KEE PORRIDGE', color: '#9a3412', category: 'food' },
      { name: 'ROAST DUCK KL', color: '#7f1d1d', category: 'food' },
      { name: 'INCENSE & JOSS', color: '#92400e', category: 'lifestyle' },
      { name: 'PAPER LANTERNS', color: '#dc2626', category: 'lifestyle' },
      { name: 'PINEAPPLE TARTS', color: '#ca8a04', category: 'food' },
    ];

    const stallStartZ = -22;
    const stallStep = 11.4;
    const stallFrontX = 14.5;
    const stallBackX = halfW - 1.0;

    const crowdPtsP: Array<{ x: number; y: number; z: number; colIdx: number; sc: number }> = [];
    const addVisitor = (x: number, y: number, z: number, seed: number) => {
      crowdPtsP.push({ x, y, z, colIdx: Math.abs(Math.floor(seed)) % 9, sc: 0.9 + ((Math.abs(Math.floor(seed * 5)) % 8) * 0.02) });
    };

    ([-1, 1] as const).forEach((side, sideIdx) => {
      for (let i = 0; i < 6; i++) {
        const meta = stallCatalog[sideIdx * 6 + i];
        const z0 = stallStartZ + i * stallStep;
        const z1 = z0 + stallStep;
        const sz = (z0 + z1) * 0.5;
        const minX = side === -1 ? -stallBackX : stallFrontX;
        const maxX = side === -1 ? -stallFrontX : stallBackX;
        const cx = (minX + maxX) * 0.5;
        const depthX = maxX - minX;

        pStores.push({
          name: meta.name,
          category: meta.category,
          floor: 0,
          floorLabel: 'ST',
          minX,
          maxX,
          minZ: z0 + 0.35,
          maxZ: z1 - 0.35,
        });

        // Warm wooden shop floor inside every enterable stall
        const sFloor = new THREE.Mesh(
          new THREE.BoxGeometry(depthX - 0.3, 0.1, stallStep - 0.7),
          new THREE.MeshStandardMaterial({ color: meta.category === 'food' || meta.category === 'cafe' ? 0x6b4423 : 0x8b6f4e, roughness: 0.72 }),
        );
        sFloor.position.set(cx, 0.05, sz);
        group.add(sFloor);

        // Side wooden partition between stalls (wide open walk-in front!)
        const pWall = new THREE.Mesh(new THREE.BoxGeometry(depthX, 6.2, 0.4), woodMatP);
        pWall.position.set(cx, 3.1, z0);
        group.add(pWall);

        // Slanted crimson-and-gold Chinatown awning overhanging the street
        const awning = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, stallStep - 0.6), i % 2 === 0 ? cnyRedMat : goldMat);
        awning.position.set(side * (stallFrontX - 1.2), 4.25, sz);
        awning.rotation.z = side * 0.22;
        group.add(awning);

        // Glowing stall signboard facing the street
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 1.45, stallStep - 1.8),
          new THREE.MeshStandardMaterial({
            map: makeSignTexture(meta.name, meta.color, '#fef08a'),
            emissive: 0xfbbf24,
            emissiveIntensity: 0.38,
          }),
        );
        sign.position.set(side * (stallFrontX - 0.2), 5.3, sz);
        if (side === 1) sign.rotation.y = Math.PI;
        group.add(sign);

        // Counter & vendor inside every walk-in stall + bustling queue of buyers right outside!
        const counter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 5.2), woodMatP);
        counter.position.set(side * (stallBackX - 2.2), 0.58, sz);
        group.add(counter);
        addVisitor(side * (stallBackX - 1.1), 0, sz, sideIdx * 100 + i * 17);
        addVisitor(cx - side * 1.8, 0, sz + 1.8, sideIdx * 71 + i * 11);
        addVisitor(cx - side * 1.2, 0, sz - 2.0, sideIdx * 43 + i * 23);
        // Packed shoppers crowding right at the stall doorway buying food/goods
        for (let bq = 0; bq < 5; bq++) {
          const bx = side * (stallFrontX - 1.2 - (bq % 2) * 1.35);
          const bz = sz + (bq - 2) * 1.45;
          addVisitor(bx, 0, bz, sideIdx * 211 + i * 37 + bq * 19);
        }

        // Hanging golden/red good-luck lanterns at every stall entrance
        [-3.2, 3.2].forEach((dz) => {
          const sl = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), lanternGlowMat);
          sl.scale.set(1, 0.85, 1);
          sl.position.set(side * (stallFrontX - 2.6), 3.65, sz + dz);
          group.add(sl);
        });

        // Full CNY red lanterns, Hengfu/Chunlian banners & buyable item podium for every Chinatown stall!
        pShopDecor.addShop({
          side,
          frontX: stallFrontX,
          backX: stallBackX,
          centerZ: sz,
          storeStep: stallStep,
          floorY: 0,
          floorH: 6.2,
          storeName: meta.name,
          category: meta.category,
          index: sideIdx * 6 + i,
          isStall: true,
        });
      }
      // End partition cap
      const cap = new THREE.Mesh(new THREE.BoxGeometry(stallBackX - stallFrontX, 6.2, 0.4), woodMatP);
      cap.position.set(side * ((stallFrontX + stallBackX) * 0.5), 3.1, stallStartZ + 6 * stallStep);
      group.add(cap);
    });
    const pShopGems = pShopDecor.flush(group);

    // === GRAND CHINESE TEMPLE (Sin Sze Si Ya · Guan Di Temple) AT NORTH END ===
    const tz = -42;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(36, 1.4, 22), darkStoneMat);
    plinth.position.set(0, 0.7, tz);
    group.add(plinth);
    // Entrance stone steps leading up into the temple hall
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(14, 0.45, 1.5), darkStoneMat);
      step.position.set(0, 0.22 + s * 0.45, tz + 11.4 + (2 - s) * 1.3);
      group.add(step);
    }
    // Crimson temple sanctuary walls
    const tWallBack = new THREE.Mesh(new THREE.BoxGeometry(32, 9.5, 1.2), cnyRedMat);
    tWallBack.position.set(0, 6.1, tz - 9.5);
    group.add(tWallBack);
    [-16, 16].forEach((tx) => {
      const tSide = new THREE.Mesh(new THREE.BoxGeometry(1.2, 9.5, 19), cnyRedMat);
      tSide.position.set(tx, 6.1, tz);
      group.add(tSide);
    });
    // Four ornate crimson-and-gold dragon columns across the temple facade
    [-10, -4, 4, 10].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 9.8, 12), cnyRedMat);
      col.position.set(px, 6.2, tz + 8.6);
      group.add(col);
      const dragonRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.14, 8, 16), goldMat);
      dragonRing.rotation.x = Math.PI / 2;
      dragonRing.position.set(px, 3.8 + (Math.abs(px) === 4 ? 1.5 : 0), tz + 8.6);
      group.add(dragonRing);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.65, 10), goldMat);
      base.position.set(px, 1.7, tz + 8.6);
      group.add(base);
    });
    // Double-tiered upturned Chinese pagoda temple roof!
    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(40, 1.5, 25), roofTileMat);
    roof1.position.set(0, 11.4, tz);
    group.add(roof1);
    const ridge1 = new THREE.Mesh(new THREE.BoxGeometry(41, 0.55, 1.4), goldMat);
    ridge1.position.set(0, 12.4, tz);
    group.add(ridge1);
    const roof2 = new THREE.Mesh(new THREE.BoxGeometry(28, 2.2, 16), roofTileMat);
    roof2.position.set(0, 13.8, tz);
    group.add(roof2);
    const ridge2 = new THREE.Mesh(new THREE.BoxGeometry(29.5, 0.65, 1.6), goldMat);
    ridge2.position.set(0, 15.2, tz);
    group.add(ridge2);
    // Golden upturned corner horns
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sz) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.4, 6), goldMat);
        horn.position.set(sx * 20.4, 12.2, tz + sz * 12.6);
        horn.rotation.z = -sx * 0.68;
        horn.rotation.x = sz * 0.35;
        group.add(horn);
      });
    });
    // Glowing golden temple plaque
    const templeSign = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 2.4, 0.45),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('仙四師爺廟 · GUAN DI TEMPLE', '#7f1d1d', '#fde047'),
        emissive: 0xf59e0b,
        emissiveIntensity: 0.62,
      }),
    );
    templeSign.position.set(0, 9.6, tz + 9.4);
    group.add(templeSign);

    // Register temple itself as enterable zone!
    pStores.push({
      name: 'GUAN DI & SIN SZE SI YA TEMPLE',
      category: 'lifestyle',
      floor: 0,
      floorLabel: 'TMP',
      minX: -15.5,
      maxX: 15.5,
      minZ: tz - 9.0,
      maxZ: tz + 9.0,
    });

    // Golden altar, Choi Shen shrine & giant bronze incense urn
    const altar = new THREE.Mesh(new THREE.BoxGeometry(12, 1.8, 3.4), goldMat);
    altar.position.set(0, 2.3, tz - 6.2);
    group.add(altar);
    const templeChoi = buildChoiShenStatue(2.15);
    templeChoi.position.set(0, 3.2, tz - 6.4);
    group.add(templeChoi);

    // Bronze incense urn with glowing embers & gentle smoke pillar
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.1, 1.8, 12), goldMat);
    urn.position.set(0, 2.3, tz + 4.4);
    group.add(urn);
    for (let sm = 0; sm < 3; sm++) {
      const smoke = new THREE.Mesh(new THREE.SphereGeometry(0.65 + sm * 0.35, 8, 6), incenseSmokeMat);
      smoke.position.set((sm - 1) * 0.25, 4.1 + sm * 1.4, tz + 4.4);
      group.add(smoke);
    }

    // Worshippers praying in front of the temple altar
    [-4.5, -2.1, 2.1, 4.5, -7.2, 7.2].forEach((wx, idx) => {
      addVisitor(wx, 1.4, tz + 1.8, 400 + idx * 13);
    });

    // Cherry Blossom wishing trees & CNY festival archways framing Jalan Petaling!
    [
      [-10.5, -25], [10.5, -25], [-10.5, 46], [10.5, 46],
    ].forEach(([bx, bz]) => {
      const tree = buildCherryBlossomTree(1.25);
      tree.position.set(bx, 0, bz);
      group.add(tree);
    });

    const southArch = buildCNYArch(22, '茨廠街 · JALAN PETALING');
    southArch.position.set(0, 0, halfD - 6);
    group.add(southArch);

    // Continuous dense glowing red lantern canopy overhead end-to-end!
    const canopyGeo = new THREE.SphereGeometry(0.95, 8, 6);
    const canopyCount = 12 * 7;
    const canopyInst = new THREE.InstancedMesh(canopyGeo, lanternGlowMat, canopyCount);
    const cDummy = new THREE.Object3D();
    let ci = 0;
    for (let lz = -26; lz <= 46; lz += 6.5) {
      for (let lx = -12; lx <= 12; lx += 4.0) {
        if (ci >= canopyCount) break;
        cDummy.position.set(lx, 9.2 + Math.sin(lz * 0.2 + lx * 0.3) * 0.55, lz);
        cDummy.scale.set(1, 0.82, 1);
        cDummy.updateMatrix();
        canopyInst.setMatrixAt(ci++, cDummy.matrix);
      }
    }
    canopyInst.instanceMatrix.needsUpdate = true;
    group.add(canopyInst);

    // Live animated Lion Dance troupe performing & roaming right outside the temple courtyard!
    const pAnimProps: InteriorAnimatedProp[] = [];
    const pLion1 = buildLionDancer(0xdc2626, 0xfbbf24);
    pLion1.position.set(-4.2, 0.0, -21);
    pLion1.rotation.y = 0.35;
    (pLion1.userData.lionRig as LionDanceRig).baseX = -4.2;
    (pLion1.userData.lionRig as LionDanceRig).baseY = 0;
    (pLion1.userData.lionRig as LionDanceRig).baseZ = -21;
    (pLion1.userData.lionRig as LionDanceRig).patrolRx = 2.8;
    (pLion1.userData.lionRig as LionDanceRig).patrolRz = 3.2;
    (pLion1.userData.lionRig as LionDanceRig).speed = 0.9;
    (pLion1.userData.lionRig as LionDanceRig).phase = 0;
    group.add(pLion1);
    pLions.push(pLion1);

    const pLion2 = buildLionDancer(0xf59e0b, 0xef4444);
    pLion2.position.set(4.2, 0.0, -21);
    pLion2.rotation.y = -0.35;
    (pLion2.userData.lionRig as LionDanceRig).baseX = 4.2;
    (pLion2.userData.lionRig as LionDanceRig).baseY = 0;
    (pLion2.userData.lionRig as LionDanceRig).baseZ = -21;
    (pLion2.userData.lionRig as LionDanceRig).patrolRx = 2.8;
    (pLion2.userData.lionRig as LionDanceRig).patrolRz = 3.2;
    (pLion2.userData.lionRig as LionDanceRig).speed = 0.95;
    (pLion2.userData.lionRig as LionDanceRig).phase = Math.PI;
    group.add(pLion2);
    pLions.push(pLion2);

    // Traditional drummer beating the rhythm behind the temple lions
    const pDrummer = buildCNYDrummer(pAnimProps, 0);
    pDrummer.position.set(0, 0, -26.5);
    group.add(pDrummer);

    // === PACKED OPEN-AIR KOPITIAM & CHINATOWN RESTAURANTS (seated diners, steaming food & bare bulbs!) ===
    const marbleTopMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25, metalness: 0.08 });
    const legIronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.7 });
    const stoolRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48 });
    const stoolBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48 });
    const bowlMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.25 });
    const foodBrothMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.4 });
    const roastDuckMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.35 });
    const bulbWarmMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tableGeo = new THREE.CylinderGeometry(0.88, 0.88, 0.08, 12);
    const legGeo = new THREE.CylinderGeometry(0.06, 0.14, 0.74, 8);
    const stoolGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.44, 8);
    const seatedPtsP: Array<{ x: number; z: number; colIdx: number; sc: number }> = [];

    const addDiningCluster = (tx: number, tz: number, seed: number) => {
      // Round marble kopitiam table + iron base
      const tbl = new THREE.Mesh(tableGeo, marbleTopMat);
      tbl.position.set(tx, 0.78, tz);
      group.add(tbl);
      const tLeg = new THREE.Mesh(legGeo, legIronMat);
      tLeg.position.set(tx, 0.37, tz);
      group.add(tLeg);

      // Steaming bowls, teapot, roast duck platter & iced kopi cups on table
      for (let fi = 0; fi < 4; fi++) {
        const ang = (fi * Math.PI) / 2 + (seed % 3) * 0.25;
        const bx = tx + Math.cos(ang) * 0.38;
        const bz = tz + Math.sin(ang) * 0.38;
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.09, 8), bowlMat);
        bowl.position.set(bx, 0.86, bz);
        group.add(bowl);
        const soup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.02, 8),
          fi === 0 ? roastDuckMat : foodBrothMat,
        );
        soup.position.set(bx, 0.9, bz);
        group.add(soup);
      }
      const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), stoolRedMat);
      teapot.position.set(tx, 0.9, tz);
      group.add(teapot);

      // 4 red/blue plastic kopitiam stools + seated diners eating!
      for (let si = 0; si < 4; si++) {
        const ang = (si * Math.PI) / 2 + Math.PI * 0.25;
        const sx = tx + Math.cos(ang) * 1.12;
        const sz = tz + Math.sin(ang) * 1.12;
        const stool = new THREE.Mesh(stoolGeo, (seed + si) % 2 === 0 ? stoolRedMat : stoolBlueMat);
        stool.position.set(sx, 0.22, sz);
        group.add(stool);
        // Almost every stool occupied so restaurants feel genuinely packed!
        if ((seed + si) % 5 !== 0) {
          seatedPtsP.push({
            x: sx,
            z: sz,
            colIdx: (seed * 7 + si * 3) % 9,
            sc: 0.9 + ((seed + si) % 4) * 0.03,
          });
        }
      }
      // Bare warm hanging kopitiam bulb over table
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), bulbWarmMat);
      bulb.position.set(tx, 3.2, tz);
      group.add(bulb);
    };

    // Place 16 crowded kopitiam dining tables outside Kim Seng Kopi, Mui Kee Porridge, Roast Duck KL & Bak Kwa House!
    const restaurantCoords: Array<[number, number]> = [
      // East restaurants (Kim Seng Kopi, Mui Kee Porridge, Roast Duck KL)
      [9.4, -14], [9.4, -9.8], [9.4, -4.5], [9.4, 0.2], [9.4, 5.2], [9.4, 9.8], [9.4, 15.2], [9.4, 19.6],
      // West eateries (Bak Kwa House, Roast Chestnuts, Herbal Tea 1950, CNY Cookies)
      [-9.4, -14], [-9.4, -9.8], [-9.4, -4.5], [-9.4, 0.2], [-9.4, 5.2], [-9.4, 9.8], [-9.4, 15.2], [-9.4, 19.6],
    ];
    restaurantCoords.forEach(([tx, tz], idx) => addDiningCluster(tx, tz, idx + 1));

    // === 6 MID-STREET POP-UP NIGHT MARKET CARTS (dim sum, chestnuts, durian, bags, teh tarik, souvenirs!) ===
    const cartDefs: Array<{ z: number; awning: number; label: string; steam?: boolean }> = [
      { z: -12, awning: 0xdc2626, label: 'DIM SUM', steam: true },
      { z: -2, awning: 0xf59e0b, label: 'CHESTNUTS', steam: true },
      { z: 8, awning: 0x16a34a, label: 'DURIAN' },
      { z: 18, awning: 0x2563eb, label: 'BAGS & JERSEYS' },
      { z: 28, awning: 0xea580c, label: 'TEH TARIK', steam: true },
      { z: 38, awning: 0x9f1239, label: 'SOUVENIRS' },
    ];
    cartDefs.forEach((cd, ci) => {
      const cx = ci % 2 === 0 ? -2.2 : 2.2;
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cd.z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 3.8), woodMatP);
      base.position.y = 0.5;
      cg.add(base);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 4.0), marbleTopMat);
      top.position.y = 1.05;
      cg.add(top);
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.18, 4.4),
        new THREE.MeshStandardMaterial({ color: cd.awning, roughness: 0.55 }),
      );
      roof.position.y = 2.95;
      cg.add(roof);
      for (const px of [-1.25, 1.25]) {
        for (const pz of [-1.85, 1.85]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.95, 6), legIronMat);
          pole.position.set(px, 1.48, pz);
          cg.add(pole);
        }
      }
      // Glowing signage strip facing both directions
      const cSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.55, 3.6),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(cd.label, '#7f1d1d', '#fde047') }),
      );
      cSign.position.set(1.5, 2.55, 0);
      cg.add(cSign);
      const cSign2 = cSign.clone();
      cSign2.position.x = -1.5;
      cSign2.rotation.y = Math.PI;
      cg.add(cSign2);

      // Display goods on cart top (bamboo dim sum steamers / fruit mounds / merchandise boxes)
      for (let gi = -1; gi <= 1; gi++) {
        const goods = new THREE.Mesh(
          cd.steam
            ? new THREE.CylinderGeometry(0.42, 0.42, 0.48, 10)
            : new THREE.BoxGeometry(0.75, 0.42, 0.72),
          new THREE.MeshStandardMaterial({ color: cd.steam ? 0xd4a373 : cd.awning, roughness: 0.6 }),
        );
        goods.position.set(0, 1.32, gi * 1.15);
        cg.add(goods);
      }
      if (cd.steam) {
        for (let sp = 0; sp < 3; sp++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32 + sp * 0.12, 7, 5), incenseSmokeMat);
          puff.position.set((sp - 1) * 0.2, 1.85 + sp * 0.45, 0);
          cg.add(puff);
        }
      }
      group.add(cg);

      // Vendor + packed buyers surrounding every pop-up cart!
      addVisitor(cx + (ci % 2 === 0 ? -0.4 : 0.4), 0, cd.z, 600 + ci * 17);
      for (let q = 0; q < 6; q++) {
        const ang = (q / 6) * Math.PI * 2;
        addVisitor(cx + Math.cos(ang) * 2.35, 0, cd.z + Math.sin(ang) * 2.5, 700 + ci * 31 + q * 11);
      }
    });

    // Packed festive night market crowd watching lion dance & browsing stalls
    for (let gi = 0; gi < 48; gi++) {
      const gx = ((gi * 17) % 19) - 9;
      const gz = -18 + ((gi * 11) % 62);
      addVisitor(gx, 0, gz, 900 + gi * 19);
    }

    const crowdPaletteP = [0xdc2626, 0x2563eb, 0x0f766e, 0xf59e0b, 0x7c3aed, 0x334155, 0xec4899, 0x16a34a, 0xe2e8f0];
    const pBodyGeo = new THREE.CylinderGeometry(0.22, 0.26, 1.18, 6);
    const pHeadGeo = new THREE.SphereGeometry(0.17, 6, 5);
    const pBodies = new THREE.InstancedMesh(pBodyGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), crowdPtsP.length);
    const pHeads = new THREE.InstancedMesh(pHeadGeo, new THREE.MeshBasicMaterial({ color: 0xdca982 }), crowdPtsP.length);
    const pCol = new THREE.Color();
    crowdPtsP.forEach((cp, idx) => {
      cDummy.position.set(cp.x, cp.y + 0.59 * cp.sc, cp.z);
      cDummy.scale.setScalar(cp.sc);
      cDummy.updateMatrix();
      pBodies.setMatrixAt(idx, cDummy.matrix);
      pCol.setHex(crowdPaletteP[cp.colIdx]);
      pBodies.setColorAt(idx, pCol);
      cDummy.position.set(cp.x, cp.y + 1.35 * cp.sc, cp.z);
      cDummy.updateMatrix();
      pHeads.setMatrixAt(idx, cDummy.matrix);
    });
    pBodies.instanceMatrix.needsUpdate = true;
    if (pBodies.instanceColor) pBodies.instanceColor.needsUpdate = true;
    pHeads.instanceMatrix.needsUpdate = true;
    group.add(pBodies, pHeads);

    // Instanced Seated Diners packing all kopitiam & restaurant tables!
    if (seatedPtsP.length > 0) {
      const sBodies = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.21, 0.24, 0.72, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), seatedPtsP.length);
      const sHeads = new THREE.InstancedMesh(pHeadGeo, new THREE.MeshBasicMaterial({ color: 0xe0ae86 }), seatedPtsP.length);
      seatedPtsP.forEach((sp, idx) => {
        cDummy.position.set(sp.x, 0.76 * sp.sc, sp.z);
        cDummy.scale.setScalar(sp.sc);
        cDummy.updateMatrix();
        sBodies.setMatrixAt(idx, cDummy.matrix);
        pCol.setHex(crowdPaletteP[sp.colIdx]);
        sBodies.setColorAt(idx, pCol);
        cDummy.position.set(sp.x, 1.24 * sp.sc, sp.z);
        cDummy.updateMatrix();
        sHeads.setMatrixAt(idx, cDummy.matrix);
      });
      sBodies.instanceMatrix.needsUpdate = true;
      if (sBodies.instanceColor) sBodies.instanceColor.needsUpdate = true;
      sHeads.instanceMatrix.needsUpdate = true;
      group.add(sBodies, sHeads);
    }

    // Live strolling visitors walking up and down Jalan Petaling carrying shopping bags!
    const walkAgentsP: MallWalkAgent[] = [];
    for (let i = 0; i < 52; i++) {
      walkAgentsP.push({
        x: ((i % 7) - 3) * 1.9 + (i % 2 === 0 ? -4.2 : 4.2),
        z: -18 + ((i * 7) % 64),
        y: 0,
        dir: i % 2 === 0 ? 1 : -1,
        minZ: -20,
        maxZ: 46,
        speed: 1.45 + ((i * 7) % 10) * 0.12,
        phase: (i * 1.1) % (Math.PI * 2),
        scale: 0.9 + ((i * 5) % 8) * 0.025,
      });
    }
    const wpBodies = new THREE.InstancedMesh(pBodyGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), walkAgentsP.length);
    const wpHeads = new THREE.InstancedMesh(pHeadGeo, new THREE.MeshBasicMaterial({ color: 0xe0ae86 }), walkAgentsP.length);
    const wpBags = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.34, 0.14), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }), walkAgentsP.length);
    walkAgentsP.forEach((a, idx) => {
      pCol.setHex(crowdPaletteP[idx % crowdPaletteP.length]);
      wpBodies.setColorAt(idx, pCol);
      cDummy.position.set(a.x, a.y + 0.59 * a.scale, a.z);
      cDummy.scale.setScalar(a.scale);
      cDummy.updateMatrix();
      wpBodies.setMatrixAt(idx, cDummy.matrix);
      cDummy.position.set(a.x, a.y + 1.35 * a.scale, a.z);
      cDummy.updateMatrix();
      wpHeads.setMatrixAt(idx, cDummy.matrix);
      cDummy.position.set(a.x + 0.32, a.y + 0.44 * a.scale, a.z);
      cDummy.scale.setScalar(1);
      cDummy.updateMatrix();
      wpBags.setMatrixAt(idx, cDummy.matrix);
    });
    wpBodies.instanceMatrix.needsUpdate = true;
    if (wpBodies.instanceColor) wpBodies.instanceColor.needsUpdate = true;
    wpHeads.instanceMatrix.needsUpdate = true;
    wpBags.instanceMatrix.needsUpdate = true;
    wpBodies.frustumCulled = false;
    wpHeads.frustumCulled = false;
    wpBags.frustumCulled = false;
    group.add(wpBodies, wpHeads, wpBags);

    // Glowing EXIT arch back to street
    const exitArch = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 4.6, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7 }),
    );
    exitArch.position.set(0, 2.3, halfD - 1.1);
    group.add(exitArch);

    group.visible = false;
    return {
      group,
      light: interiorLight,
      floorY,
      centerX,
      centerZ,
      halfW,
      halfD,
      spawnX: centerX,
      spawnZ: centerZ + halfD - 9,
      exitX: centerX,
      exitZ: centerZ + halfD - 3,
      isMultiFloor: true,
      floors: [0],
      stores: pStores,
      walkCrowds: { bodies: wpBodies, heads: wpHeads, bags: wpBags, agents: walkAgentsP },
      lionDancers: pLions,
      animatedProps: pAnimProps,
      shopGems: pShopGems,
    };
  }

  // === GRAND 5-FLOOR BUSTLING MALAYSIAN SHOPPING MALL (UNIQUE LAYOUT PER MALL) ===
  const mallKey = id as MallInteriorKey;
  const theme = MALL_INTERIOR_THEMES[mallKey];
  const floorH = id === 'berjaya_ts' ? 7.6 : 7.0;
  const floors = [0, floorH, floorH * 2, floorH * 3, floorH * 4];
  const floorLabels = ['G', 'L1', 'L2', 'L3', 'L4'];
  const voidHalfW = theme.voidHalfW;
  const voidHalfD = theme.voidHalfD;
  const escX = theme.escalatorX;
  const catalog = MALAYSIAN_MALL_STORES[mallKey];

  const escalators: MallEscalatorDef[] = [];
  const landingDecks: MallLandingDeck[] = [];
  const stores: MallStoreDef[] = [];
  const escalatorSteps: NonNullable<InteriorRoomRig['escalatorSteps']> = [];
  const lionDancers: THREE.Group[] = [];
  const animatedProps: InteriorAnimatedProp[] = [];

  // Per-mall themed materials so every mall looks distinct while sharing across its 60 stores!
  const storePartitionMat = new THREE.MeshStandardMaterial({ color: theme.storePartitionHex, roughness: 0.6 });
  const storeInnerBackMat = new THREE.MeshStandardMaterial({ color: theme.storeFrontLightHex, roughness: 0.55 });
  const storeFloorLight = new THREE.MeshStandardMaterial({ color: id === 'low_yat' ? 0x334155 : 0xf1ece1, roughness: 0.35 });
  const storeFloorDark = new THREE.MeshStandardMaterial({ color: id === 'low_yat' ? 0x0f172a : 0x2a2d35, roughness: 0.38 });
  const storeFloorFood = new THREE.MeshStandardMaterial({ color: 0x9a6d43, roughness: 0.55 });
  const tableTopMat = new THREE.MeshStandardMaterial({ color: id === 'low_yat' ? 0x1e293b : 0xf3e8d2, roughness: 0.45 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.65 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38 });
  const rackMetalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.3 });
  const clothPalette = [0xdc2626, 0x2563eb, 0xf59e0b, 0x10b981, 0xec4899, 0x7c3aed, 0xf8fafc, 0x1f2937];
  const trussMat = new THREE.MeshStandardMaterial({ color: id === 'low_yat' ? 0x0f172a : 0x334155, metalness: 0.75, roughness: 0.32 });
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 });
  const railLedMat = new THREE.MeshBasicMaterial({ color: id === 'low_yat' ? 0x38bdf8 : id === 'suria' ? 0x7dd3fc : id === 'trx' ? 0x6ee7b7 : 0xfde68a });
  const carpetRedMat = new THREE.MeshStandardMaterial({ color: theme.accentHex, roughness: 0.85 });

  // Escalator pattern differs per mall!
  const escalatorSpecs: Array<{ from: number; to: number; startZ: number; endZ: number; side: 'south' | 'north' }> =
    theme.escalatorOrder === 'north_south'
      ? [
          { from: 0, to: 1, startZ: -14, endZ: -voidHalfD, side: 'north' },
          { from: 1, to: 2, startZ: 14, endZ: voidHalfD, side: 'south' },
          { from: 2, to: 3, startZ: -14, endZ: -voidHalfD, side: 'north' },
          { from: 3, to: 4, startZ: 14, endZ: voidHalfD, side: 'south' },
        ]
      : theme.escalatorOrder === 'staggered_trx'
        ? [
            { from: 0, to: 1, startZ: 16, endZ: voidHalfD, side: 'south' },
            { from: 1, to: 2, startZ: 16, endZ: voidHalfD, side: 'south' },
            { from: 2, to: 3, startZ: -16, endZ: -voidHalfD, side: 'north' },
            { from: 3, to: 4, startZ: -16, endZ: -voidHalfD, side: 'north' },
          ]
        : [
            { from: 0, to: 1, startZ: 16, endZ: voidHalfD, side: 'south' },
            { from: 1, to: 2, startZ: -16, endZ: -voidHalfD, side: 'north' },
            { from: 2, to: 3, startZ: 16, endZ: voidHalfD, side: 'south' },
            { from: 3, to: 4, startZ: -16, endZ: -voidHalfD, side: 'north' },
          ];

  // Outer perimeter mall walls (full mall height)
  [-1, 1].forEach((side) => {
    const wX = new THREE.Mesh(new THREE.BoxGeometry(1.2, height, halfD * 2), wallMat);
    wX.position.set(side * halfW, height * 0.5, 0);
    group.add(wX);
    const wZ = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, height, 1.2), wallMat);
    wZ.position.set(0, height * 0.5, side * halfD);
    group.add(wZ);
  });

  // Upper Floor Slabs (L1..L4) with custom-sized atrium void + cross-bridges
  const railGeoLong = new THREE.BoxGeometry(0.24, 1.15, voidHalfD * 2);
  const railGeoCross = new THREE.BoxGeometry(voidHalfW * 2, 1.15, 0.24);
  const drapeGeoLong = new THREE.BoxGeometry(0.26, 0.52, voidHalfD * 2);
  const drapeGeoCross = new THREE.BoxGeometry(voidHalfW * 2, 0.52, 0.26);

  const saleSignMat = new THREE.MeshStandardMaterial({
    map: makeSignTexture(
      id === 'low_yat' ? 'CNY TECH SALE · UP TO 50% OFF' : id === 'berjaya_ts' ? 'CNY CARNIVAL · RIDE & SHOP' : 'CNY 2027 SALE · UP TO 70% OFF',
      id === 'low_yat' ? '#0c4a6e' : id === 'trx' ? '#064e3b' : '#991b1b',
      id === 'low_yat' ? '#7dd3fc' : '#fde047',
    ),
    emissive: id === 'low_yat' ? 0x0ea5e9 : 0xf59e0b,
    emissiveIntensity: 0.34,
  });

  // Store grid coordinates scaled cleanly to each mall's unique atrium width & depth
  const storesPerSide = 6;
  const storeZoneStart = -(halfD - 10);
  const storeZoneEnd = halfD - 10;
  const storeStep = (storeZoneEnd - storeZoneStart) / storesPerSide;
  const storeFrontX = Math.min(halfW - 10, Math.max(voidHalfW + 10, halfW - 13));
  const storeBackX = halfW - 0.8;

  // Lightweight instanced collector for ALL static shoppers, seated diners, stage audience & clothing displays!
  const crowdPts: Array<{ x: number; y: number; z: number; colIdx: number; sc: number; seated?: boolean }> = [];
  const bagPts: Array<{ x: number; y: number; z: number; colIdx: number }> = [];
  const tablePts: Array<{ x: number; y: number; z: number }> = [];
  const clothPts: Array<{ x: number; y: number; z: number; colIdx: number }> = [];
  const mallShopDecor = createShopDecorCollector();
  const addShopper = (x: number, y: number, z: number, seed: number, seated = false, withBag = false) => {
    const colIdx = Math.abs(Math.floor(seed)) % 9;
    crowdPts.push({ x, y, z, colIdx, sc: 0.9 + ((Math.abs(Math.floor(seed * 7)) % 8) * 0.022), seated });
    if (withBag) {
      bagPts.push({ x: x + (seed % 2 === 0 ? 0.3 : -0.3), y: y + 0.42, z, colIdx: (colIdx + 3) % 8 });
    }
  };

  for (let f = 0; f < 5; f++) {
    const fy = floors[f];
    const fLabel = floorLabels[f];

    if (f > 0) {
      // West & East gallery floor decks (walkway + open store interior slabs)
      [-1, 1].forEach((side) => {
        const deckW = halfW - voidHalfW;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.72, halfD * 2), wallMat);
        deck.position.set(side * (voidHalfW + deckW * 0.5), fy - 0.36, 0);
        group.add(deck);

        // Safety balustrade facing atrium void
        const rail = new THREE.Mesh(railGeoLong, goldMat);
        rail.position.set(side * (voidHalfW + 0.14), fy + 0.65, 0);
        group.add(rail);
        const drape = new THREE.Mesh(drapeGeoLong, cnyRedMat);
        drape.position.set(side * (voidHalfW + 0.04), fy - 0.18, 0);
        group.add(drape);
      });

      // North & South wide cross-bridges connecting West & East galleries
      const bridgeDepth = halfD - voidHalfD;
      [-1, 1].forEach((zSide) => {
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(voidHalfW * 2, 0.72, bridgeDepth), wallMat);
        bridge.position.set(0, fy - 0.36, zSide * (voidHalfD + bridgeDepth * 0.5));
        group.add(bridge);

        // Cross-bridge railing with dynamic doorway openings aligned to this mall's escalators
        const hasEscHere = escalatorSpecs.some(
          (sp) => sp.to === f && ((zSide === 1 && sp.side === 'south') || (zSide === -1 && sp.side === 'north')),
        );
        if (hasEscHere) {
          const midW = Math.max(4, (escX - 2.3) * 2);
          const midRail = new THREE.Mesh(new THREE.BoxGeometry(midW, 1.15, 0.24), goldMat);
          midRail.position.set(0, fy + 0.65, zSide * (voidHalfD + 0.14));
          group.add(midRail);
          const endW = Math.max(0.4, voidHalfW - (escX + 2.3));
          if (endW > 0.3) {
            [-1, 1].forEach((es) => {
              const endRail = new THREE.Mesh(new THREE.BoxGeometry(endW, 1.15, 0.24), goldMat);
              endRail.position.set(es * (voidHalfW - endW * 0.5), fy + 0.65, zSide * (voidHalfD + 0.14));
              group.add(endRail);
            });
          }
        } else {
          const bRail = new THREE.Mesh(railGeoCross, goldMat);
          bRail.position.set(0, fy + 0.65, zSide * (voidHalfD + 0.14));
          group.add(bRail);
        }
        const bDrape = new THREE.Mesh(drapeGeoCross, cnyRedMat);
        bDrape.position.set(0, fy - 0.18, zSide * (voidHalfD + 0.04));
        group.add(bDrape);
      });

      // Hanging floor directory badge at void edge
      const floorBadge = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 1.3, 0.3),
        new THREE.MeshStandardMaterial({
          map: makeSignTexture(
            f === 4 ? `${fLabel} · FOOD COURT & CINEMA` : f === 3 ? `${fLabel} · SPORTS & LUXURY` : f === 2 ? `${fLabel} · BEAUTY & TECH` : `${fLabel} · FASHION & RETAIL`,
            '#1e293b',
            '#fde047',
          ),
          emissive: 0xf59e0b,
          emissiveIntensity: 0.25,
        }),
      );
      floorBadge.position.set(0, fy + 4.4, voidHalfD + 0.25);
      group.add(floorBadge);
    }

    // Enterable Malaysian Stores lining BOTH West & East flanks on EVERY floor (12 per floor × 5 = 60 stores!)
    const floorCatalog = catalog[f];
    ([-1, 1] as const).forEach((side, sideIdx) => {
      for (let i = 0; i < storesPerSide; i++) {
        const storeMeta = floorCatalog[sideIdx * storesPerSide + i];
        const z0 = storeZoneStart + i * storeStep;
        const z1 = z0 + storeStep;
        const sz = (z0 + z1) * 0.5;
        const innerMinX = side === -1 ? -storeBackX : storeFrontX;
        const innerMaxX = side === -1 ? -storeFrontX : storeBackX;
        const storeCenterX = (innerMinX + innerMaxX) * 0.5;
        const storeDepthX = innerMaxX - innerMinX;

        stores.push({
          name: storeMeta.name,
          category: storeMeta.category,
          floor: f,
          floorLabel: fLabel,
          minX: innerMinX,
          maxX: innerMaxX,
          minZ: z0 + 0.4,
          maxZ: z1 - 0.4,
        });

        // Distinct interior floor mat (you immediately feel like you stepped INSIDE a different store!)
        const sFloorMat =
          storeMeta.category === 'food' || storeMeta.category === 'cafe'
            ? storeFloorFood
            : storeMeta.category === 'cinema' || storeMeta.name === 'SEPHORA' || storeMeta.name === 'NIKE' || storeMeta.name === 'ADIDAS'
              ? storeFloorDark
              : storeFloorLight;
        const sFloor = new THREE.Mesh(new THREE.BoxGeometry(storeDepthX - 0.2, 0.1, storeStep - 0.8), sFloorMat);
        sFloor.position.set(storeCenterX, fy + 0.05, sz);
        group.add(sFloor);

        // Partition wall separating neighboring stores (open wide front doorway!)
        const partWall = new THREE.Mesh(new THREE.BoxGeometry(storeDepthX, floorH - 0.8, 0.45), storePartitionMat);
        partWall.position.set(storeCenterX, fy + (floorH - 0.8) * 0.5, z0);
        group.add(partWall);

        // Storefront fascia header & glowing Malaysian brand sign (high enough to walk cleanly underneath!)
        const header = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 2.25, storeStep - 0.4),
          storeMeta.category === 'cinema' ? carpetRedMat : storeInnerBackMat,
        );
        header.position.set(side * storeFrontX, fy + floorH - 1.5, sz);
        group.add(header);

        const sSign = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 1.55, storeStep - 1.6),
          new THREE.MeshStandardMaterial({
            map: makeSignTexture(storeMeta.name, storeMeta.color, '#fef9c3'),
            emissive: 0xffffff,
            emissiveIntensity: 0.22,
          }),
        );
        sSign.position.set(side * (storeFrontX - 0.25), fy + floorH - 1.5, sz);
        if (side === 1) sSign.rotation.y = Math.PI;
        group.add(sSign);

        // Back wall accent counter inside every store
        const backX = side * (storeBackX - 1.8);
        const counter = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 1.15, 6.0),
          storeMeta.category === 'food' || storeMeta.category === 'cafe' ? woodMat : counterMat,
        );
        counter.position.set(backX, fy + 0.58, sz);
        group.add(counter);

        // Tailored enterable interior props based on store category!
        if (storeMeta.category === 'food' || storeMeta.category === 'cafe') {
          // Dining tables inside the restaurant + outdoor terrace table right outside!
          [-3.2, 3.2].forEach((dz) => {
            tablePts.push({ x: storeCenterX - side * 1.4, y: fy, z: sz + dz });
            addShopper(storeCenterX - side * 1.4 - 0.85, fy, sz + dz, f * 31 + i * 7 + dz, true);
            addShopper(storeCenterX - side * 1.4 + 0.85, fy, sz + dz, f * 17 + i * 11 + dz, true);
          });
          // Bustling cafe/restaurant outdoor seating spilling into the concourse!
          const terraceX = side * (storeFrontX - 4.2);
          tablePts.push({ x: terraceX, y: fy, z: sz });
          addShopper(terraceX - 0.85, fy, sz, f * 41 + i * 13, true);
          addShopper(terraceX + 0.85, fy, sz, f * 29 + i * 19, true);
          // Cashier standing behind counter
          addShopper(backX + side * 0.95, fy, sz, f * 53 + i * 3);
        } else if (storeMeta.category === 'fashion') {
          // Clothing racks with colorful hanging shirts & dresses inside H&M / Padini / Uniqlo / Zara!
          [-3.6, 0, 3.6].forEach((dz, ri) => {
            const rackBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.1), rackMetalMat);
            rackBar.position.set(storeCenterX - side * 0.8, fy + 1.55, sz + dz);
            group.add(rackBar);
            for (let ci = -1.5; ci <= 1.5; ci += 1.0) {
              clothPts.push({
                x: storeCenterX - side * 0.8 + ci,
                y: fy + 1.15,
                z: sz + dz,
                colIdx: (f + i + ri + Math.round(ci + 2)) % clothPalette.length,
              });
            }
          });
          addShopper(storeCenterX - side * 1.6, fy, sz + 2.2, f * 37 + i * 9, false, true);
          addShopper(storeCenterX - side * 0.2, fy, sz - 2.6, f * 23 + i * 15, false, true);
          addShopper(backX + side * 0.95, fy, sz, f * 11 + i * 7);
        } else if (storeMeta.category === 'cinema') {
          // Red velvet carpet + glowing cinema lobby
          const rug = new THREE.Mesh(new THREE.BoxGeometry(storeDepthX - 1.5, 0.08, 6.2), carpetRedMat);
          rug.position.set(storeCenterX, fy + 0.12, sz);
          group.add(rug);
          addShopper(storeCenterX - side * 2.2, fy, sz - 1.6, f * 19 + i, false, false);
          addShopper(storeCenterX - side * 2.2, fy, sz + 1.6, f * 23 + i, false, false);
          addShopper(backX + side * 0.95, fy, sz, f * 59 + i);
        } else {
          // Display tables / retail shelves for Sephora, MR. DIY, Watsons, Apple, JD Sports, Nike!
          [-3.2, 3.2].forEach((dz) => {
            const island = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.95, 1.5), storeInnerBackMat);
            island.position.set(storeCenterX - side * 0.8, fy + 0.48, sz + dz);
            group.add(island);
          });
          addShopper(storeCenterX - side * 1.8, fy, sz, f * 43 + i * 5, false, true);
          addShopper(storeCenterX + side * 0.6, fy, sz + 2.8, f * 13 + i * 17, false, true);
          addShopper(backX + side * 0.95, fy, sz, f * 31 + i);
        }

        // Sale flag hanging beside every second boutique on L1-L3
        if (f >= 1 && f <= 3 && i % 2 === 0) {
          const saleFlag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 1.9), saleSignMat);
          saleFlag.position.set(side * (voidHalfW + 0.9), fy + 3.8, sz);
          group.add(saleFlag);
        }

        // Decorate EVERY SINGLE SHOP with red lanterns, Hengfu/Chunlian CNY banners & buyable item podium!
        mallShopDecor.addShop({
          side,
          frontX: storeFrontX,
          backX: storeBackX,
          centerZ: sz,
          storeStep,
          floorY: fy,
          floorH,
          storeName: storeMeta.name,
          category: storeMeta.category,
          index: f * 12 + sideIdx * 6 + i,
        });
      }

      // Closing south partition cap
      const endPart = new THREE.Mesh(new THREE.BoxGeometry(storeDepthXOrDefault(halfW, storeFrontX), floorH - 0.8, 0.45), storePartitionMat);
      endPart.position.set(side * ((storeFrontX + storeBackX) * 0.5), fy + (floorH - 0.8) * 0.5, storeZoneEnd);
      group.add(endPart);
    });

    // Bustling gallery concourse shoppers standing & chatting on every floor
    for (let gi = 0; gi < 10; gi++) {
      const side = gi % 2 === 0 ? -1 : 1;
      const gx = side * (25 + (gi % 3) * 2.1);
      const gz = -34 + gi * 7.2;
      addShopper(gx, fy, gz, f * 71 + gi * 13, false, gi % 2 === 0);
    }

    // L4 Food Court packed dining tables on North & South wide cross-bridges overlooking the atrium!
    if (f === 4) {
      [-45, 45].forEach((bz) => {
        for (let tx = -14; tx <= 14; tx += 7) {
          tablePts.push({ x: tx, y: fy, z: bz });
          addShopper(tx - 0.9, fy, bz, 500 + tx + bz, true);
          addShopper(tx + 0.9, fy, bz, 600 + tx + bz, true);
          addShopper(tx, fy, bz + 0.95, 700 + tx + bz, true);
        }
      });
    }
  }

  // === WORKING ESCALATORS CONNECTING ALL 5 FLOORS (DYNAMIC PER MALL) ===
  escalatorSpecs.forEach((sp) => {
    const startY = floors[sp.from];
    const endY = floors[sp.to];
    const rise = endY - startY;
    const run = sp.endZ - sp.startZ;
    const absRun = Math.abs(run);
    const len = Math.hypot(absRun, rise);
    const slopeAngle = Math.atan2(rise, absRun);
    const signZ = Math.sign(run);

    // Side landing platforms linking the lower end cleanly into West & East galleries!
    if (sp.from > 0) {
      const landZMin = sp.side === 'south' ? sp.startZ - 4.5 : sp.startZ;
      const landZMax = sp.side === 'south' ? sp.startZ : sp.startZ + 4.5;
      [-1, 1].forEach((side) => {
        const inner = Math.max(4, escX - 2.9);
        const minX = side === -1 ? -voidHalfW : inner;
        const maxX = side === -1 ? -inner : voidHalfW;
        const deck = new THREE.Mesh(
          new THREE.BoxGeometry(maxX - minX, 0.55, landZMax - landZMin),
          wallMat,
        );
        deck.position.set((minX + maxX) * 0.5, startY - 0.28, (landZMin + landZMax) * 0.5);
        group.add(deck);
        landingDecks.push({ minX, maxX, minZ: landZMin, maxZ: landZMax, y: startY });
      });
    }

    // West escalator = UP (-escX), East escalator = DOWN (+escX)
    (['up', 'down'] as const).forEach((dir) => {
      const ex = dir === 'up' ? -escX : escX;
      const escId = `esc_${sp.from}_${sp.to}_${dir}`;
      escalators.push({
        id: escId,
        x: ex,
        halfWidth: 1.75,
        startZ: sp.startZ,
        endZ: sp.endZ,
        startY,
        endY,
        fromFloor: sp.from,
        toFloor: sp.to,
        dir,
      });

      // Structural inclined metal truss
      const truss = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, len), trussMat);
      truss.position.set(ex, (startY + endY) * 0.5 - 0.25, (sp.startZ + sp.endZ) * 0.5);
      truss.rotation.x = -signZ * slopeAngle;
      group.add(truss);

      // Glass balustrades & glowing golden handrails on both sides
      [-1.55, 1.55].forEach((sideOff) => {
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, len), glassWallMat);
        glass.position.set(ex + sideOff, (startY + endY) * 0.5 + 0.55, (sp.startZ + sp.endZ) * 0.5);
        glass.rotation.x = -signZ * slopeAngle;
        group.add(glass);

        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, len + 0.4), railLedMat);
        rail.position.set(ex + sideOff, (startY + endY) * 0.5 + 1.15, (sp.startZ + sp.endZ) * 0.5);
        rail.rotation.x = -signZ * slopeAngle;
        group.add(rail);
      });

      // Animated moving escalator step treads (8 treads per flight!)
      const stepCount = 8;
      for (let s = 0; s < stepCount; s++) {
        const phase = s / stepCount;
        const tread = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.18, 0.72), stepMat);
        tread.position.set(
          ex,
          startY + (endY - startY) * phase,
          sp.startZ + (sp.endZ - sp.startZ) * phase,
        );
        group.add(tread);
        escalatorSteps.push({
          mesh: tread,
          startZ: sp.startZ,
          endZ: sp.endZ,
          startY,
          endY,
          phase,
          dir: dir === 'up' ? 1 : -1,
        });
      }

      // Floating directional sign at escalator entry
      const arrowTex =
        dir === 'up'
          ? makeSignTexture(`▲ UP · ${floorLabels[sp.to]}`, '#065f46', '#d1fae5')
          : makeSignTexture(`▼ DOWN · ${floorLabels[sp.from]}`, '#7c2d12', '#ffedd5');
      const arrowSign = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.72, 0.18),
        new THREE.MeshStandardMaterial({ map: arrowTex, emissive: dir === 'up' ? 0x10b981 : 0xf97316, emissiveIntensity: 0.45 }),
      );
      arrowSign.position.set(ex, (dir === 'up' ? startY : endY) + 2.8, dir === 'up' ? sp.startZ : sp.endZ);
      group.add(arrowSign);
    });
  });

  // === UNIQUE CEILING & SKYLIGHT STYLE PER MALL ===
  const ceil = new THREE.Mesh(
    new THREE.BoxGeometry(halfW * 2, 0.75, halfD * 2),
    new THREE.MeshStandardMaterial({ color: theme.skylightHex, emissive: theme.skylightEmissive, emissiveIntensity: id === 'low_yat' ? 0.22 : 0.48 }),
  );
  ceil.position.y = height;
  group.add(ceil);

  if (theme.ceilingStyle === 'gold_arches') {
    for (let rz = -halfD + 12; rz <= halfD - 12; rz += 16) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.9, 1.0), goldMat);
      rib.position.set(0, height - 0.55, rz);
      group.add(rib);
    }
  } else if (theme.ceilingStyle === 'aqua_skylight') {
    // Sleek vaulted aqua ribs running lengthwise + circular dome ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(15, 0.85, 8, 28), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, height - 0.9, -4);
    group.add(ring);
    [-12, 0, 12].forEach((rx) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, halfD * 1.9), goldMat);
      beam.position.set(rx, height - 0.65, 0);
      group.add(beam);
    });
  } else if (theme.ceilingStyle === 'wood_slats') {
    const slatMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.72 });
    for (let rz = -halfD + 6; rz <= halfD - 6; rz += 8) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(voidHalfW * 2.1, 0.75, 1.8), slatMat);
      slat.position.set(0, height - 0.7, rz);
      group.add(slat);
    }
  } else if (theme.ceilingStyle === 'carnival_ribs') {
    const carnivalCols = [0xef4444, 0xf59e0b, 0x3b82f6, 0xec4899, 0x10b981];
    for (let i = 0; i < 6; i++) {
      const rz = -halfD + 12 + i * 16;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(halfW * 2, 0.85, 1.15),
        new THREE.MeshBasicMaterial({ color: carnivalCols[i % carnivalCols.length] }),
      );
      rib.position.set(0, height - 0.65, rz);
      group.add(rib);
    }
  } else if (theme.ceilingStyle === 'neon_truss') {
    const neonCyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const neonMag = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
    for (let rz = -halfD + 10; rz <= halfD - 10; rz += 12) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(voidHalfW * 2.4, 0.45, 0.45), rz % 24 === 0 ? neonCyan : neonMag);
      bar.position.set(0, height - 1.2, rz);
      group.add(bar);
    }
  } else if (theme.ceilingStyle === 'lantern_canopy') {
    // Low cozy zig-zag street-bazaar lantern cords filling the atrium!
    const cordMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
    for (let rz = -halfD + 10; rz <= halfD - 10; rz += 11) {
      const cord = new THREE.Mesh(new THREE.BoxGeometry(voidHalfW * 2, 0.14, 0.14), cordMat);
      cord.position.set(0, 19 + (rz % 22 === 0 ? 1.5 : -1.0), rz);
      group.add(cord);
    }
  }

  // === MALL-SPECIFIC ICONIC SIGNATURE CENTERPIECES ===
  if (id === 'pavilion') {
    // Pavilion KL Grand Spanish Steps with red carpet at North End
    for (let s = 0; s < 7; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(24, 0.55, 2.2), wallMat);
      st.position.set(0, 0.28 + s * 0.52, -halfD + 15 - s * 1.9);
      group.add(st);
    }
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.12, 16), cnyRedMat);
    carpet.position.set(0, 2.15, -halfD + 9.5);
    carpet.rotation.x = 0.26;
    group.add(carpet);
  } else if (id === 'suria') {
    // Signature Suria KLCC indoor musical reflecting fountain pool in the North atrium!
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(9.5, 10.2, 0.85, 28),
      new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.25 }),
    );
    basin.position.set(0, 0.42, -14);
    group.add(basin);
    const poolWater = new THREE.Mesh(
      new THREE.CylinderGeometry(8.6, 8.6, 0.16, 28),
      new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.78, roughness: 0.08, metalness: 0.2 }),
    );
    poolWater.position.set(0, 0.86, -14);
    group.add(poolWater);
    const jetMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 });
    [-4.2, -2.1, 0, 2.1, 4.2].forEach((jx, idx) => {
      const baseH = idx === 2 ? 9.5 : 5.5;
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.55, baseH, 8), jetMat);
      jet.position.set(jx, 0.9 + baseH * 0.5, -14);
      group.add(jet);
      animatedProps.push({ kind: 'fountain', obj: jet, phase: idx * 0.9, baseY: 0.9, baseH });
    });
  } else if (id === 'trx') {
    // Sleek glass observation elevator shaft + lush indoor biophilic planter islands
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(5.6, height, 5.6), glassWallMat);
    shaft.position.set(0, height * 0.5, -halfD + 12);
    group.add(shaft);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.6, 4.4), goldMat);
    cab.position.set(0, 14.5, -halfD + 12);
    group.add(cab);
    const planterMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.72 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    [-16, -28].forEach((pz) => {
      [-9, 9].forEach((px) => {
        const planter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 7.2), planterMat);
        planter.position.set(px, 0.5, pz);
        group.add(planter);
        const shrub = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.2, 6.4), hedgeMat);
        shrub.position.set(px, 1.35, pz);
        group.add(shrub);
      });
    });
  } else if (id === 'berjaya_ts') {
    // Signature Berjaya Times Square Indoor Supersonic Odyssey Rollercoaster Loop + animated train!
    const coasterRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.55, roughness: 0.3 });
    const loopTrack = new THREE.Mesh(new THREE.TorusGeometry(9.8, 0.56, 10, 32), coasterRed);
    loopTrack.position.set(0, 22.0, -14);
    group.add(loopTrack);
    const railRun = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 62), goldMat);
    railRun.position.set(-9.8, 20.5, 8);
    group.add(railRun);
    const railRun2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 62), goldMat);
    railRun2.position.set(9.8, 24.0, 8);
    group.add(railRun2);
    const trainCar = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.5, 6.8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.4 }),
    );
    trainCar.position.set(0, 31.8, -14);
    group.add(trainCar);
    animatedProps.push({ kind: 'coaster', obj: trainCar, phase: 0, baseY: 22.0 });
  } else if (id === 'low_yat') {
    // Glowing Neon Blue/Magenta IT & Gaming Atrium Pillars + rotating holographic tech cube + LED floor strips!
    const neonBlue = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.9 });
    const neonMag = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xc026d3, emissiveIntensity: 0.85 });
    [-11.5, 11.5].forEach((px, idx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, height - 2, 10), idx === 0 ? neonBlue : neonMag);
      col.position.set(px, (height - 2) * 0.5, -halfD + 12);
      group.add(col);
      // Glowing floor walkway strips guiding shoppers down the tech alley
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, halfD * 1.6), neonBlue);
      strip.position.set(px * 0.8, 0.04, 0);
      group.add(strip);
    });
    const holoCube = new THREE.Mesh(
      new THREE.OctahedronGeometry(4.2, 0),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.7, wireframe: true }),
    );
    holoCube.position.set(0, 17, -6);
    group.add(holoCube);
    animatedProps.push({ kind: 'holoCube', obj: holoCube, phase: 0, baseY: 17 });
  } else if (id === 'sungei_wang') {
    // Retro arcade neon arch over the bazaar entrance lane
    const neonPink = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.45, 8, 24, Math.PI), neonPink);
    arch.position.set(0, 0.6, 8);
    group.add(arch);
  }

  // === GROUND FLOOR CNY 2027 EVENT STAGE (UNIQUE SHAPE & POSITION PER MALL) ===
  const stageX = theme.stageX;
  const stageZ = theme.stageZ;
  const stageGeo =
    theme.stageShape === 'square'
      ? new THREE.BoxGeometry(17.5, 1.1, 14.5)
      : theme.stageShape === 'diamond'
        ? new THREE.CylinderGeometry(9.6, 10.2, 1.1, 4)
        : theme.stageShape === 'hex'
          ? new THREE.CylinderGeometry(9.2, 9.8, 1.1, 6)
          : new THREE.CylinderGeometry(9.2, 10.0, 1.1, 20);
  const stageRimGeo =
    theme.stageShape === 'square'
      ? new THREE.BoxGeometry(18.1, 0.2, 15.1)
      : theme.stageShape === 'diamond'
        ? new THREE.CylinderGeometry(9.9, 9.9, 0.2, 4)
        : theme.stageShape === 'hex'
          ? new THREE.CylinderGeometry(9.5, 9.5, 0.2, 6)
          : new THREE.CylinderGeometry(9.5, 9.5, 0.2, 20);

  const stageBase = new THREE.Mesh(stageGeo, cnyRedMat);
  stageBase.position.set(stageX, 0.55, stageZ);
  if (theme.stageShape === 'oval') stageBase.scale.set(1.25, 1, 0.85);
  group.add(stageBase);
  const stageRim = new THREE.Mesh(stageRimGeo, goldMat);
  stageRim.position.set(stageX, 1.12, stageZ);
  if (theme.stageShape === 'oval') stageRim.scale.set(1.25, 1, 0.85);
  group.add(stageRim);

  // Stage LED backdrop arch
  const backdrop = new THREE.Mesh(
    new THREE.BoxGeometry(15.5, 6.2, 0.5),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture(
        theme.stageLabel,
        id === 'low_yat' ? '#0c4a6e' : id === 'trx' ? '#064e3b' : '#7f1d1d',
        id === 'low_yat' ? '#7dd3fc' : '#fde047',
      ),
      emissive: id === 'low_yat' ? 0x0ea5e9 : 0xf59e0b,
      emissiveIntensity: 0.45,
    }),
  );
  backdrop.position.set(stageX, 4.2, stageZ - 6.8);
  group.add(backdrop);

  const megaChoiShen = buildChoiShenStatue(2.35);
  megaChoiShen.position.set(stageX, 1.15, stageZ - 2.9);
  group.add(megaChoiShen);

  // Live animated CNY Drummer keeping the beat on stage
  const drummer = buildCNYDrummer(animatedProps, id.length * 0.7);
  drummer.position.set(stageX, 1.15, stageZ + 0.2);
  group.add(drummer);

  // Two actively moving, leaping, articulated Lion Dance troupes on every mall stage!
  const lionRed = buildLionDancer(id === 'low_yat' ? 0x0ea5e9 : 0xdc2626, 0xfbbf24);
  lionRed.position.set(stageX - 4.4, 1.15, stageZ + 2.6);
  lionRed.rotation.y = 0.3;
  const lr = lionRed.userData.lionRig as LionDanceRig;
  lr.baseX = stageX - 3.6;
  lr.baseY = 1.15;
  lr.baseZ = stageZ + 2.5;
  lr.patrolRx = 2.6;
  lr.patrolRz = 1.9;
  lr.speed = 0.95;
  lr.phase = 0;
  group.add(lionRed);
  lionDancers.push(lionRed);

  const lionGold = buildLionDancer(id === 'trx' ? 0x10b981 : 0xf59e0b, 0xef4444);
  lionGold.position.set(stageX + 4.4, 1.15, stageZ + 2.6);
  lionGold.rotation.y = -0.3;
  const lg = lionGold.userData.lionRig as LionDanceRig;
  lg.baseX = stageX + 3.6;
  lg.baseY = 1.15;
  lg.baseZ = stageZ + 2.5;
  lg.patrolRx = 2.6;
  lg.patrolRz = 1.9;
  lg.speed = 1.02;
  lg.phase = Math.PI;
  group.add(lionGold);
  lionDancers.push(lionGold);

  // Big festive event crowd gathered facing the stage (flips north/south depending on stage position!)
  const audienceDir = stageZ > 8 ? -1 : 1;
  for (let row = 0; row < 4; row++) {
    const count = 11 - row;
    for (let i = 0; i < count; i++) {
      const px = stageX + (i - (count - 1) * 0.5) * 2.0 + (row % 2) * 0.4;
      const pz = stageZ + audienceDir * (10.5 + row * 2.4);
      if (Math.abs(pz) < halfD - 6) {
        addShopper(px, 0, pz, 900 + row * 17 + i * 11, false, i % 4 === 0);
      }
    }
  }

  // Ground-floor thematic decor (cherry blossoms vs tropical palms vs garden trees)
  if (theme.decorStyle === 'cherry') {
    [
      [-13, -24], [13, -24], [-13, 6], [13, 6],
      [-23, -28], [23, -28], [-23, 22], [23, 22],
    ].forEach(([bx, bz]) => {
      const tree = buildCherryBlossomTree(1.22);
      tree.position.set(bx, 0, bz);
      group.add(tree);
    });
  } else if (theme.decorStyle === 'palms' || theme.decorStyle === 'garden') {
    [
      [-14, -22], [14, -22], [-14, 0], [14, 0], [-14, 24], [14, 24],
    ].forEach(([bx, bz]) => {
      const palm = buildPalmTree(theme.decorStyle === 'garden' ? 10.5 : 8.8);
      palm.position.set(bx, 0, bz);
      group.add(palm);
    });
  } else if (theme.decorStyle === 'festive_mix') {
    [-16, 16].forEach((bx) => {
      const cherry = buildCherryBlossomTree(1.25);
      cherry.position.set(bx, 0, -28);
      group.add(cherry);
      const palm = buildPalmTree(9.2);
      palm.position.set(bx, 0, 2);
      group.add(palm);
    });
  }

  // Pop-Up CNY Kiosks arranged uniquely per mall!
  const kioskCoords: Array<[number, number]> =
    theme.kioskLayout === 'corners'
      ? [[-24, -4], [24, -4], [-24, 24], [24, 24]]
      : theme.kioskLayout === 'west_east_stagger'
        ? [[-22, -16], [22, -6], [-22, 10], [22, 24]]
        : theme.kioskLayout === 'center_spine'
          ? [[0, -14], [0, -2], [0, 22], [0, 32]]
          : theme.kioskLayout === 'north_bazaar'
            ? [[-12, -24], [12, -24], [-18, -8], [18, -8]]
            : theme.kioskLayout === 'tech_spine'
              ? [[0, 4], [0, 16], [0, 28], [-11, 16]]
              : [[-9.5, 2], [9.5, 2], [-9.5, 14], [9.5, 14], [-9.5, 26], [9.5, 26]];

  kioskCoords.forEach(([kx, kz], idx) => {
    const label = theme.kioskNames[idx % theme.kioskNames.length];
    const booth = new THREE.Group();
    booth.position.set(kx, 0, kz);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.25, 2.7), cnyRedMat);
    counter.position.y = 0.62;
    booth.add(counter);
    const top = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.4, 3.1), goldMat);
    top.position.y = 3.45;
    booth.add(top);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.9, 0.25),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture(
          label,
          id === 'low_yat' ? '#0c4a6e' : id === 'trx' ? '#064e3b' : '#7f1d1d',
          id === 'low_yat' ? '#7dd3fc' : '#fde047',
        ),
        emissive: id === 'low_yat' ? 0x0ea5e9 : 0xfbbf24,
        emissiveIntensity: 0.3,
      }),
    );
    sign.position.set(0, 3.95, 0);
    booth.add(sign);
    group.add(booth);
    addShopper(kx, 0, kz + 2.2, 1200 + idx * 17, false, true);
    addShopper(kx + 1.8, 0, kz - 2.1, 1300 + idx * 23, false, false);
  });

  // Overhead mall-specific banners & soaring red lantern chandeliers!
  [-20, 6, 26].forEach((bz, idx) => {
    const bText = theme.bannerLabels[idx];
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(28, voidHalfW * 1.45), 3.1, 0.35),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture(
          bText,
          id === 'low_yat' ? '#0c4a6e' : id === 'trx' ? '#064e3b' : '#991b1b',
          id === 'low_yat' ? '#7dd3fc' : '#fde047',
        ),
        emissive: id === 'low_yat' ? 0x0ea5e9 : 0xf59e0b,
        emissiveIntensity: 0.42,
      }),
    );
    banner.position.set(0, height - 8.5, bz);
    group.add(banner);
  });

  const giantLantGeo = new THREE.SphereGeometry(id === 'sungei_wang' ? 1.15 : 1.5, 10, 8);
  const lantYBase = id === 'sungei_wang' ? 18.2 : height - 4.4;
  [-28, -12, 4, 20, 34].forEach((lz, idx) => {
    const count = id === 'low_yat' ? 3 : idx % 2 === 0 ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const lx = (i - (count - 1) * 0.5) * Math.min(6.8, (voidHalfW * 1.35) / Math.max(2, count - 1));
      const ly = lantYBase - (i % 2) * (id === 'sungei_wang' ? 1.2 : 2.4);
      const lant = new THREE.Mesh(giantLantGeo, lanternGlowMat);
      lant.scale.set(1, 0.8, 1);
      lant.position.set(lx, ly, lz);
      group.add(lant);
    }
  });

  // Flush ALL 60 shops' instanced red lanterns, CNY Hengfu/Chunlian banners & buyable item podiums!
  const mallShopGems = mallShopDecor.flush(group);

  // === INSTANCED BATCHES: DINING TABLES, CLOTHES, STATIC CROWDS & LIVE WALKING SHOPPERS ===
  // 1. Dining tables + chairs (2 draw calls for ALL restaurants & L4 food court!)
  if (tablePts.length > 0) {
    const tGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.12, 8);
    const tPedGeo = new THREE.CylinderGeometry(0.14, 0.35, 0.78, 6);
    const tInst = new THREE.InstancedMesh(tGeo, tableTopMat, tablePts.length);
    const pInst = new THREE.InstancedMesh(tPedGeo, woodMat, tablePts.length);
    const dummy = new THREE.Object3D();
    tablePts.forEach((tp, idx) => {
      dummy.position.set(tp.x, tp.y + 0.82, tp.z);
      dummy.updateMatrix();
      tInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(tp.x, tp.y + 0.39, tp.z);
      dummy.updateMatrix();
      pInst.setMatrixAt(idx, dummy.matrix);
    });
    tInst.instanceMatrix.needsUpdate = true;
    pInst.instanceMatrix.needsUpdate = true;
    group.add(tInst, pInst);
  }

  // 2. Hanging fashion garments inside H&M, Padini, Uniqlo, Zara (1 draw call total!)
  if (clothPts.length > 0) {
    const cGeo = new THREE.BoxGeometry(0.45, 0.72, 0.18);
    const cMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const cInst = new THREE.InstancedMesh(cGeo, cMat, clothPts.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    clothPts.forEach((cp, idx) => {
      dummy.position.set(cp.x, cp.y, cp.z);
      dummy.updateMatrix();
      cInst.setMatrixAt(idx, dummy.matrix);
      col.setHex(clothPalette[cp.colIdx]);
      cInst.setColorAt(idx, col);
    });
    cInst.instanceMatrix.needsUpdate = true;
    if (cInst.instanceColor) cInst.instanceColor.needsUpdate = true;
    group.add(cInst);
  }

  // 3. Static bustling diners, event audience & store shoppers (3 draw calls for 150+ people!)
  const crowdPalette = [0xdc2626, 0x2563eb, 0x0f766e, 0xf59e0b, 0x7c3aed, 0x334155, 0xec4899, 0x16a34a, 0xe2e8f0];
  if (crowdPts.length > 0) {
    const bodyGeo = new THREE.CylinderGeometry(0.22, 0.26, 1.18, 6);
    const headGeo = new THREE.SphereGeometry(0.17, 6, 5);
    const bodies = new THREE.InstancedMesh(bodyGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), crowdPts.length);
    const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshBasicMaterial({ color: 0xdca982 }), crowdPts.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    crowdPts.forEach((cp, idx) => {
      const seatOffset = cp.seated ? -0.22 : 0;
      dummy.position.set(cp.x, cp.y + 0.59 * cp.sc + seatOffset, cp.z);
      dummy.scale.set(cp.sc, cp.seated ? cp.sc * 0.85 : cp.sc, cp.sc);
      dummy.updateMatrix();
      bodies.setMatrixAt(idx, dummy.matrix);
      col.setHex(crowdPalette[cp.colIdx]);
      bodies.setColorAt(idx, col);

      dummy.position.set(cp.x, cp.y + (cp.seated ? 1.06 : 1.35) * cp.sc, cp.z);
      dummy.scale.setScalar(cp.sc);
      dummy.updateMatrix();
      heads.setMatrixAt(idx, dummy.matrix);
    });
    bodies.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    group.add(bodies, heads);
  }

  if (bagPts.length > 0) {
    const bGeo = new THREE.BoxGeometry(0.26, 0.34, 0.14);
    const bags = new THREE.InstancedMesh(bGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), bagPts.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    bagPts.forEach((bp, idx) => {
      dummy.position.set(bp.x, bp.y, bp.z);
      dummy.updateMatrix();
      bags.setMatrixAt(idx, dummy.matrix);
      col.setHex(clothPalette[bp.colIdx]);
      bags.setColorAt(idx, col);
    });
    bags.instanceMatrix.needsUpdate = true;
    if (bags.instanceColor) bags.instanceColor.needsUpdate = true;
    group.add(bags);
  }

  // 4. Live animated walking shoppers strolling across ALL 5 floors (3 draw calls total!)
  const walkAgents: MallWalkAgent[] = [];
  for (let f = 0; f < 5; f++) {
    const fy = floors[f];
    const perFloor = f === 0 ? 14 : 8;
    for (let i = 0; i < perFloor; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const laneX = f === 0 ? side * (22 + (i % 4) * 2.2) : side * (24 + (i % 3) * 2.6);
      walkAgents.push({
        x: laneX,
        z: -36 + ((i * 19 + f * 13) % 72),
        y: fy,
        dir: i % 2 === 0 ? 1 : -1,
        minZ: -40,
        maxZ: 40,
        speed: 1.65 + ((i * 7) % 10) * 0.12,
        phase: (i * 1.3 + f * 0.9) % (Math.PI * 2),
        scale: 0.9 + ((i * 5) % 8) * 0.025,
      });
    }
  }
  const wBodyGeo = new THREE.CylinderGeometry(0.22, 0.25, 1.18, 6);
  const wHeadGeo = new THREE.SphereGeometry(0.17, 6, 5);
  const wBagGeo = new THREE.BoxGeometry(0.28, 0.34, 0.14);
  const walkBodies = new THREE.InstancedMesh(wBodyGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), walkAgents.length);
  const walkHeads = new THREE.InstancedMesh(wHeadGeo, new THREE.MeshBasicMaterial({ color: 0xe0ae86 }), walkAgents.length);
  const walkBags = new THREE.InstancedMesh(wBagGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), walkAgents.length);
  const wDummy = new THREE.Object3D();
  const wCol = new THREE.Color();
  walkAgents.forEach((a, idx) => {
    wCol.setHex(crowdPalette[idx % crowdPalette.length]);
    walkBodies.setColorAt(idx, wCol);
    wCol.setHex(clothPalette[(idx + 2) % clothPalette.length]);
    walkBags.setColorAt(idx, wCol);
    wDummy.position.set(a.x, a.y + 0.59 * a.scale, a.z);
    wDummy.scale.setScalar(a.scale);
    wDummy.updateMatrix();
    walkBodies.setMatrixAt(idx, wDummy.matrix);
    wDummy.position.set(a.x, a.y + 1.35 * a.scale, a.z);
    wDummy.updateMatrix();
    walkHeads.setMatrixAt(idx, wDummy.matrix);
    wDummy.position.set(a.x + 0.32, a.y + 0.44 * a.scale, a.z);
    wDummy.scale.setScalar(1);
    wDummy.updateMatrix();
    walkBags.setMatrixAt(idx, wDummy.matrix);
  });
  walkBodies.instanceMatrix.needsUpdate = true;
  if (walkBodies.instanceColor) walkBodies.instanceColor.needsUpdate = true;
  walkHeads.instanceMatrix.needsUpdate = true;
  walkBags.instanceMatrix.needsUpdate = true;
  if (walkBags.instanceColor) walkBags.instanceColor.needsUpdate = true;
  walkBodies.frustumCulled = false;
  walkHeads.frustumCulled = false;
  walkBags.frustumCulled = false;
  group.add(walkBodies, walkHeads, walkBags);

  // Glowing EXIT door arch at south end (Ground Floor)
  const exitArch = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 4.6, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7 }),
  );
  exitArch.position.set(0, 2.3, halfD - 1.1);
  group.add(exitArch);

  // Inside Pavilion KL Mall: add direct blue Lift door down to Underground Parking B1!
  let linkDoor: InteriorRoomRig['linkDoor'] = undefined;
  if (id === 'pavilion') {
    const pLift = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 4.2, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x38bdf8, emissiveIntensity: 0.75 }),
    );
    pLift.position.set(-halfW + 1.1, 2.1, halfD - 6);
    pLift.rotation.y = Math.PI / 2;
    group.add(pLift);
    const pLiftSign = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.1, 0.28),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('LIFT · PARKING B1', '#0c4a6e', '#e0f2fe'),
        emissive: 0x38bdf8,
        emissiveIntensity: 0.55,
      }),
    );
    pLiftSign.position.set(-halfW + 1.25, 4.8, halfD - 6);
    pLiftSign.rotation.y = Math.PI / 2;
    group.add(pLiftSign);
    linkDoor = {
      x: centerX - halfW + 3.5,
      z: centerZ + halfD - 6,
      targetId: 'pavilion_parking',
      label: 'go down to Underground Parking (B1)',
    };
  }

  group.visible = false;
  return {
    group,
    light: interiorLight,
    floorY,
    centerX,
    centerZ,
    halfW,
    halfD,
    spawnX: centerX,
    spawnZ: centerZ + halfD - 8,
    exitX: centerX,
    exitZ: centerZ + halfD - 3,
    pickupPos: { x: centerX, z: centerZ + 4 },
    linkDoor,
    isMultiFloor: true,
    floors,
    voidHalfW,
    voidHalfD,
    escalators,
    landingDecks,
    stores,
    escalatorSteps,
    walkCrowds: {
      bodies: walkBodies,
      heads: walkHeads,
      bags: walkBags,
      agents: walkAgents,
    },
    lionDancers,
    animatedProps,
    shopGems: mallShopGems,
  };
}

function storeDepthXOrDefault(halfW: number, frontX: number): number {
  return Math.max(2, halfW - frontX - 0.8);
}

/** Rapid KL LRT / MRT articulated 4-car electric train matching official line colors */
export function buildTransitTrain(
  lineHex: number,
  label: string,
  emissiveMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const train = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f6f8,
    metalness: 0.25,
    roughness: 0.22,
    clearcoat: 0.9,
  });
  const liveryMat = new THREE.MeshStandardMaterial({
    color: lineHex,
    roughness: 0.32,
    metalness: 0.18,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.4,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x102030,
    emissive: 0xfff0c8,
    emissiveIntensity: 0.72,
    roughness: 0.12,
  });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff7d6 });
  emissiveMaterials.push(winMat);

  const carLen = 7.4;
  const gap = 0.45;
  const offsets = [-1.5, -0.5, 0.5, 1.5];
  offsets.forEach((o, idx) => {
    const cz = o * (carLen + gap);
    const car = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.85, carLen), bodyMat);
    car.position.set(0, 1.75, cz);
    car.castShadow = true;
    train.add(car);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.81, 0.62, carLen + 0.02), liveryMat);
    stripe.position.set(0, 0.98, cz);
    train.add(stripe);

    const upperStripe = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, carLen + 0.02), liveryMat);
    upperStripe.position.set(0, 2.9, cz);
    train.add(upperStripe);

    const win = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.95, carLen - 0.8), winMat);
    win.position.set(0, 2.1, cz);
    train.add(win);

    // Packed passenger silhouettes visible inside glowing train windows!
    const crowdStrip = new THREE.Mesh(
      new THREE.BoxGeometry(2.86, 0.56, carLen - 1.3),
      new THREE.MeshBasicMaterial({ color: 0x1e293b }),
    );
    crowdStrip.position.set(0, 1.92, cz);
    train.add(crowdStrip);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, carLen - 0.6), roofMat);
    roof.position.set(0, 3.28, cz);
    train.add(roof);

    // Front & rear driver cab destination LEDs & headlights
    if (idx === 0 || idx === offsets.length - 1) {
      const side = idx === 0 ? -1 : 1;
      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 0.2), winMat);
      frontGlass.position.set(0, 2.15, cz + side * (carLen * 0.5 + 0.05));
      train.add(frontGlass);

      const ledSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.42, 0.14),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(label, '#0b0e14', '#fde047') }),
      );
      ledSign.position.set(0, 2.9, cz + side * (carLen * 0.5 + 0.1));
      if (side === -1) ledSign.rotation.y = Math.PI;
      train.add(ledSign);

      [-0.75, 0.75].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.14), headMat);
        hl.position.set(hx, 0.9, cz + side * (carLen * 0.5 + 0.08));
        train.add(hl);
      });
    }
  });

  return train;
}

/** Single articulated Monorail KL car with hollow real 3D interior, panoramic windows, seats & driver cab */
export function buildMonorailCar(
  lineHex: number,
  label: string,
  role: 'head' | 'mid' | 'tail',
  emissiveMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const carGroup = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f6f8,
    metalness: 0.25,
    roughness: 0.24,
    clearcoat: 0.85,
  });
  const liveryMat = new THREE.MeshStandardMaterial({
    color: lineHex,
    roughness: 0.32,
    metalness: 0.18,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.4,
  });
  const interiorWallMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.62,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x2a313c,
    roughness: 0.72,
    metalness: 0.18,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c0f,
    roughness: 0.68,
    metalness: 0.08,
  });
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0xdbe3ea,
    metalness: 0.88,
    roughness: 0.2,
  });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfff3cf,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  // Optical transparent tinted glass so Interior & Driver Cab cameras see straight out over KL!
  const winMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.15,
    roughness: 0.06,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff7d6 });
  emissiveMaterials.push(ledStripMat);

  const carLen = 7.4;
  const hw = 1.38;
  const hl = carLen * 0.5;

  // Bogie skirt straddling the elevated monorail beam cleanly
  const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.72, carLen - 0.6), roofMat);
  bogie.position.set(0, 0.12, 0);
  carGroup.add(bogie);

  // Solid interior cabin floor deck (y = 0.72)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.28, carLen), floorMat);
  floor.position.set(0, 0.58, 0);
  carGroup.add(floor);

  // Lower side body panels below panoramic window sill (hollow above y = 1.48!)
  [-1, 1].forEach((sx) => {
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, carLen), bodyMat);
    lowerWall.position.set(sx * (hw - 0.05), 1.12, 0);
    lowerWall.castShadow = true;
    carGroup.add(lowerWall);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, carLen + 0.02), liveryMat);
    stripe.position.set(sx * (hw - 0.03), 0.96, 0);
    carGroup.add(stripe);

    // Upper cantrail fascia above windows
    const upperWall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.42, carLen), bodyMat);
    upperWall.position.set(sx * (hw - 0.05), 2.86, 0);
    carGroup.add(upperWall);

    const upperStripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, carLen + 0.02), liveryMat);
    upperStripe.position.set(sx * (hw - 0.03), 2.94, 0);
    carGroup.add(upperStripe);

    // Panoramic clear glass window band
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(carLen - 0.36, 1.16), winMat);
    sideGlass.rotation.y = sx === 1 ? Math.PI / 2 : -Math.PI / 2;
    sideGlass.position.set(sx * (hw - 0.03), 2.08, 0);
    sideGlass.renderOrder = 2;
    carGroup.add(sideGlass);

    // Slim window mullions (structural pillars framing each wide window bay)
    [-hl + 0.12, -1.65, 0, 1.65, hl - 0.12].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.24, 0.16), interiorWallMat);
      pillar.position.set(sx * (hw - 0.06), 2.08, pz);
      carGroup.add(pillar);
    });

    // Side commuter bench seats lining left/right walls (leaves center aisle completely open!)
    const benchBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, carLen - 1.5), seatMat);
    benchBase.position.set(sx * (hw - 0.34), 0.89, 0);
    carGroup.add(benchBase);
    const benchBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, carLen - 1.5), seatMat);
    benchBack.position.set(sx * (hw - 0.17), 1.24, 0);
    carGroup.add(benchBack);

    // Overhead stainless grab rail running down the cabin
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, carLen - 1.1, 8), poleMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx * 0.44, 2.52, 0);
    carGroup.add(rail);
  });

  // Vertical grab stanchions near doors (kept clear of center camera sightline!)
  [-1.95, 1.95].forEach((pz) => {
    [-0.58, 0.58].forEach((px) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.06, 8), poleMat);
      pole.position.set(px, 1.75, pz);
      carGroup.add(pole);
    });
  });

  // Ceiling slab + glowing warm LED light strips
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.14, carLen), interiorWallMat);
  ceiling.position.set(0, 3.06, 0);
  carGroup.add(ceiling);

  [-0.52, 0.52].forEach((lx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, carLen - 0.8), ledStripMat);
    strip.position.set(lx, 2.97, 0);
    carGroup.add(strip);
  });

  // Exterior roof HVAC unit
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.28, carLen - 0.6), roofMat);
  roof.position.set(0, 3.27, 0);
  carGroup.add(roof);

  // Subtle seated commuters on side benches (leaving center aisle open for interior view)
  const shirtCols = [0x1d4ed8, 0xb91c1c, 0x0f766e, 0xd97706, 0x475569];
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd6a682, roughness: 0.72 });
  [
    [-0.96, -1.8],
    [0.96, -0.7],
    [-0.96, 1.1],
    [0.96, 1.65],
  ].forEach(([px, pz], idx) => {
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.48, 0.34),
      new THREE.MeshStandardMaterial({ color: shirtCols[idx % shirtCols.length], roughness: 0.8 }),
    );
    torso.position.set(px, 1.28, pz);
    carGroup.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), skinMat);
    head.position.set(px, 1.66, pz);
    carGroup.add(head);
  });

  // Inter-car accordion gangway connector frame at inner end
  const innerSide = role === 'head' ? -1 : 1;
  if (role !== 'mid') {
    const innerTop = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.42, 0.16), interiorWallMat);
    innerTop.position.set(0, 2.86, innerSide * (hl - 0.08));
    carGroup.add(innerTop);
    [-0.95, 0.95].forEach((sx) => {
      const innerSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.28, 0.16), interiorWallMat);
      innerSideWall.position.set(sx, 1.84, innerSide * (hl - 0.08));
      carGroup.add(innerSideWall);
    });
  }

  // Front & rear nose bulkhead with wide panoramic windshield + glowing destination sign!
  if (role === 'head' || role === 'tail') {
    const side = role === 'head' ? 1 : -1;
    // Lower dashboard nose below windshield
    const noseLow = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.86, 0.24), bodyMat);
    noseLow.position.set(0, 1.14, side * (hl + 0.02));
    carGroup.add(noseLow);

    const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.42, 0.26), liveryMat);
    noseStripe.position.set(0, 0.92, side * (hl + 0.03));
    carGroup.add(noseStripe);

    // Driver cab console deck inside front windshield
    const cabDash = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.56), roofMat);
    cabDash.position.set(0, 1.38, side * (hl - 0.34));
    carGroup.add(cabDash);

    // Upper header above windshield
    const noseTop = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.42, 0.24), bodyMat);
    noseTop.position.set(0, 2.86, side * (hl + 0.02));
    carGroup.add(noseTop);

    // Wide crystal-clear panoramic front windshield!
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.24), winMat);
    frontGlass.position.set(0, 2.12, side * (hl + 0.08));
    if (side === -1) frontGlass.rotation.y = Math.PI;
    frontGlass.renderOrder = 2;
    carGroup.add(frontGlass);

    // A-pillar frames
    [-1.24, 1.24].forEach((px) => {
      const aP = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.36, 0.22), roofMat);
      aP.position.set(px, 2.12, side * (hl + 0.02));
      carGroup.add(aP);
    });

    const ledSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.36, 0.12),
      new THREE.MeshBasicMaterial({ map: makeSignTexture(label, '#0b0e14', '#bef264') }),
    );
    ledSign.position.set(0, 2.86, side * (hl + 0.12));
    if (side === -1) ledSign.rotation.y = Math.PI;
    carGroup.add(ledSign);

    [-0.78, 0.78].forEach((hx) => {
      const hlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.12), headMat);
      hlMesh.position.set(hx, 0.88, side * (hl + 0.12));
      carGroup.add(hlMesh);
    });
  }

  return carGroup;
}

/** Elevated LRT / MRT Station Canopy & Platform Deck */
export function buildElevatedStation(
  stationName: string,
  colorHex: string,
  lineHex: number,
  textures: ProceduralTexturePack,
  platformLength = 30,
): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0xc2c8cf, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.28 });
  const accentMat = new THREE.MeshStandardMaterial({ color: lineHex, roughness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbde0fe,
    transparent: true,
    opacity: 0.36,
    roughness: 0.12,
  });

  // Side passenger platform sized to fit full train length (30m Monorail / 54m 6-car LRT)
  const plat = new THREE.Mesh(new THREE.BoxGeometry(platformLength, 0.75, 5.0), concreteMat);
  plat.position.set(0, 0.15, 4.4);
  plat.castShadow = true;
  plat.receiveShadow = true;
  g.add(plat);

  // Yellow safety line
  const safety = new THREE.Mesh(new THREE.BoxGeometry(platformLength, 0.08, 0.35), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  safety.position.set(0, 0.56, 2.25);
  g.add(safety);

  // Glass canopy windscreen & curved steel roof
  const wall = new THREE.Mesh(new THREE.BoxGeometry(platformLength - 0.4, 3.2, 0.25), glassMat);
  wall.position.set(0, 2.1, 6.7);
  g.add(wall);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(platformLength + 1.0, 0.45, 7.6), roofMat);
  canopy.position.set(0, 4.4, 4.4);
  canopy.castShadow = true;
  g.add(canopy);

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(platformLength + 1.2, 0.65, 0.28), accentMat);
  fascia.position.set(0, 4.25, 8.2);
  g.add(fascia);

  // Illuminated Station Name Board
  const signTex = makeSignTexture(stationName.toUpperCase(), colorHex, '#ffffff');
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.35 });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(platformLength > 40 ? 18 : 14, 1.85, 0.32), signMat);
  sign.position.set(0, 5.4, 8.1);
  g.add(sign);

  // Steel support columns evenly spaced along platform edge
  const halfSpan = platformLength * 0.5 - 3;
  const colCount = Math.max(4, Math.round(platformLength / 8));
  for (let i = 0; i < colCount; i++) {
    const cx = -halfSpan + (i / (colCount - 1)) * halfSpan * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.1, 8), roofMat);
    col.position.set(cx, 2.35, 6.4);
    g.add(col);
  }

  // Crowded CNY 2027 commuters waiting along the elevated platform!
  const crowdSpan = platformLength * 0.5 - 1.8;
  g.add(buildCrowdCommuters(platformLength > 40 ? 28 : 20, -crowdSpan, crowdSpan, 2.75, 5.8, 0.52));

  return g;
}

/** Street-level MRT Glass Escalator Entrance Pavilion for Underground Stations */
export function buildUndergroundEntrance(
  stationName: string,
  colorHex: string,
  lineHex: number,
): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.26 });
  const accentMat = new THREE.MeshStandardMaterial({ color: lineHex, roughness: 0.32, emissive: lineHex, emissiveIntensity: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42, roughness: 0.1 });

  // Sidewalk curb plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.28, 4.4), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
  base.position.y = 0.14;
  g.add(base);

  // Dark escalator stairway descent opening
  const hole = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.32, 3.2), new THREE.MeshBasicMaterial({ color: 0x05080f }));
  hole.position.y = 0.18;
  g.add(hole);

  // Iconic KL MRT sleek sloped glass canopy roof
  const glass = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.4, 4.2), glassMat);
  glass.position.y = 1.9;
  g.add(glass);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.38, 4.8), steelMat);
  roof.position.y = 3.65;
  roof.rotation.x = -0.06;
  g.add(roof);

  const band = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.48, 0.32), accentMat);
  band.position.set(0, 3.35, 2.38);
  g.add(band);

  // Overhead MRT Station sign
  const sTex = makeSignTexture(`MRT · ${stationName.replace(' (UG)', '')}`, colorHex, '#ffffff');
  const sMat = new THREE.MeshStandardMaterial({ map: sTex, emissive: 0xffffff, emissiveMap: sTex, emissiveIntensity: 0.48 });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.35, 0.3), sMat);
  sign.position.set(0, 4.55, 2.25);
  g.add(sign);

  // Vertical glowing entrance beacon ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.14, 8, 20),
    new THREE.MeshBasicMaterial({ color: lineHex, transparent: true, opacity: 0.8 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.25, 3.2);
  g.add(ring);

  return g;
}

/** Realistic Underground MRT Platform Concourse & Tiled Tunnel Box */
export function buildUndergroundStationHall(
  stationName: string,
  colorHex: string,
  lineHex: number,
  axis: 'x' | 'z',
  textures: ProceduralTexturePack,
): THREE.Group {
  const g = new THREE.Group();
  const tileWall = new THREE.MeshStandardMaterial({ color: 0xe6ecf0, roughness: 0.42, metalness: 0.1 });
  const floorMat = new THREE.MeshStandardMaterial({ map: textures.sidewalk, color: 0xcbd5e1, roughness: 0.32, metalness: 0.1 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: lineHex, emissive: lineHex, emissiveIntensity: 0.28 });

  const hallLen = 38;
  const hallWid = 16;
  const hallH = 6.2;

  // Platform deck
  const plat = new THREE.Mesh(new THREE.BoxGeometry(hallLen, 0.9, 6.2), floorMat);
  plat.position.set(0, -0.45, 4.2);
  g.add(plat);

  // Recessed track bed
  const bed = new THREE.Mesh(new THREE.BoxGeometry(hallLen + 14, 0.6, 5.2), darkMat);
  bed.position.set(0, -1.0, -1.0);
  g.add(bed);

  // Back tiled wall & ceiling
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(hallLen, hallH, 0.6), tileWall);
  wallBack.position.set(0, hallH * 0.5 - 0.5, 7.2);
  g.add(wallBack);

  const wallOpp = new THREE.Mesh(new THREE.BoxGeometry(hallLen, hallH, 0.6), darkMat);
  wallOpp.position.set(0, hallH * 0.5 - 0.5, -3.6);
  g.add(wallOpp);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(hallLen, 0.5, hallWid), new THREE.MeshStandardMaterial({ color: 0x262e3d, roughness: 0.65 }));
  ceiling.position.set(0, hallH - 0.3, 1.8);
  g.add(ceiling);

  // Line-color stripe along platform wall & fluorescent ceiling lights
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(hallLen - 0.4, 0.55, 0.18), accentMat);
  stripe.position.set(0, 3.2, 6.8);
  g.add(stripe);

  const lightStripMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  [-12, 0, 12].forEach((lx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 0.55), lightStripMat);
    strip.position.set(lx, hallH - 0.65, 4.0);
    g.add(strip);
  });

  // Warm interior point light inside underground concourse (hidden when above ground for FPS!)
  const pl = new THREE.PointLight(0xeef6ff, 2.8, 38, 1.0);
  pl.position.set(0, 4.2, 3.2);
  pl.visible = false;
  pl.userData.isStationLight = true;
  g.add(pl);

  // Station name illuminated wall sign
  const sTex = makeSignTexture(stationName.toUpperCase(), colorHex, '#ffffff');
  const sMat = new THREE.MeshStandardMaterial({ map: sTex, emissive: 0xffffff, emissiveMap: sTex, emissiveIntensity: 0.42 });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(14, 1.6, 0.25), sMat);
  sign.position.set(0, 4.3, 6.75);
  g.add(sign);

  // Glass platform screen doors + benches
  const psdMat = new THREE.MeshPhysicalMaterial({ color: 0xa5d8ff, transparent: true, opacity: 0.32, roughness: 0.08 });
  const psd = new THREE.Mesh(new THREE.BoxGeometry(hallLen - 2, 2.35, 0.18), psdMat);
  psd.position.set(0, 1.2, 1.3);
  g.add(psd);

  // Glowing exit sign back to street
  const exitBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.1, 0.25),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('EXIT TO STREET [F]', '#065f46', '#fef08a') }),
  );
  exitBoard.position.set(12, 2.9, 6.7);
  g.add(exitBoard);

  // Crowded underground MRT platform commuters queuing at screen doors!
  g.add(buildCrowdCommuters(28, -16.2, 15.0, 2.0, 5.6, 0.0));

  if (axis === 'z') {
    g.rotation.y = Math.PI / 2;
  }
  return g;
}

/** Authentic Malaysian Jalan Alor / Mamak Roadside Food Stall (gerai) */
export function buildStreetStall(colorHex = 0xb91c1c): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
  const tentMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78 });
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xd4c8b4, roughness: 0.7 });

  // 4 thin canopy poles
  [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), poleMat);
    p.position.set(px, 1.3, pz);
    g.add(p);
  });

  // Pitched canvas tent roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 0.95, 4), tentMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.1, 1, 0.92);
  roof.position.y = 2.95;
  g.add(roof);

  // Food counter + warm bare bulb glow
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 1.0), tableMat);
  counter.position.set(0, 0.48, -0.3);
  g.add(counter);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe49e }));
  bulb.position.set(0, 2.45, 0);
  g.add(bulb);

  return g;
}

/** Realistic Malaysian Mall Underground Car Parking B1 ramp with overhead gantry & descent tunnel */
export function buildUndergroundParkingRamp(
  label: string,
  width = 6.2,
  length = 9.0,
): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 });
  const rampMat = new THREE.MeshStandardMaterial({ color: 0x262f3d, roughness: 0.85 });

  // Asphalt descent ramp sloping from z = 0 (y = 0) down to z = -length (y = -3.4)
  const slopeAngle = Math.atan2(3.4, length);
  const rampLen = Math.hypot(length, 3.4);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(width, 0.25, rampLen), rampMat);
  ramp.position.set(0, -1.7, -length * 0.5);
  ramp.rotation.x = -slopeAngle;
  g.add(ramp);

  // Subtle dark basement tunnel box covering the deep bottom end
  const tunnel = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.6, 3.8, 3.4),
    new THREE.MeshBasicMaterial({ color: 0x05080d }),
  );
  tunnel.position.set(0, 0.1, -length + 0.8);
  g.add(tunnel);

  // Concrete side parapet walls + black/yellow curb stripes
  [-width * 0.5 - 0.28, width * 0.5 + 0.28].forEach((px) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.25, length + 0.6), concreteMat);
    wall.position.set(px, 0.58, -length * 0.5);
    g.add(wall);
  });

  // Painted center yellow lane divider (IN / OUT)
  const divider = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.08, rampLen - 0.8),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
  );
  divider.position.set(0, -1.55, -length * 0.5);
  divider.rotation.x = -slopeAngle;
  g.add(divider);

  // Overhead blue "P · PARKING B1" gantry sign + yellow clearance bar
  const sTex = makeSignTexture(label, '#0369a1', '#e0f2fe');
  const sMat = new THREE.MeshStandardMaterial({
    map: sTex,
    emissive: 0x38bdf8,
    emissiveMap: sTex,
    emissiveIntensity: 0.7,
  });
  const gantry = new THREE.Mesh(new THREE.BoxGeometry(width + 1.0, 1.35, 0.45), sMat);
  gantry.position.set(0, 3.85, -1.2);
  g.add(gantry);

  const clearance = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.22, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35 }),
  );
  clearance.position.set(0, 2.6, -0.3);
  g.add(clearance);

  [-width * 0.5 - 0.22, width * 0.5 + 0.22].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.85, 0.28), darkTrimMat);
    post.position.set(px, 1.92, -1.2);
    g.add(post);
  });

  return g;
}

/** Open-air Malaysian Public Car Park (yellow bays, kiosk, boom barrier, floodlights, 24H signboard) */
export function buildOpenParkingLot(textures: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const lotW = 40;
  const lotD = 36;

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    color: 0x3b424c,
    roughness: 0.9,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
  const yellowPaint = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const whitePaint = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.65 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.45, metalness: 0.25 });

  // Asphalt slab raised slightly above world ground to prevent z-fighting
  const slab = new THREE.Mesh(new THREE.BoxGeometry(lotW, 0.14, lotD), asphaltMat);
  slab.position.y = 0.07;
  slab.receiveShadow = true;
  g.add(slab);

  // Perimeter low curbs with wide entry/exit openings on west (-X) and east (+X)
  [-lotD * 0.5, lotD * 0.5].forEach((cz) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(lotW + 0.6, 0.34, 0.6), concreteMat);
    curb.position.set(0, 0.17, cz);
    g.add(curb);
    const fence = new THREE.Mesh(new THREE.BoxGeometry(lotW, 1.1, 0.18), darkMetal);
    fence.position.set(0, 0.82, cz);
    g.add(fence);
  });
  [-lotW * 0.5, lotW * 0.5].forEach((cx) => {
    [-1, 1].forEach((side) => {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.34, 11), concreteMat);
      seg.position.set(cx, 0.17, side * 12.5);
      g.add(seg);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 11), darkMetal);
      rail.position.set(cx, 0.82, side * 12.5);
      g.add(rail);
    });
  });

  // Painted yellow parking bay lines (two rows: north z=-10.5 and south z=+10.5)
  [-10.5, 10.5].forEach((rowZ) => {
    // Horizontal back line
    const back = new THREE.Mesh(new THREE.BoxGeometry(28, 0.04, 0.2), yellowPaint);
    back.position.set(0, 0.16, rowZ + (rowZ < 0 ? -3.4 : 3.4));
    g.add(back);
    // Vertical dividers (5 bays per row)
    for (let i = 0; i <= 5; i++) {
      const bx = -14 + i * 5.6;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 6.8), yellowPaint);
      line.position.set(bx, 0.16, rowZ);
      g.add(line);
    }
    // Concrete wheel stops inside each bay
    for (let i = 0; i < 5; i++) {
      const stop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.28), concreteMat);
      stop.position.set(-11.2 + i * 5.6, 0.19, rowZ + (rowZ < 0 ? -2.7 : 2.7));
      g.add(stop);
    }
  });

  // Center aisle dashed white lane lines
  for (let x = -16; x <= 16; x += 6) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.18), whitePaint);
    dash.position.set(x, 0.16, 0);
    g.add(dash);
  }

  // Ticket kiosk & raised boom gate at west entrance (-X)
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.7, 2.1), blueMat);
  kiosk.position.set(-17.8, 1.42, 6.8);
  kiosk.castShadow = true;
  g.add(kiosk);
  const kGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 1.0, 1.6),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.35, roughness: 0.15 }),
  );
  kGlass.position.set(-17.8, 1.9, 6.8);
  g.add(kGlass);
  const kRoof = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.28, 2.9), whitePaint);
  kRoof.position.set(-17.8, 2.88, 6.8);
  g.add(kRoof);

  // Boom barrier post + raised yellow/red arm
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.42), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
  post.position.set(-18.6, 0.65, 4.9);
  g.add(post);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 5.2), new THREE.MeshStandardMaterial({ color: 0xfef08a }));
  arm.position.set(-18.6, 2.35, 2.9);
  arm.rotation.x = 0.72;
  g.add(arm);

  // Tall glowing "P · PARKING 24H" gantry signboard facing west road
  const signTex = makeSignTexture('P · OPEN CAR PARK 24H', '#0369a1', '#f0f9ff');
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0x38bdf8,
    emissiveMap: signTex,
    emissiveIntensity: 0.75,
  });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.0, 13.0), signMat);
  signBoard.position.set(-19.5, 4.9, 0);
  g.add(signBoard);
  [-6.2, 6.2].forEach((pz) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.8, 8), darkMetal);
    leg.position.set(-19.5, 2.4, pz);
    g.add(leg);
  });

  // 4 Floodlight poles around lot corners
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  [
    [-16, -15],
    [16, -15],
    [-16, 15],
    [16, 15],
  ].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 7.2, 8), darkMetal);
    pole.position.set(lx, 3.6, lz);
    g.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.55), darkMetal);
    head.position.set(lx, 7.2, lz);
    g.add(head);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.42), lampBulbMat);
    bulb.position.set(lx, 7.05, lz);
    g.add(bulb);
  });

  // Small concrete apron driveways leading onto x=0 and x=60 roads
  [-23.5, 23.5].forEach((ax) => {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 12.2), asphaltMat);
    apron.position.set(ax, 0.06, 0);
    g.add(apron);
  });

  return g;
}

/** Authentic Malaysian Balai Polis (PDRM) Headquarters — local front faces +Z (south) */
export function buildPoliceStation(textures: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xdce7f5, roughness: 0.72 });
  const pdrmBlue = new THREE.MeshStandardMaterial({ color: 0x0b3a82, roughness: 0.48, metalness: 0.2 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
  const darkRoof = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.55, metalness: 0.22 });
  const apronMat = new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0x9ca3af, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.28,
    roughness: 0.16,
    metalness: 0.55,
  });

  // Compound concrete plaza & perimeter low blue/white wall
  const ground = new THREE.Mesh(new THREE.BoxGeometry(34, 0.14, 30), apronMat);
  ground.position.y = 0.07;
  ground.receiveShadow = true;
  g.add(ground);

  [-16.7, 16.7].forEach((wx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 30), whiteMat);
    sideWall.position.set(wx, 0.75, 0);
    g.add(sideWall);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 30), pdrmBlue);
    cap.position.set(wx, 1.56, 0);
    g.add(cap);
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(34, 1.5, 0.55), whiteMat);
  backWall.position.set(0, 0.75, -14.7);
  g.add(backWall);

  // Main 2-storey Balai Polis building
  const body = new THREE.Mesh(new THREE.BoxGeometry(24, 9.6, 13.5), whiteMat);
  body.position.set(0, 4.9, -4.5);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Iconic PDRM royal blue horizontal band & cornice
  const band = new THREE.Mesh(new THREE.BoxGeometry(24.4, 1.9, 13.9), pdrmBlue);
  band.position.set(0, 5.1, -4.5);
  g.add(band);
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(24.8, 1.1, 14.3), darkRoof);
  parapet.position.set(0, 10.1, -4.5);
  g.add(parapet);

  // Front glass windows (2 floors)
  [2.5, 7.6].forEach((wy) => {
    [-8.2, -4.2, 4.2, 8.2].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.0, 0.22), glassMat);
      win.position.set(wx, wy, 2.32);
      g.add(win);
    });
  });

  // Grand entrance porch & steps
  const porch = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.7, 5.2), pdrmBlue);
  porch.position.set(0, 4.3, 4.5);
  g.add(porch);
  [-4.2, 4.2].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.65), baseMat);
    col.position.set(px, 2.15, 6.7);
    g.add(col);
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 0.24), glassMat);
  door.position.set(0, 1.75, 2.32);
  g.add(door);

  // Glowing BALAI POLIS · PDRM roof sign
  const signTex = makeSignTexture('BALAI POLIS · PDRM', '#0b3a82', '#fde047');
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0x3b82f6,
    emissiveMap: signTex,
    emissiveIntensity: 0.75,
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.1, 0.55), signMat);
  sign.position.set(0, 11.75, 2.1);
  g.add(sign);

  // Blue & Red emergency beacons mounted on front roof canopy
  const redBeacon = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.48, 0.65),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  );
  redBeacon.position.set(-2.4, 10.95, 2.3);
  g.add(redBeacon);
  const blueBeacon = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.48, 0.65),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  blueBeacon.position.set(2.4, 10.95, 2.3);
  g.add(blueBeacon);

  // Blue painted patrol parking bays on forecourt
  [-7.5, 7.5].forEach((bx) => {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, 6.2), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }));
    bay.position.set(bx, 0.16, 10.2);
    g.add(bay);
  });

  // Flagpole with red/white striped Jalur Gemilang banner
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 10.5, 8), whiteMat);
  pole.position.set(-12.8, 5.3, 9.8);
  g.add(pole);
  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.35, 0.08),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('PDRM', '#0b3a82', '#fde047'), side: THREE.DoubleSide }),
  );
  flag.position.set(-11.4, 9.6, 9.8);
  g.add(flag);

  return g;
}

/** Authentic Malaysian Balai Bomba & Penyelamat (Fire Station) — local front faces +Z (south) */
export function buildFireStation(textures: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const bombaRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.18 });
  const brightRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.2 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5, metalness: 0.42 });
  const apronMat = new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0x94a3b8, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });

  // Wide concrete truck apron
  const apron = new THREE.Mesh(new THREE.BoxGeometry(34, 0.14, 30), apronMat);
  apron.position.y = 0.07;
  apron.receiveShadow = true;
  g.add(apron);

  // Main appliance bay hall
  const hall = new THREE.Mesh(new THREE.BoxGeometry(25, 8.8, 15.5), creamMat);
  hall.position.set(-1.2, 4.5, -4.5);
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  // Bold red upper fascia & roof overhang
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(25.8, 2.3, 16.4), bombaRed);
  fascia.position.set(-1.2, 8.6, -4.2);
  g.add(fascia);
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.65, 15.9), brightRed);
  redStripe.position.set(-1.2, 5.4, -4.5);
  g.add(redStripe);

  // 3 Tall Bomba Fire Truck Roll-Up Bay Doors
  [-8.2, -1.2, 5.8].forEach((dx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.1, 0.36), brightRed);
    frame.position.set(dx, 2.65, 3.3);
    g.add(frame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.5, 0.24), shutterMat);
    door.position.set(dx, 2.35, 3.42);
    g.add(door);
    // Horizontal slat lines
    for (let s = 1; s <= 4; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 0.28), new THREE.MeshBasicMaterial({ color: 0x450a0a }));
      slat.position.set(dx, s * 0.95, 3.44);
      g.add(slat);
    }
    // Red emergency bay warning box above each door
    const light = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.38, 0.35),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    light.position.set(dx, 5.65, 3.45);
    g.add(light);
  });

  // Tall Red Hose & Watch Tower on right side
  const tower = new THREE.Mesh(new THREE.BoxGeometry(5.4, 17.5, 5.4), bombaRed);
  tower.position.set(13.2, 8.8, -6.2);
  tower.castShadow = true;
  g.add(tower);
  const towerCap = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.0, 6.0), creamMat);
  towerCap.position.set(13.2, 17.7, -6.2);
  g.add(towerCap);
  const towerWin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 5.6), glassMat);
  towerWin.position.set(13.2, 15.2, -6.2);
  g.add(towerWin);

  // Glowing BALAI BOMBA & PENYELAMAT fascia sign
  const signTex = makeSignTexture('BALAI BOMBA & PENYELAMAT', '#991b1b', '#fef08a');
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xef4444,
    emissiveMap: signTex,
    emissiveIntensity: 0.72,
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(21.0, 2.0, 0.45), signMat);
  sign.position.set(-1.2, 8.8, 4.15);
  g.add(sign);

  // Red & yellow warning chevrons painted on apron
  for (let i = -2; i <= 2; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.04, 0.55),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0xdc2626 }),
    );
    stripe.position.set(i * 4.2, 0.16, 12.2);
    g.add(stripe);
  }

  return g;
}

/** Authentic Malaysian Secondary School (SMK Bukit Bintang) — local front faces +Z (south) */
export function buildMalaysianSchool(textures: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e1, roughness: 0.78 });
  const schoolBlue = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.58 });
  const roofTile = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72 });
  const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 });
  const courtMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 });
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.4 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    emissive: 0xfde68a,
    emissiveIntensity: 0.22,
    roughness: 0.3,
  });

  // Green school compound field
  const ground = new THREE.Mesh(new THREE.BoxGeometry(38, 0.14, 34), grassMat);
  ground.position.y = 0.07;
  ground.receiveShadow = true;
  g.add(ground);

  // Low perimeter wall + iron fencing leaving front entrance gate open
  [-18.8, 18.8].forEach((wx) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.8, 34), creamMat);
    f.position.set(wx, 0.9, 0);
    g.add(f);
  });
  const backF = new THREE.Mesh(new THREE.BoxGeometry(38, 1.8, 0.45), creamMat);
  backF.position.set(0, 0.9, -16.8);
  g.add(backF);
  [-1, 1].forEach((side) => {
    const frontSeg = new THREE.Mesh(new THREE.BoxGeometry(13, 1.6, 0.45), creamMat);
    frontSeg.position.set(side * 12.5, 0.8, 16.8);
    g.add(frontSeg);
  });

  // Main 3-storey Malaysian school classroom block (with red pitched roof & blue trim)
  const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(30, 10.2, 8.2), creamMat);
  mainBlock.position.set(0, 5.2, -10.4);
  mainBlock.castShadow = true;
  mainBlock.receiveShadow = true;
  g.add(mainBlock);

  // Blue floor corridor railings
  [3.1, 6.4, 9.7].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.95, 8.6), schoolBlue);
    rail.position.set(0, ry - 0.5, -10.4);
    g.add(rail);
  });

  // Classroom windows along 3 floors
  [2.2, 5.5, 8.8].forEach((wy) => {
    for (let wx = -12; wx <= 12; wx += 4) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 0.24), winMat);
      w.position.set(wx, wy, -6.22);
      g.add(w);
    }
  });

  // Iconic Malaysian pitched terracotta roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(22.5, 3.8, 4), roofTile);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.05, 1, 0.36);
  roof.position.set(0, 12.1, -10.4);
  g.add(roof);

  // Secondary side wing (Dewan / Canteen)
  const wing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.2, 13.5), creamMat);
  wing.position.set(13.2, 3.2, 1.2);
  wing.castShadow = true;
  g.add(wing);
  const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.7, 14.5), roofTile);
  wingRoof.position.set(13.2, 6.6, 1.2);
  g.add(wingRoof);

  // Green/teal Padang basketball / assembly court
  const court = new THREE.Mesh(new THREE.BoxGeometry(19, 0.08, 12.5), courtMat);
  court.position.set(-4.5, 0.16, 2.2);
  g.add(court);
  const courtLine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 12.3), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  courtLine.position.set(-4.5, 0.16, 2.2);
  g.add(courtLine);
  const centerCircle = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 1.9, 20),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide }),
  );
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(-4.5, 0.21, 2.2);
  g.add(centerCircle);

  // Covered pedestrian walkway from gate into courtyard
  const walkRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 9.0), schoolBlue);
  walkRoof.position.set(0, 3.0, 11.8);
  g.add(walkRoof);
  [-1.3, 1.3].forEach((px) => {
    [8.0, 15.2].forEach((pz) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.0, 8), fenceMat);
      p.position.set(px, 1.5, pz);
      g.add(p);
    });
  });

  // Entrance sign arch "SMK BUKIT BINTANG · ZON SEKOLAH"
  const sTex = makeSignTexture('SMK BUKIT BINTANG · ZON SEKOLAH', '#1e40af', '#fef08a');
  const signArch = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 1.85, 0.45),
    new THREE.MeshStandardMaterial({
      map: sTex,
      emissive: 0x3b82f6,
      emissiveMap: sTex,
      emissiveIntensity: 0.45,
    }),
  );
  signArch.position.set(0, 4.9, 16.8);
  g.add(signArch);
  [-6.1, 6.1].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.2, 0.85), creamMat);
    pillar.position.set(px, 2.6, 16.8);
    g.add(pillar);
  });

  // Yellow diamond "ZON SEKOLAH" roadside warning sign
  const warnPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), fenceMat);
  warnPost.position.set(-8.6, 1.6, 18.0);
  g.add(warnPost);
  const warnBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 1.3, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.25 }),
  );
  warnBoard.rotation.z = Math.PI / 4;
  warnBoard.position.set(-8.6, 3.4, 18.0);
  g.add(warnBoard);

  // School flagpole
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 9.2, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
  flagPole.position.set(-14.5, 4.6, 11.2);
  g.add(flagPole);

  return g;
}

/** Iconic Malaysian Yellow & Black Raised Speed Bump ("Bonggol") */
export function buildSpeedBump(width: number, axis: 'x' | 'z'): THREE.Group {
  const g = new THREE.Group();
  const stripes = Math.max(6, Math.round(width / 0.85));
  const segLen = width / stripes;
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.14,
    roughness: 0.72,
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.78,
  });

  // Rounded half-cylinder hump sliced into alternating yellow/black Malaysian chevron stripes
  for (let i = 0; i < stripes; i++) {
    const offset = -width * 0.5 + segLen * (i + 0.5);
    const mat = i % 2 === 0 ? yellowMat : blackMat;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, segLen, 10, 1, false, 0, Math.PI), mat);
    // Flatten height to an authentic 0.26m high raised Malaysian bonggol arching upward along +Y
    seg.scale.set(0.32, 1, 1);
    seg.rotation.z = Math.PI / 2;
    seg.position.set(offset, 0.03, 0);
    g.add(seg);
  }

  // White warning approach triangles on both edges
  const triMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  [-1, 1].forEach((side) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.04, 0.16), triMat);
    bar.position.set(0, 0.06, side * 1.45);
    g.add(bar);
  });

  // Default spans along X (for a road running along Z); rotate 90° for a road running along X
  if (axis === 'x') {
    g.rotation.y = Math.PI / 2;
  }
  return g;
}



