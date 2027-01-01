import * as THREE from 'three';
import { KL_FIELD_BOUNDS, KL_FOOTBALL_FIELD_POS } from './cityLayout';
import type { SoundEngine } from './audio';
import type { ActiveShopState, NyeEventHudState } from './types';
import { mergeStaticCitySubtree } from './cityOptimizer';

export interface NyeStallDef {
  id: string;
  name: string;
  category: 'food' | 'fashion';
  colorHex: number;
  awningHex: number;
  x: number;
  z: number;
  yaw: number; // direction stall front faces
  shop: ActiveShopState;
}

const CX = KL_FOOTBALL_FIELD_POS.x; // 330
const CZ = KL_FOOTBALL_FIELD_POS.z; // 30
const STAGE_X = CX;
const STAGE_Z = CZ + 16.5; // 46.5 (south end facing north toward crowd & player's house!)

export const NYE_STALLS: NyeStallDef[] = [
  // North roadside CNY Food & Feast row (facing z=0 road opposite player's property!)
  {
    id: 'cny_bakkwa',
    name: 'Bak Kwa & Jerky Grill',
    category: 'food',
    colorHex: 0x991b1b,
    awningHex: 0xdc2626,
    x: CX - 18.5,
    z: 8.6,
    yaw: Math.PI,
    shop: {
      name: 'Bak Kwa & Jerky Grill',
      floorLabel: 'North Lantern Row · Booth A1',
      category: 'food',
      mallName: 'KL Football Field CNY Bazaar',
      items: [
        { id: 'cny_bakkwa_box', name: 'Charcoal Glazed Bak Kwa (500g)', price: 48, colorHex: 0xdc2626, effect: 'heal', effectValue: 55, effectLabel: '+55 HP', description: 'Sweet caramelized charcoal-grilled New Year jerky.' },
        { id: 'cny_pineapple_tart', name: 'Golden Pineapple Tarts (Jar)', price: 28, colorHex: 0xf59e0b, effect: 'heal', effectValue: 40, effectLabel: '+40 HP', description: 'Buttery melt-in-your-mouth Ong Lai festive tarts.' },
        { id: 'cny_peanut_brittle', name: 'Honey Peanut Candy Pack', price: 14, colorHex: 0xd97706, effect: 'heal', effectValue: 25, effectLabel: '+25 HP', description: 'Crunchy traditional CNY tea-time snack.' },
      ],
    },
  },
  {
    id: 'cny_yeesang',
    name: 'Yee Sang & Reunion Bar',
    category: 'food',
    colorHex: 0xb91c1c,
    awningHex: 0xf59e0b,
    x: CX - 9.8,
    z: 8.6,
    yaw: Math.PI,
    shop: {
      name: 'Yee Sang & Reunion Bar',
      floorLabel: 'North Lantern Row · Booth A2',
      category: 'food',
      mallName: 'KL Football Field CNY Bazaar',
      items: [
        { id: 'cny_yee_sang', name: 'Prosperity Yee Sang Toss Set', price: 68, colorHex: 0xf97316, effect: 'heal', effectValue: 85, effectLabel: '+85 HP', description: 'Lo Hei salmon & plum sauce platter for abundance!' },
        { id: 'cny_wax_rice', name: 'Claypot Lap Mei Fan', price: 24, colorHex: 0x991b1b, effect: 'heal', effectValue: 55, effectLabel: '+55 HP', description: 'Fragrant waxed sausage reunion rice cooked over flame.' },
        { id: 'cny_nian_gao', name: 'Steamed Nian Gao Cake', price: 18, colorHex: 0xb45309, effect: 'heal', effectValue: 35, effectLabel: '+35 HP', description: 'Sticky rice cake symbolizing a higher, better year.' },
      ],
    },
  },
  {
    id: 'cny_mandarin',
    name: 'Mandarin & Kuih Kapit',
    category: 'food',
    colorHex: 0xc2410c,
    awningHex: 0xfb923c,
    x: CX + 9.8,
    z: 8.6,
    yaw: Math.PI,
    shop: {
      name: 'Mandarin & Kuih Kapit',
      floorLabel: 'North Lantern Row · Booth A3',
      category: 'food',
      mallName: 'KL Football Field CNY Bazaar',
      items: [
        { id: 'cny_lokam_box', name: 'Sweet Lokam Mandarins (Box)', price: 32, colorHex: 0xf97316, effect: 'heal', effectValue: 45, effectLabel: '+45 HP', description: 'Bright auspicious oranges symbolizing gold & luck.' },
        { id: 'cny_kuih_kapit', name: 'Crispy Kuih Kapit Tin', price: 22, colorHex: 0xd97706, effect: 'heal', effectValue: 35, effectLabel: '+35 HP', description: 'Charcoal-folded coconut love letters.' },
        { id: 'cny_kuih_bangkit', name: 'Kuih Bangkit Cookies', price: 18, colorHex: 0xfef3c7, effect: 'heal', effectValue: 28, effectLabel: '+28 HP', description: 'Melt-in-mouth pandan & coconut tapioca cookies.' },
      ],
    },
  },
  {
    id: 'cny_tea',
    name: 'Teh Tarik & Longan Tea',
    category: 'food',
    colorHex: 0x7f1d1d,
    awningHex: 0xfacc15,
    x: CX + 18.5,
    z: 8.6,
    yaw: Math.PI,
    shop: {
      name: 'Teh Tarik & Longan Tea',
      floorLabel: 'North Lantern Row · Booth A4',
      category: 'food',
      mallName: 'KL Football Field CNY Bazaar',
      items: [
        { id: 'cny_longan_tea', name: 'Red Date & Longan Tea', price: 12, colorHex: 0x991b1b, effect: 'heal', effectValue: 32, effectLabel: '+32 HP', description: 'Warm sweet herbal tea for prosperity & health.' },
        { id: 'cny_teh_tarik', name: 'Frothy Teh Tarik Kaw', price: 8, colorHex: 0xb45309, effect: 'heal', effectValue: 24, effectLabel: '+24 HP', description: 'Classic Malaysian pulled milk tea served steaming hot.' },
        { id: 'cny_chrys_soda', name: 'Chilled Chrysanthemum Cup', price: 9, colorHex: 0xfbbf24, effect: 'heal', effectValue: 26, effectLabel: '+26 HP', description: 'Refreshing golden floral drink for festival walks.' },
      ],
    },
  },
  // West & East CNY Craft & Apparel Walkways (facing inward toward pitch)
  {
    id: 'cny_tanglung',
    name: 'Tang Lung & Lanterns',
    category: 'fashion',
    colorHex: 0x991b1b,
    awningHex: 0xef4444,
    x: CX - 20.5,
    z: 19.5,
    yaw: Math.PI / 2,
    shop: {
      name: 'Tang Lung & Lanterns',
      floorLabel: 'West Lantern Lane · Stall B1',
      category: 'fashion',
      mallName: 'KL Football Field CNY Bazaar',
      items: [
        { id: 'cny_silk_lantern', name: 'Imperial Silk Red Lantern', price: 38, colorHex: 0xdc2626, effect: 'gift', effectValue: 1, effectLabel: 'CNY Decor', description: 'Classic gold-tasseled festival lantern for your home.' },
        { id: 'cny_pineapple_lamp', name: 'Ong Lai Pineapple Lamp', price: 45, colorHex: 0xf59e0b, effect: 'gift', effectValue: 1, effectLabel: 'Lucky Charm', description: 'Glowing golden lantern bringing good fortune.' },
        { id: 'cny_dragon_wand', name: 'Golden Dragon Glow Wand', price: 24, colorHex: 0xfde047, effect: 'gift', effectValue: 1, effectLabel: 'Festival Gear', description: 'Wave it at the lion dance stage for blessings!' },
      ],
    },
  },
  {
    id: 'cny_cheongsam',
    name: 'Cheongsam & Tang Suit',
    category: 'fashion',
    colorHex: 0x7f1d1d,
    awningHex: 0xd97706,
    x: CX - 20.5,
    z: 30.5,
    yaw: Math.PI / 2,
    shop: {
      name: 'Cheongsam & Tang Suit',
      floorLabel: 'West Lantern Lane · Stall B2',
      category: 'fashion',
      mallName: 'KL Football Field CNY Bazaar',
      items: [
        { id: 'cny_tang_suit', name: 'Crimson Silk Tang Suit', price: 168, colorHex: 0xb91c1c, effect: 'armor', effectValue: 65, effectLabel: '+65 Armor', description: 'Hand-embroidered auspicious cloud & knot jacket.' },
        { id: 'cny_cheongsam_silk', name: 'Gold Brocade Cheongsam', price: 185, colorHex: 0xd97706, effect: 'armor', effectValue: 75, effectLabel: '+75 Armor', description: 'Tailored scarlet satin festive attire.' },
        { id: 'cny_gold_shawl', name: 'Embroidered Gold Shawl', price: 68, colorHex: 0xfbbf24, effect: 'gift', effectValue: 1, effectLabel: 'Fashion', description: 'Festive woven scarf for reunion house visits.' },
      ],
    },
  },
  {
    id: 'cny_angpow',
    name: 'Ang Pow & Fortune Shop',
    category: 'fashion',
    colorHex: 0xb91c1c,
    awningHex: 0xfbbf24,
    x: CX + 20.5,
    z: 19.5,
    yaw: -Math.PI / 2,
    shop: {
      name: 'Ang Pow & Fortune Shop',
      floorLabel: 'East Lantern Lane · Stall B3',
      category: 'fashion',
      mallName: 'KL Football Field CNY Bazaar',
      items: [
        { id: 'cny_ang_pow_set', name: 'Gold-Foil Ang Pow Pack (20)', price: 18, colorHex: 0xdc2626, effect: 'gift', effectValue: 1, effectLabel: 'Prosperity', description: 'Crisp red packets embossed with 恭喜发财.' },
        { id: 'cny_jade_bangle', name: 'Lucky Green Jade Bracelet', price: 120, colorHex: 0x10b981, effect: 'armor', effectValue: 55, effectLabel: '+55 Armor', description: 'Smooth auspicious jade amulet for safe journeys.' },
        { id: 'cny_coin_tassel', name: 'Five-Emperor Coin Charm', price: 28, colorHex: 0xf59e0b, effect: 'heal', effectValue: 40, effectLabel: '+40 HP', description: 'Traditional crimson knot & brass coin blessing.' },
      ],
    },
  },
  {
    id: 'cny_liondecor',
    name: 'Lion Head & CNY Decor',
    category: 'fashion',
    colorHex: 0x9a3412,
    awningHex: 0xea580c,
    x: CX + 20.5,
    z: 30.5,
    yaw: -Math.PI / 2,
    shop: {
      name: 'Lion Head & CNY Decor',
      floorLabel: 'East Lantern Lane · Stall B4',
      category: 'fashion',
      mallName: 'KL Football Field CNY Bazaar',
      items: [
        { id: 'cny_lion_mask', name: 'Mini Lion Dance Headpiece', price: 75, colorHex: 0xef4444, effect: 'armor', effectValue: 45, effectLabel: '+45 Armor', description: 'Hand-painted miniature southern lion souvenir.' },
        { id: 'cny_gold_ingot', name: 'Prosperity Yuan Bao Ingot', price: 58, colorHex: 0xfacc15, effect: 'gift', effectValue: 1, effectLabel: 'Fortune', description: 'Shimmering golden display piece for Huat luck.' },
        { id: 'cny_firecracker', name: 'CNY Firecracker Bundle', price: 32, colorHex: 0xdc2626, effect: 'ammo', effectValue: 14, effectLabel: '+14 Ammo', description: 'Festive sparks & celebration popper pack.' },
      ],
    },
  },
];

function formatClock(timeHour: number): { hhmmss: string; h: number; m: number; s: number } {
  const norm = ((timeHour % 24) + 24) % 24;
  const totalSec = Math.floor(norm * 3600);
  const h = Math.floor(totalSec / 3600) % 24;
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return { hhmmss: `${pad(h)}:${pad(m)}:${pad(s)}`, h, m, s };
}

function makeFootballPitchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  // Rich striped KL stadium turf
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#166534';
    ctx.fillRect(0, (i * 512) / 10, 512, 512 / 10 + 1);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 6;
  // Touchlines
  ctx.strokeRect(26, 26, 460, 460);
  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(26, 256);
  ctx.lineTo(486, 256);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 256, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(256, 256, 7, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes
  ctx.strokeRect(136, 26, 240, 82);
  ctx.strokeRect(136, 404, 240, 82);
  ctx.strokeRect(190, 26, 132, 34);
  ctx.strokeRect(190, 452, 132, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBannerTex(title: string, subtitle: string, bg: string, border: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = fg;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 54);
  ctx.fillStyle = border;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 94);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStallSignTex(name: string, accent: string, isFood: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#450a0a';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 256, 8);
  ctx.fillRect(0, 56, 256, 8);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name.slice(0, 22), 128, 35);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(isFood ? 'CNY FOOD · [E] BUY' : 'CNY BAZAAR · [E] BUY', 128, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyTextTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 256);

  // Warm crimson & gold CNY firework glow halo behind text
  const grad = ctx.createRadialGradient(512, 128, 20, 512, 128, 490);
  grad.addColorStop(0, 'rgba(253, 224, 71, 0.58)');
  grad.addColorStop(0.5, 'rgba(220, 38, 38, 0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Golden auspicious sparkles
  for (let i = 0; i < 80; i++) {
    const sx = 60 + Math.random() * 904;
    const sy = 34 + Math.random() * 188;
    const r = 1.5 + Math.random() * 3.5;
    ctx.fillStyle = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#ef4444' : '#fb923c';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 94px system-ui, sans-serif';
  ctx.shadowColor = '#dc2626';
  ctx.shadowBlur = 28;
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.strokeText('恭喜发财 · 新年快乐', 512, 118);
  ctx.fillStyle = '#fde047';
  ctx.fillText('恭喜发财 · 新年快乐', 512, 118);

  ctx.shadowBlur = 12;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('★  HAPPY CHINESE NEW YEAR 2027 · KUALA LUMPUR  ★', 512, 206);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _nyeDummy = new THREE.Object3D();
const _nyeArmDummy = new THREE.Object3D();
const _nyeColor = new THREE.Color();

interface CrowdActor {
  x: number;
  y: number;
  z: number;
  yaw: number;
  leftArmX: number;
  rightArmX: number;
  stickIdx: number; // -1 if no lightstick
  phase: number;
  speed: number;
  mode: 'cheer' | 'stroll';
  pathIdx?: number;
  pathDir?: number;
}

interface FireworkParticle {
  alive: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
}

const STROLL_WAYPOINTS: Array<[number, number]> = [
  [CX, -2.5], // Outside road entrance
  [CX, 10.5], // Under KL Field arch
  [CX - 14.5, 11.5], // North food row west
  [CX - 17.2, 22.0], // West boutique row
  [CX - 17.2, 31.5],
  [CX - 14.0, 14.0],
  [CX + 14.5, 11.5], // North food row east
  [CX + 17.2, 22.0], // East boutique row
  [CX + 17.2, 31.5],
  [CX + 14.0, 14.0],
  [CX, 14.0],
  [CX, -2.5], // Exit back out to road
];

export class NyeCountdownEvent {
  public readonly group = new THREE.Group();
  private readonly eventOnlyGroup = new THREE.Group();
  private readonly jamCarsGroup = new THREE.Group();
  private readonly stageScreenCanvas: HTMLCanvasElement;
  private readonly stageScreenCtx: CanvasRenderingContext2D;
  private readonly stageScreenTex: THREE.CanvasTexture;
  private readonly singerGroup: THREE.Group;
  private readonly singerArmR: THREE.Mesh;
  private readonly guitaristGroup: THREE.Group;
  private readonly djGroup: THREE.Group;
  private readonly spotBeams: THREE.Mesh[] = [];
  private readonly crowd: CrowdActor[] = [];
  private readonly crowdTorsoInst: THREE.InstancedMesh;
  private readonly crowdLegsInst: THREE.InstancedMesh;
  private readonly crowdHeadInst: THREE.InstancedMesh;
  private readonly crowdLeftArmInst: THREE.InstancedMesh;
  private readonly crowdRightArmInst: THREE.InstancedMesh;
  private readonly crowdStickInst: THREE.InstancedMesh;
  private readonly floodMats: THREE.MeshBasicMaterial[] = [];
  private readonly fairyMat: THREE.MeshBasicMaterial;
  private readonly skyTextMesh: THREE.Mesh;
  private readonly skyTextMat: THREE.MeshBasicMaterial;
  private readonly skyTextTex: THREE.CanvasTexture;
  private readonly pitchTex: THREE.CanvasTexture;
  private readonly archTex: THREE.CanvasTexture;
  private readonly stallTextures: THREE.CanvasTexture[] = [];

  // Dedicated midnight firework burst pool over KL Football Field
  private readonly maxParticles = 1400;
  private readonly particles: FireworkParticle[] = [];
  private readonly pGeo: THREE.BufferGeometry;
  private readonly pPos: Float32Array;
  private readonly pCol: Float32Array;
  private readonly pPoints: THREE.Points;
  private readonly pMat: THREE.PointsMaterial;

  private elapsed = 0;
  private beatTimer = 0;
  private beatStep = 0;
  private lastCountdownSec = -1;
  private showcaseTimer = 0; // stays high after manual midnight trigger or 12AM crossing
  private fireworkTimer = 0;
  private prevHour = -1;
  private lastScreenDraw = -1;
  private lastCrowdUpdate = -1;

  public readonly singerName = 'LION DANCE TROUPE';

  constructor(private readonly isSoftwareGl = false) {
    this.group.name = 'kl_football_field_cny_2027';

    // 1. Lush KL Football Field Base (ALWAYS visible as a real city landmark opposite My Property Plot!)
    const padW = KL_FIELD_BOUNDS.maxX - KL_FIELD_BOUNDS.minX; // 48
    const padD = KL_FIELD_BOUNDS.maxZ - KL_FIELD_BOUNDS.minZ; // 48
    const surround = new THREE.Mesh(
      new THREE.BoxGeometry(padW, 0.14, padD),
      new THREE.MeshStandardMaterial({ color: 0x3f4742, roughness: 0.9 }),
    );
    surround.position.set(CX, 0.04, CZ);
    this.group.add(surround);

    this.pitchTex = makeFootballPitchTexture();
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 40),
      new THREE.MeshStandardMaterial({ map: this.pitchTex, roughness: 0.88 }),
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(CX, 0.13, CZ + 0.5);
    this.group.add(pitch);

    // Goalposts (north & south)
    const goalMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.4 });
    const netMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    });
    for (const gz of [CZ - 17.6, CZ + 18.4]) {
      const gg = new THREE.Group();
      gg.position.set(CX, 0.12, gz);
      const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 7.6, 8), goalMat);
      cross.rotation.z = Math.PI / 2;
      cross.position.y = 2.6;
      gg.add(cross);
      for (const sx of [-3.8, 3.8]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.6, 8), goalMat);
        p.position.set(sx, 1.3, 0);
        gg.add(p);
      }
      const net = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.6), netMat);
      net.position.set(0, 1.3, gz < CZ ? -0.9 : 0.9);
      gg.add(net);
      this.group.add(gg);
    }

    // Perimeter low field fence (open north entrance facing player's property!)
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 });
    const fenceSegs: Array<[number, number, number, number]> = [
      [CX - 15.5, KL_FIELD_BOUNDS.minZ + 0.5, 17, 0.25],
      [CX + 15.5, KL_FIELD_BOUNDS.minZ + 0.5, 17, 0.25],
      [CX, KL_FIELD_BOUNDS.maxZ - 0.5, padW, 0.25],
      [KL_FIELD_BOUNDS.minX + 0.5, CZ, 0.25, padD],
      [KL_FIELD_BOUNDS.maxX - 0.5, CZ, 0.25, padD],
    ];
    for (const [fx, fz, fw, fd] of fenceSegs) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.25, fd), fenceMat);
      f.position.set(fx, 0.7, fz);
      this.group.add(f);
    }

    // 4 Tall Stadium Floodlight Towers
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.7 });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tx = CX + sx * 22.4;
        const tz = CZ + sz * 22.4;
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.44, 18, 8), poleMat);
        tower.position.set(tx, 9.0, tz);
        this.group.add(tower);
        const head = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.6, 0.7), poleMat);
        head.position.set(tx, 18.2, tz);
        head.lookAt(CX, 0, CZ);
        this.group.add(head);
        const fMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
        this.floodMats.push(fMat);
        const lens = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.15, 0.76), fMat);
        lens.position.copy(head.position);
        lens.rotation.copy(head.rotation);
        this.group.add(lens);
      }
    }

    // North Entrance Paifang Arch Banner (KL FOOTBALL FIELD · CNY 2027 FESTIVAL)
    this.archTex = makeBannerTex(
      'KL FOOTBALL FIELD · 恭喜发财',
      'CHINESE NEW YEAR 2027 FESTIVAL & BAZAAR',
      '#7f1d1d',
      '#fde047',
      '#fffbeb',
    );
    const archPillarMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.25 });
    const archGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.78 });
    for (const sx of [-6.4, 6.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.0, 0.9), archPillarMat);
      col.position.set(CX + sx, 3.5, KL_FIELD_BOUNDS.minZ + 0.6);
      this.group.add(col);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 1.15), archGoldMat);
      collar.position.set(CX + sx, 0.4, KL_FIELD_BOUNDS.minZ + 0.6);
      this.group.add(collar);
    }
    const archSign = new THREE.Mesh(
      new THREE.BoxGeometry(14.8, 2.7, 0.7),
      new THREE.MeshBasicMaterial({ map: this.archTex }),
    );
    archSign.position.set(CX, 6.4, KL_FIELD_BOUNDS.minZ + 0.6);
    this.group.add(archSign);
    // Curved golden paifang roof eaves crowning the entrance arch
    const archRoof = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.65, 2.1), archPillarMat);
    archRoof.position.set(CX, 8.05, KL_FIELD_BOUNDS.minZ + 0.6);
    this.group.add(archRoof);
    const archCrest = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.28, 2.25), archGoldMat);
    archCrest.position.set(CX, 8.45, KL_FIELD_BOUNDS.minZ + 0.6);
    this.group.add(archCrest);

    // 2. Festival Group (Lion Dance Stage, Stalls, Crowd, Lanterns, Fireworks)
    this.group.add(this.eventOnlyGroup);

    // Hanging overhead red Chinese lanterns crisscrossing the festival square (1 InstancedMesh = 1 DC!)
    this.fairyMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const lanternGeo = new THREE.SphereGeometry(0.38, 7, 6);
    const lanternPts: Array<[number, number, number]> = [];
    for (let i = -3; i <= 3; i++) {
      lanternPts.push([CX + i * 5.2, 5.4, 12.2]);
      lanternPts.push([CX + i * 5.0, 5.6, 20.0]);
      lanternPts.push([CX + i * 5.0, 5.6, 30.0]);
    }
    for (const sx of [-6.4, -3.2, 0, 3.2, 6.4]) {
      lanternPts.push([CX + sx, 4.9, KL_FIELD_BOUNDS.minZ + 1.4]);
    }
    const festLanternInst = new THREE.InstancedMesh(lanternGeo, this.fairyMat, lanternPts.length);
    for (let i = 0; i < lanternPts.length; i++) {
      _nyeDummy.position.set(lanternPts[i][0], lanternPts[i][1], lanternPts[i][2]);
      _nyeDummy.rotation.set(0, 0, 0);
      _nyeDummy.scale.set(1.0, 0.85, 1.0);
      _nyeDummy.updateMatrix();
      festLanternInst.setMatrixAt(i, _nyeDummy.matrix);
    }
    festLanternInst.instanceMatrix.needsUpdate = true;
    festLanternInst.computeBoundingSphere();
    this.eventOnlyGroup.add(festLanternInst);

    // CNY Cultural Lion Dance Stage (south end facing north toward crowd!)
    const stage = new THREE.Group();
    stage.position.set(STAGE_X, 0, STAGE_Z);
    stage.rotation.y = Math.PI; // face -Z (North)

    const deckMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45, metalness: 0.25 });
    const trussMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.38, metalness: 0.35 });
    const goldTrimMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 1.55, 8.2), deckMat);
    deck.position.y = 0.78;
    stage.add(deck);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.28, 0.42), goldTrimMat);
    lip.position.set(0, 1.5, 4.15);
    stage.add(lip);

    // Crimson pillars & golden-trimmed temple canopy roof
    for (const sx of [-9.4, 9.4]) {
      for (const sz of [-3.6, 3.6]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.65, 9.6, 0.65), trussMat);
        leg.position.set(sx, 5.6, sz);
        stage.add(leg);
      }
      // Flanking wooden festival drum speakers
      const spk = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 4.2, 1.6),
        new THREE.MeshStandardMaterial({ color: 0x450a0a, roughness: 0.6 }),
      );
      spk.position.set(sx * 0.86, 4.2, 2.8);
      stage.add(spk);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.95, 9.2), deckMat);
    roof.position.set(0, 10.6, 0);
    stage.add(roof);
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(22.2, 0.32, 9.6), goldTrimMat);
    roofTrim.position.set(0, 11.15, 0);
    stage.add(roofTrim);

    // Live animated CNY LED backdrop canvas
    this.stageScreenCanvas = document.createElement('canvas');
    this.stageScreenCanvas.width = 512;
    this.stageScreenCanvas.height = 256;
    this.stageScreenCtx = this.stageScreenCanvas.getContext('2d')!;
    this.stageScreenTex = new THREE.CanvasTexture(this.stageScreenCanvas);
    this.stageScreenTex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(16.8, 7.6),
      new THREE.MeshBasicMaterial({ map: this.stageScreenTex }),
    );
    screen.position.set(0, 5.65, -2.85);
    stage.add(screen);

    // Sweeping warm crimson & gold CNY festival spotlight cones
    const beamGeo = new THREE.ConeGeometry(3.4, 20, 12, 1, true);
    const beamColors = [0xef4444, 0xfbbf24, 0xf97316, 0xfde047];
    for (let i = 0; i < 4; i++) {
      const bm = new THREE.Mesh(
        beamGeo,
        new THREE.MeshBasicMaterial({
          color: beamColors[i],
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        }),
      );
      bm.position.set(-6.6 + i * 4.4, 9.8, 3.2);
      bm.rotation.x = 0.72;
      stage.add(bm);
      this.spotBeams.push(bm);
    }

    // Two dancing Southern Lion Dance troupes + Festival Big Drum Player!
    const makeLion = (primary: number, trim: number) => {
      const g = new THREE.Group();
      const headMat = new THREE.MeshStandardMaterial({ color: primary, roughness: 0.42, metalness: 0.18 });
      const goldMat = new THREE.MeshStandardMaterial({ color: trim, roughness: 0.25, metalness: 0.75 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.75 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 2.0), headMat);
      body.position.set(0, 1.05, -0.45);
      g.add(body);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, 2.05), goldMat);
      cape.position.set(0, 1.48, -0.45);
      g.add(cape);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.0, 1.15), headMat);
      head.position.set(0, 1.55, 0.82);
      g.add(head);
      const mane = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.12, 0.35), whiteMat);
      mane.position.set(0, 1.56, 0.38);
      g.add(mane);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 6), goldMat);
      horn.position.set(0, 2.25, 0.9);
      g.add(horn);
      for (const lx of [-0.38, 0.38]) {
        const legF = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.32), goldMat);
        legF.position.set(lx, 0.36, 0.25);
        g.add(legF);
        const legB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.32), goldMat);
        legB.position.set(lx, 0.36, -1.1);
        g.add(legB);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), whiteMat);
        eye.position.set(lx * 0.95, 1.72, 1.38);
        g.add(eye);
      }
      const armR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), goldMat);
      armR.position.set(0, 1.9, 0.9);
      g.add(armR);
      return { g, armR };
    };

    const redLion = makeLion(0xdc2626, 0xfbbf24);
    redLion.g.position.set(-2.4, 1.56, 1.2);
    redLion.g.scale.setScalar(1.08);
    stage.add(redLion.g);
    this.singerGroup = redLion.g;
    this.singerArmR = redLion.armR;

    const goldLion = makeLion(0xf59e0b, 0xb91c1c);
    goldLion.g.position.set(2.4, 1.56, 1.0);
    goldLion.g.scale.setScalar(1.02);
    stage.add(goldLion.g);
    this.guitaristGroup = goldLion.g;

    // Festive Chinese Red Big Drum (Taiko / War Drum) & Drummer at center-rear!
    const drummerGroup = new THREE.Group();
    const drumStand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.02, 0.95, 12),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45 }),
    );
    drumStand.rotation.x = Math.PI / 2;
    drumStand.position.set(0, 1.0, 0.4);
    drummerGroup.add(drumStand);
    const drumSkin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.84, 0.98, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 }),
    );
    drumSkin.rotation.x = Math.PI / 2;
    drumSkin.position.set(0, 1.0, 0.42);
    drummerGroup.add(drumSkin);
    const dBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 }),
    );
    dBody.position.set(0, 1.1, -0.5);
    drummerGroup.add(dBody);
    const dHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xe8be9e, roughness: 0.6 }),
    );
    dHead.position.set(0, 1.78, -0.5);
    drummerGroup.add(dHead);
    drummerGroup.position.set(0, 1.56, -0.6);
    stage.add(drummerGroup);
    this.djGroup = drummerGroup;

    this.eventOnlyGroup.add(stage);

    // 3. 8 Festive CNY Bazaar Food & Souvenir Stalls (with actual buyable items!)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.72 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
    const bulbGeo = new THREE.SphereGeometry(0.22, 6, 6);
    for (const s of NYE_STALLS) {
      const sg = new THREE.Group();
      sg.position.set(s.x, 0.1, s.z);
      sg.rotation.y = s.yaw;

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.1, 2.8),
        new THREE.MeshStandardMaterial({ color: s.colorHex, roughness: 0.65 }),
      );
      body.position.y = 0.55;
      sg.add(body);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 3.0), whiteMat);
      counter.position.y = 1.12;
      sg.add(counter);

      // 4 canopy poles
      for (const px of [-2.6, 2.6]) {
        for (const pz of [-1.25, 1.25]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 6), woodMat);
          pole.position.set(px, 2.0, pz);
          sg.add(pole);
        }
      }
      // Colorful market awning
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(6.1, 0.35, 3.4),
        new THREE.MeshStandardMaterial({ color: s.awningHex, roughness: 0.55 }),
      );
      awning.position.set(0, 3.55, 0.1);
      awning.rotation.x = 0.12;
      sg.add(awning);

      // Signboard
      const signTex = makeStallSignTex(
        s.name,
        s.category === 'food' ? '#f59e0b' : '#ef4444',
        s.category === 'food',
      );
      this.stallTextures.push(signTex);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.15),
        new THREE.MeshBasicMaterial({ map: signTex }),
      );
      sign.position.set(0, 3.05, 1.78);
      sg.add(sign);

      // Tiny warm bulbs under awning
      for (const bx of [-1.8, 0, 1.8]) {
        const bulb = new THREE.Mesh(bulbGeo, this.fairyMat);
        bulb.position.set(bx, 3.25, 1.45);
        sg.add(bulb);
      }

      // Vendor figure behind counter
      const vendor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 1.35, 8),
        new THREE.MeshStandardMaterial({ color: s.awningHex, roughness: 0.7 }),
      );
      vendor.position.set(0, 1.2, -0.55);
      sg.add(vendor);
      const vHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xe6be9e, roughness: 0.65 }),
      );
      vHead.position.set(0, 2.08, -0.55);
      sg.add(vHead);

      // Decorative merchandise boxes / trays on counter
      for (const mx of [-1.5, -0.4, 0.7, 1.6]) {
        const prop = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.34, 0.55),
          new THREE.MeshStandardMaterial({
            color: s.category === 'food' ? 0xfbbf24 : 0xe2e8f0,
            roughness: 0.45,
          }),
        );
        prop.position.set(mx, 1.36, 0.6);
        sg.add(prop);
      }

      this.eventOnlyGroup.add(sg);
    }

    // 4. Crowd of 86 festive CNY visitors in red, gold, amber & emerald outfits (6 draw calls total!)
    const shirtColors = [0xdc2626, 0xb91c1c, 0xf59e0b, 0xfbbf24, 0xef4444, 0xea580c, 0xfef3c7, 0x991b1b, 0x059669, 0xf97316];
    const pantsColors = [0x1e293b, 0x450a0a, 0x292524, 0x3f3f46];
    const stickColors = [0xef4444, 0xfbbf24, 0xf97316, 0xfde047];
    const torsoGeo = new THREE.BoxGeometry(0.46, 0.66, 0.28);
    const legGeo = new THREE.BoxGeometry(0.38, 0.66, 0.24);
    const headGeo = new THREE.SphereGeometry(0.19, 7, 7);
    const armGeo = new THREE.BoxGeometry(0.12, 0.52, 0.12);
    const stickGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.44, 5);

    const crowdShirtMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const crowdPantsMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const crowdHeadMat = new THREE.MeshLambertMaterial({ color: 0xe2b796 });
    const crowdStickMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const stickColorList: number[] = [];
    const spawnActor = (x: number, z: number, mode: 'cheer' | 'stroll', idx: number, yawOverride?: number) => {
      const stickIdx = mode === 'cheer' && idx % 2 === 0 ? stickColorList.length : -1;
      if (stickIdx >= 0) stickColorList.push(stickColors[idx % stickColors.length]);
      this.crowd.push({
        x,
        y: 0.12,
        z,
        yaw: yawOverride ?? (mode === 'cheer' ? Math.atan2(STAGE_X - x, STAGE_Z - z) : 0),
        leftArmX: -1.9,
        rightArmX: -2.2,
        stickIdx,
        phase: Math.random() * Math.PI * 2,
        speed: mode === 'cheer' ? 3.8 + Math.random() * 2.4 : 2.1 + Math.random() * 1.4,
        mode,
        pathIdx: idx % STROLL_WAYPOINTS.length,
        pathDir: idx % 2 === 0 ? 1 : -1,
      });
    };

    // 40 cheering concert crowd arranged in lively semi-arcs facing the stage
    for (let i = 0; i < 40; i++) {
      const row = Math.floor(i / 10);
      const col = i % 10;
      const fx = CX - 11.5 + col * 2.55 + (Math.random() - 0.5) * 1.1;
      const fz = 22.5 + row * 4.2 + (Math.random() - 0.5) * 1.2;
      spawnActor(fx, fz, 'cheer', i);
    }
    // 22 strolling shoppers walking in/out from the road to food & boutique stalls
    for (let i = 0; i < 22; i++) {
      const wp = STROLL_WAYPOINTS[i % STROLL_WAYPOINTS.length];
      spawnActor(
        wp[0] + (Math.random() - 0.5) * 2.5,
        wp[1] + (Math.random() - 0.5) * 2.5,
        'stroll',
        40 + i,
      );
    }
    // 24 extra hungry/shopping visitors queued right in front of every food & boutique stall!
    NYE_STALLS.forEach((s, si) => {
      for (let q = 0; q < 3; q++) {
        const fx = Math.sin(s.yaw);
        const fz = Math.cos(s.yaw);
        const rx = Math.cos(s.yaw);
        const rz = -Math.sin(s.yaw);
        const lat = (q - 1) * 1.35 + (Math.random() - 0.5) * 0.35;
        const distOut = 2.4 + (q % 2) * 0.75;
        const px = s.x + fx * distOut + rx * lat;
        const pz = s.z + fz * distOut + rz * lat;
        spawnActor(px, pz, 'cheer', 62 + si * 3 + q, Math.atan2(s.x - px, s.z - pz));
      }
    });

    const nCrowd = this.crowd.length;
    this.crowdTorsoInst = new THREE.InstancedMesh(torsoGeo, crowdShirtMat, nCrowd);
    this.crowdLegsInst = new THREE.InstancedMesh(legGeo, crowdPantsMat, nCrowd);
    this.crowdHeadInst = new THREE.InstancedMesh(headGeo, crowdHeadMat, nCrowd);
    this.crowdLeftArmInst = new THREE.InstancedMesh(armGeo, crowdShirtMat, nCrowd);
    this.crowdRightArmInst = new THREE.InstancedMesh(armGeo, crowdShirtMat, nCrowd);
    this.crowdStickInst = new THREE.InstancedMesh(stickGeo, crowdStickMat, Math.max(1, stickColorList.length));

    for (let i = 0; i < nCrowd; i++) {
      _nyeColor.setHex(shirtColors[i % shirtColors.length]);
      this.crowdTorsoInst.setColorAt(i, _nyeColor);
      this.crowdLeftArmInst.setColorAt(i, _nyeColor);
      this.crowdRightArmInst.setColorAt(i, _nyeColor);
      _nyeColor.setHex(pantsColors[i % pantsColors.length]);
      this.crowdLegsInst.setColorAt(i, _nyeColor);
    }
    for (let i = 0; i < stickColorList.length; i++) {
      _nyeColor.setHex(stickColorList[i]);
      this.crowdStickInst.setColorAt(i, _nyeColor);
    }
    this.crowdTorsoInst.frustumCulled = false;
    this.crowdLegsInst.frustumCulled = false;
    this.crowdHeadInst.frustumCulled = false;
    this.crowdLeftArmInst.frustumCulled = false;
    this.crowdRightArmInst.frustumCulled = false;
    this.crowdStickInst.frustumCulled = false;
    this.crowdTorsoInst.instanceColor!.needsUpdate = true;
    this.crowdLeftArmInst.instanceColor!.needsUpdate = true;
    this.crowdRightArmInst.instanceColor!.needsUpdate = true;
    this.crowdLegsInst.instanceColor!.needsUpdate = true;
    if (this.crowdStickInst.instanceColor) this.crowdStickInst.instanceColor.needsUpdate = true;

    this.eventOnlyGroup.add(
      this.crowdTorsoInst,
      this.crowdLegsInst,
      this.crowdHeadInst,
      this.crowdLeftArmInst,
      this.crowdRightArmInst,
      this.crowdStickInst,
    );
    this.syncCrowdInstances();

    // 5. Event-Only Jammed Roadside Traffic Cars (visible during 19:00..02:00 countdown!)
    const jamColors = [0xdc2626, 0xe2e8f0, 0x1e3a8a, 0x0f172a, 0xf59e0b, 0x0f766e, 0x64748b, 0x7c3aed];
    const makeJamCar = (x: number, z: number, yaw: number, idx: number) => {
      const cg = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: jamColors[idx % jamColors.length],
        roughness: 0.35,
        metalness: 0.55,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.2), bodyMat);
      body.position.y = 0.6;
      cg.add(body);
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.68, 0.62, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.18, metalness: 0.7 }),
      );
      cabin.position.set(0, 1.18, -0.1);
      cg.add(cabin);
      // Glowing headlights + brake lights
      const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
      const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      for (const sx of [-0.66, 0.66]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.12), hlMat);
        hl.position.set(sx, 0.68, 2.1);
        cg.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.12), tlMat);
        tl.position.set(sx, 0.68, -2.1);
        cg.add(tl);
      }
      cg.position.set(x, 0, z);
      cg.rotation.y = yaw;
      this.jamCarsGroup.add(cg);
    };

    // Bumper-to-bumper jam along both directions of z = 0 road directly in front of the field!
    const z0EastX = [268, 279, 290, 306, 316, 326, 338, 349, 368, 381];
    z0EastX.forEach((x, i) => makeJamCar(x, 2.6, Math.PI / 2, i));
    const z0WestX = [274, 286, 311, 322, 342, 355, 374, 388];
    z0WestX.forEach((x, i) => makeJamCar(x, -2.6, -Math.PI / 2, i + 3));
    // Side congestion on x = 300 & x = 360 feeding the field
    [14, 26, 38, 49].forEach((z, i) => {
      makeJamCar(297.4, z, Math.PI, i + 1);
      makeJamCar(362.6, z, 0, i + 5);
    });
    this.eventOnlyGroup.add(this.jamCarsGroup);

    // 6. Glowing 3D Firework Sky Banner: "Welcome to 2027"
    this.skyTextTex = makeSkyTextTexture();
    this.skyTextMat = new THREE.MeshBasicMaterial({
      map: this.skyTextTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.skyTextMesh = new THREE.Mesh(new THREE.PlaneGeometry(76, 19), this.skyTextMat);
    this.skyTextMesh.position.set(CX, 62, CZ + 8);
    this.group.add(this.skyTextMesh);

    // 7. Dedicated Midnight Firework Particle Pool over KL Football Field
    this.pPos = new Float32Array(this.maxParticles * 3);
    this.pCol = new Float32Array(this.maxParticles * 3);
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        alive: false,
        x: CX,
        y: -100,
        z: CZ,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        r: 1,
        g: 1,
        b: 1,
      });
      this.pPos[i * 3 + 1] = -100;
    }
    this.pGeo = new THREE.BufferGeometry();
    this.pGeo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    this.pGeo.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3));
    this.pMat = new THREE.PointsMaterial({
      size: this.isSoftwareGl ? 2.6 : 1.9,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.pPoints = new THREE.Points(this.pGeo, this.pMat);
    this.pPoints.frustumCulled = false;
    this.group.add(this.pPoints);

    // 8. Batch static opaque meshes across jamCarsGroup, eventOnlyGroup & main field group (~829 DC -> ~22 DC!)
    mergeStaticCitySubtree(this.jamCarsGroup, { targetParent: this.jamCarsGroup });

    const eventDynamicSkip = new Set<THREE.Object3D>([
      this.jamCarsGroup,
      this.crowdTorsoInst,
      this.crowdLegsInst,
      this.crowdHeadInst,
      this.crowdLeftArmInst,
      this.crowdRightArmInst,
      this.crowdStickInst,
      this.singerGroup,
      this.guitaristGroup,
      this.djGroup,
      screen,
      ...this.spotBeams,
    ]);
    const floodMatSet = new Set<THREE.Material>(this.floodMats);
    mergeStaticCitySubtree(this.eventOnlyGroup, {
      skipObject: (obj) => {
        if (eventDynamicSkip.has(obj)) return true;
        const m = obj as THREE.Mesh;
        if (m.isMesh && m.material === this.fairyMat) return true;
        return false;
      },
      targetParent: this.eventOnlyGroup,
    });

    mergeStaticCitySubtree(this.group, {
      skipObject: (obj) => {
        if (obj === this.eventOnlyGroup || obj === this.skyTextMesh || obj === this.pPoints) return true;
        const m = obj as THREE.Mesh;
        if (m.isMesh && !Array.isArray(m.material) && floodMatSet.has(m.material)) return true;
        return false;
      },
      targetParent: this.group,
    });

    this.drawStageScreen(23.5, false, false, 0);
  }

  private syncCrowdInstances(): void {
    const n = this.crowd.length;
    for (let i = 0; i < n; i++) {
      const a = this.crowd[i];
      const sinY = Math.sin(a.yaw);
      const cosY = Math.cos(a.yaw);

      // Torso
      _nyeDummy.position.set(a.x, a.y + 1.02, a.z);
      _nyeDummy.rotation.set(0, a.yaw, 0);
      _nyeDummy.scale.setScalar(1);
      _nyeDummy.updateMatrix();
      this.crowdTorsoInst.setMatrixAt(i, _nyeDummy.matrix);

      // Legs
      _nyeDummy.position.set(a.x, a.y + 0.34, a.z);
      _nyeDummy.updateMatrix();
      this.crowdLegsInst.setMatrixAt(i, _nyeDummy.matrix);

      // Head
      _nyeDummy.position.set(a.x, a.y + 1.54, a.z);
      _nyeDummy.updateMatrix();
      this.crowdHeadInst.setMatrixAt(i, _nyeDummy.matrix);

      // Left arm (offset local -0.3 on X)
      _nyeArmDummy.position.set(a.x - cosY * 0.3, a.y + 1.1, a.z + sinY * 0.3);
      _nyeArmDummy.rotation.set(a.leftArmX, a.yaw, 0, 'YXZ');
      _nyeArmDummy.scale.setScalar(1);
      _nyeArmDummy.updateMatrix();
      this.crowdLeftArmInst.setMatrixAt(i, _nyeArmDummy.matrix);

      // Right arm (offset local +0.3 on X)
      _nyeArmDummy.position.set(a.x + cosY * 0.3, a.y + 1.1, a.z - sinY * 0.3);
      _nyeArmDummy.rotation.set(a.rightArmX, a.yaw, 0, 'YXZ');
      _nyeArmDummy.updateMatrix();
      this.crowdRightArmInst.setMatrixAt(i, _nyeArmDummy.matrix);

      // Lightstick attached to right arm tip when cheering
      if (a.stickIdx >= 0) {
        const upX = Math.sin(a.rightArmX);
        const upY = Math.cos(a.rightArmX);
        _nyeDummy.position.set(
          a.x + cosY * 0.3 + sinY * (upX * 0.4 + 0.05),
          a.y + 1.1 + upY * 0.4,
          a.z - sinY * 0.3 + cosY * (upX * 0.4 + 0.05),
        );
        _nyeDummy.rotation.set(a.rightArmX, a.yaw, 0, 'YXZ');
        _nyeDummy.updateMatrix();
        this.crowdStickInst.setMatrixAt(a.stickIdx, _nyeDummy.matrix);
      }
    }
    this.crowdTorsoInst.instanceMatrix.needsUpdate = true;
    this.crowdLegsInst.instanceMatrix.needsUpdate = true;
    this.crowdHeadInst.instanceMatrix.needsUpdate = true;
    this.crowdLeftArmInst.instanceMatrix.needsUpdate = true;
    this.crowdRightArmInst.instanceMatrix.needsUpdate = true;
    this.crowdStickInst.instanceMatrix.needsUpdate = true;
  }

  public static isEventActiveHour(timeHour: number): boolean {
    const h = ((timeHour % 24) + 24) % 24;
    return h >= 19.0 || h < 2.0;
  }

  public findNearbyStall(x: number, z: number): NyeStallDef | null {
    for (const s of NYE_STALLS) {
      if (Math.hypot(x - s.x, z - s.z) < 4.5) return s;
    }
    return null;
  }

  public triggerMidnightShowcase(
    sound?: SoundEngine,
    allowAudio = true,
    camPos?: THREE.Vector3,
  ): void {
    this.showcaseTimer = 28; // keep sky banner & dense fireworks erupting!
    const dist = camPos ? Math.hypot(camPos.x - CX, camPos.z - CZ) : 40;
    const gain = Math.max(0.28, Math.min(1, 1 - dist / 260));
    if (allowAudio && sound) {
      sound.playMidnightFanfare(gain);
      sound.playFireworkBurst(gain, true);
    }
    // Immediate grand CNY crimson & gold burst right above KL Football Field!
    this.spawnFieldBurst(CX, 54, CZ + 2, 0xfde047, 130);
    this.spawnFieldBurst(CX - 20, 48, CZ + 6, 0xef4444, 110);
    this.spawnFieldBurst(CX + 20, 50, CZ + 6, 0xf97316, 110);
  }

  private spawnFieldBurst(x: number, y: number, z: number, hex: number, count: number): void {
    const col = new THREE.Color(hex);
    let spawned = 0;
    for (let i = 0; i < this.maxParticles && spawned < count; i++) {
      const p = this.particles[i];
      if (p.alive) continue;
      p.alive = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 10 + Math.random() * 19;
      p.vx = Math.sin(phi) * Math.cos(theta) * speed;
      p.vy = Math.cos(phi) * speed + 3.5;
      p.vz = Math.sin(phi) * Math.sin(theta) * speed;
      p.life = 0;
      p.maxLife = 1.4 + Math.random() * 1.1;
      const jitter = 0.8 + Math.random() * 0.25;
      p.r = Math.min(1, col.r * jitter);
      p.g = Math.min(1, col.g * jitter);
      p.b = Math.min(1, col.b * jitter);
      spawned++;
    }
  }

  private drawStageScreen(
    timeHour: number,
    isMidnightWindow: boolean,
    isFinalCountdown: boolean,
    countdownSec: number,
  ): void {
    const ctx = this.stageScreenCtx;
    const w = 512;
    const h = 256;

    // Vibrant CNY crimson & gold animated stage LED backdrop (NO countdown timer!)
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#7f1d1d');
    grad.addColorStop(0.5, isMidnightWindow ? '#b91c1c' : '#991b1b');
    grad.addColorStop(1, '#78350f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle festive golden lantern border
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Animated golden silk equalizer/drum pulse bars
    const barCount = 24;
    for (let i = 0; i < barCount; i++) {
      const amp = 12 + Math.abs(Math.sin(this.elapsed * 4.4 + i * 0.55)) * 34;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(253,224,71,0.52)' : 'rgba(249,115,22,0.52)';
      ctx.fillRect(22 + i * 19.5, h - amp - 12, 11, amp);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 58px system-ui, sans-serif';
    ctx.fillText('恭喜发财 · 新年快乐', w / 2, 86);
    ctx.fillStyle = '#fffbeb';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('KL CNY 2027 FESTIVAL', w / 2, 146);
    ctx.fillStyle = '#fed7aa';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('LIVE LION DANCE · FOOD & LANTERN BAZAAR', w / 2, 184);

    void timeHour;
    void isFinalCountdown;
    void countdownSec;
    this.stageScreenTex.needsUpdate = true;
  }

  public update(
    dt: number,
    timeHour: number,
    nightFactor: number,
    playerX: number,
    playerZ: number,
    camPos: THREE.Vector3,
    sound?: SoundEngine,
    allowAudio = true,
  ): { hud: NyeEventHudState; justHitMidnight: boolean } {
    const safeDt = Math.min(dt, 0.06);
    this.elapsed += safeDt;

    const normH = ((timeHour % 24) + 24) % 24;
    const isEvening = normH >= 18.0 || normH < 5.5;
    this.prevHour = normH;

    if (this.showcaseTimer > 0) this.showcaseTimer = Math.max(0, this.showcaseTimer - safeDt);

    // CNY Festival runs all day & glows extra bright in the evening!
    this.eventOnlyGroup.visible = true;
    this.jamCarsGroup.visible = isEvening || this.showcaseTimer > 0;

    // Warm festive golden floodlights at dusk/night
    const floodColor = isEvening || nightFactor > 0.25 ? 0xfef3c7 : 0xfff7ed;
    for (const fm of this.floodMats) fm.color.setHex(floodColor);

    const { hhmmss } = formatClock(normH);
    const distToPlayer = Math.hypot(playerX - CX, playerZ - CZ);
    const audioGain = Math.max(0, Math.min(1, 1 - distToPlayer / 135));

    // Gently pulse red silk lanterns
    const pulse = 0.86 + Math.sin(this.elapsed * 3.2) * 0.14;
    this.fairyMat.color.setRGB(1.0 * pulse, 0.24 * pulse, 0.16 * pulse);

    // Animate sweeping warm crimson & gold festival spotlights
    for (let i = 0; i < this.spotBeams.length; i++) {
      this.spotBeams[i].rotation.z = Math.sin(this.elapsed * (1.1 + i * 0.22) + i) * 0.5;
    }

    // Animate twin lion dancers & big drum performer bouncing to festive drumbeat!
    const b = this.elapsed * 4.8;
    this.singerGroup.position.y = 1.56 + Math.abs(Math.sin(b)) * 0.24;
    this.singerGroup.rotation.y = Math.sin(b * 0.5) * 0.32;
    this.singerGroup.rotation.x = Math.sin(b * 1.1) * 0.08;
    this.singerArmR.rotation.x = -0.3 + Math.sin(b * 1.2) * 0.25;
    this.guitaristGroup.position.y = 1.56 + Math.abs(Math.sin(b + 1.2)) * 0.22;
    this.guitaristGroup.rotation.y = -0.15 + Math.sin(b * 0.45 + 0.8) * 0.3;
    this.djGroup.position.y = 1.56 + Math.abs(Math.sin(b * 1.5)) * 0.08;

    // Animate festive CNY crowd & strolling bazaar visitors via InstancedMeshes (~15 Hz, culled beyond 195m!)
    const crowdNear = distToPlayer < 195 || Math.hypot(camPos.x - CX, camPos.z - CZ) < 220;
    if (crowdNear && this.elapsed - this.lastCrowdUpdate >= 0.065) {
      const crowdDt = this.lastCrowdUpdate < 0 ? safeDt : Math.min(0.15, this.elapsed - this.lastCrowdUpdate);
      this.lastCrowdUpdate = this.elapsed;
      for (let i = 0; i < this.crowd.length; i++) {
        const a = this.crowd[i];
        if (a.mode === 'cheer') {
          const j = Math.max(0, Math.sin(this.elapsed * a.speed + a.phase));
          a.y = 0.12 + j * (this.showcaseTimer > 0 ? 0.46 : 0.22);
          a.rightArmX = -2.1 + Math.sin(this.elapsed * a.speed * 1.3 + a.phase) * 0.5;
          a.leftArmX = -1.8 + Math.cos(this.elapsed * a.speed * 1.0 + a.phase) * 0.45;
        } else {
          const idx = a.pathIdx ?? 0;
          const target = STROLL_WAYPOINTS[idx];
          const dx = target[0] - a.x;
          const dz = target[1] - a.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.1) {
            const step = a.pathDir ?? 1;
            a.pathIdx = (idx + step + STROLL_WAYPOINTS.length) % STROLL_WAYPOINTS.length;
          } else {
            const move = Math.min(d, a.speed * crowdDt);
            a.x += (dx / d) * move;
            a.z += (dz / d) * move;
            a.yaw = Math.atan2(dx, dz);
            const swing = Math.sin(this.elapsed * 6.5 + a.phase) * 0.45;
            a.leftArmX = swing;
            a.rightArmX = -swing;
          }
        }
      }
      this.syncCrowdInstances();
    }

    // Refresh stage LED canvas ~4 Hz
    if (this.elapsed - this.lastScreenDraw > 0.24) {
      this.lastScreenDraw = this.elapsed;
      this.drawStageScreen(normH, this.showcaseTimer > 0, false, 0);
    }

    // Rhythmic CNY lion-dance drumbeat pulse near the field (no countdown beeps!)
    this.beatTimer += safeDt;
    if (this.beatTimer >= 0.52) {
      this.beatTimer -= 0.52;
      if (allowAudio && sound && audioGain > 0.05) {
        sound.playNyeConcertBeat(audioGain * 0.72, this.showcaseTimer > 0, this.beatStep++);
      }
    }

    // Glowing CNY sky banner: "恭喜发财 · 新年快乐" (visible at night or during CNY firework show!)
    const showBanner = isEvening || this.showcaseTimer > 0;
    const targetOpacity = showBanner ? 0.9 + Math.sin(this.elapsed * 3.5) * 0.08 : 0;
    this.skyTextMat.opacity += (targetOpacity - this.skyTextMat.opacity) * Math.min(1, safeDt * 2.5);
    this.skyTextMesh.visible = this.skyTextMat.opacity > 0.02;
    if (this.skyTextMesh.visible) {
      this.skyTextMesh.lookAt(camPos.x, this.skyTextMesh.position.y, camPos.z);
    }

    // Launch rhythmic red & gold CNY fireworks over KL Football Field at night or during show
    if (showBanner) {
      this.fireworkTimer += safeDt;
      const rate = this.showcaseTimer > 0 ? 0.45 : 1.65;
      if (this.fireworkTimer >= rate) {
        this.fireworkTimer = 0;
        const palette = [0xef4444, 0xfde047, 0xf97316, 0xfbbf24, 0xf43f5e, 0xfef08a];
        const bx = CX + (Math.random() - 0.5) * 52;
        const by = 40 + Math.random() * 24;
        const bz = CZ + (Math.random() - 0.5) * 38;
        this.spawnFieldBurst(
          bx,
          by,
          bz,
          palette[Math.floor(Math.random() * palette.length)],
          this.showcaseTimer > 0 ? 92 : 58,
        );
        if (allowAudio && sound && audioGain > 0.08 && Math.random() < 0.65) {
          sound.playFireworkBurst(audioGain * 0.85, this.showcaseTimer > 0);
        }
      }
    }

    // Update firework particle physics
    let anyAlive = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.alive) continue;
      anyAlive = true;
      p.life += safeDt;
      if (p.life >= p.maxLife) {
        p.alive = false;
        this.pPos[i * 3 + 1] = -100;
        continue;
      }
      p.vy -= 9.2 * safeDt;
      p.vx *= 1 - 0.75 * safeDt;
      p.vz *= 1 - 0.75 * safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.z += p.vz * safeDt;
      const fade = 1 - p.life / p.maxLife;
      this.pPos[i * 3] = p.x;
      this.pPos[i * 3 + 1] = p.y;
      this.pPos[i * 3 + 2] = p.z;
      this.pCol[i * 3] = p.r * fade;
      this.pCol[i * 3 + 1] = p.g * fade;
      this.pCol[i * 3 + 2] = p.b * fade;
    }
    if (anyAlive) {
      this.pGeo.attributes.position.needsUpdate = true;
      this.pGeo.attributes.color.needsUpdate = true;
    }

    const nearbyStall = this.findNearbyStall(playerX, playerZ);
    const countdownLabel = '恭喜发财 · CNY 2027 FESTIVAL';

    return {
      justHitMidnight: false,
      hud: {
        active: true,
        isMidnight: this.showcaseTimer > 0,
        countdownLabel,
        singerName: this.singerName,
        nearbyStallName: nearbyStall?.name ?? null,
        clockText: hhmmss,
      },
    };
  }

  public dispose(): void {
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material?.dispose();
      }
    });
    this.pGeo.dispose();
    this.pMat.dispose();
    this.stageScreenTex.dispose();
    this.skyTextTex.dispose();
    this.pitchTex.dispose();
    this.archTex.dispose();
    this.stallTextures.forEach((t) => t.dispose());
  }
}
