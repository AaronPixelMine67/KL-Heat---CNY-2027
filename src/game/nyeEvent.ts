import * as THREE from 'three';
import { KL_FIELD_BOUNDS, KL_FOOTBALL_FIELD_POS } from './cityLayout';
import type { SoundEngine } from './audio';
import type { ActiveShopState, NyeEventHudState } from './types';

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
  // North roadside Food & Drink row (facing z=0 road opposite player's property!)
  {
    id: 'nye_satay',
    name: 'Satay Kajang NYE',
    category: 'food',
    colorHex: 0x9a3412,
    awningHex: 0xea580c,
    x: CX - 18.5,
    z: 8.6,
    yaw: Math.PI,
    shop: {
      name: 'Satay Kajang NYE',
      floorLabel: 'North Roadside · Booth A1',
      category: 'food',
      mallName: 'KL Football Field Bazaar',
      items: [
        { id: 'nye_satay_set', name: 'Charcoal Chicken Satay (10pc)', price: 18, colorHex: 0xea580c, effect: 'heal', effectValue: 45, effectLabel: '+45 HP', description: 'Smoky skewers with peanut kuah, ketupat & cucumber.' },
        { id: 'nye_satay_beef', name: 'Prime Beef Satay Platter', price: 28, colorHex: 0x9a3412, effect: 'heal', effectValue: 75, effectLabel: '+75 HP', description: 'Countdown sharing platter grilled fresh over charcoal.' },
        { id: 'nye_otak', name: 'Grilled Otak-Otak Bundle', price: 14, colorHex: 0xd97706, effect: 'heal', effectValue: 30, effectLabel: '+30 HP', description: 'Spicy fish paste wrapped in nipah leaf.' },
      ],
    },
  },
  {
    id: 'nye_ramly',
    name: 'Burger Ramly KL',
    category: 'food',
    colorHex: 0xb91c1c,
    awningHex: 0xfacc15,
    x: CX - 9.8,
    z: 8.6,
    yaw: Math.PI,
    shop: {
      name: 'Burger Ramly KL',
      floorLabel: 'North Roadside · Booth A2',
      category: 'food',
      mallName: 'KL Football Field Bazaar',
      items: [
        { id: 'nye_ramly_spec', name: 'Burger Ayam Special Cheese', price: 12, colorHex: 0xf59e0b, effect: 'heal', effectValue: 40, effectLabel: '+40 HP', description: 'Egg-wrapped patty, black pepper sauce & melted cheese.' },
        { id: 'nye_ramly_dbl', name: 'Double Benjo Beef Tower', price: 18, colorHex: 0xb91c1c, effect: 'heal', effectValue: 65, effectLabel: '+65 HP', description: 'Hearty midnight street burger built for the countdown.' },
        { id: 'nye_oblong', name: 'Oblong Lamb Grill', price: 16, colorHex: 0x7c2d12, effect: 'heal', effectValue: 50, effectLabel: '+50 HP', description: 'Sizzling lamb patty on toasted sesame bun.' },
      ],
    },
  },
  {
    id: 'nye_tehtarik',
    name: 'Teh Tarik & Boba',
    category: 'food',
    colorHex: 0x0f766e,
    awningHex: 0x14b8a6,
    x: CX + 9.8,
    z: 8.6,
    yaw: Math.PI,
    shop: {
      name: 'Teh Tarik & Boba',
      floorLabel: 'North Roadside · Booth A3',
      category: 'food',
      mallName: 'KL Football Field Bazaar',
      items: [
        { id: 'nye_teh_tarik', name: 'Frothy Teh Tarik Kaw', price: 6, colorHex: 0xb45309, effect: 'heal', effectValue: 22, effectLabel: '+22 HP', description: 'Pulled hot Malaysian milk tea with rich foam.' },
        { id: 'nye_boba_gs', name: 'Gula Melaka Boba Milk', price: 14, colorHex: 0x0f766e, effect: 'heal', effectValue: 38, effectLabel: '+38 HP', description: 'Iced palm sugar pearls with fresh cream.' },
        { id: 'nye_milo', name: 'Milo Dinosaur Jumbo', price: 11, colorHex: 0x15803d, effect: 'heal', effectValue: 32, effectLabel: '+32 HP', description: 'Extra heaped chocolate malt energy cup.' },
      ],
    },
  },
  {
    id: 'nye_tako',
    name: 'Kopi & Takoyaki',
    category: 'food',
    colorHex: 0x1e3a8a,
    awningHex: 0x3b82f6,
    x: CX + 18.5,
    z: 8.6,
    yaw: Math.PI,
    shop: {
      name: 'Kopi & Takoyaki',
      floorLabel: 'North Roadside · Booth A4',
      category: 'food',
      mallName: 'KL Football Field Bazaar',
      items: [
        { id: 'nye_tako_box', name: 'Cheese Takoyaki (6pc)', price: 15, colorHex: 0xf97316, effect: 'heal', effectValue: 40, effectLabel: '+40 HP', description: 'Hot octopus balls topped with bonito flakes & mayo.' },
        { id: 'nye_matcha', name: 'Midnight Iced Latte', price: 14, colorHex: 0x1d4ed8, effect: 'heal', effectValue: 30, effectLabel: '+30 HP', description: 'Double espresso keeps you awake till 2:00 AM!' },
        { id: 'nye_churros', name: 'Cinnamon Churros Cone', price: 12, colorHex: 0xd97706, effect: 'heal', effectValue: 28, effectLabel: '+28 HP', description: 'Crispy festive churros dipped in dark chocolate.' },
      ],
    },
  },
  // West & East Boutique Walkways (facing inward toward pitch)
  {
    id: 'nye_streetwear',
    name: 'KL Streetwear Co.',
    category: 'fashion',
    colorHex: 0x18181b,
    awningHex: 0xef4444,
    x: CX - 20.5,
    z: 19.5,
    yaw: Math.PI / 2,
    shop: {
      name: 'KL Streetwear Co.',
      floorLabel: 'West Boutique · Stall B1',
      category: 'fashion',
      mallName: 'KL Football Field Bazaar',
      items: [
        { id: 'nye_hoodie_27', name: 'NYE 2027 Varsity Hoodie', price: 129, colorHex: 0x18181b, effect: 'armor', effectValue: 60, effectLabel: '+60 Armor', description: 'Heavyweight fleece embroidered with KL 2027 crest.' },
        { id: 'nye_cap_kl', name: 'Bukit Bintang Snapback', price: 48, colorHex: 0xef4444, effect: 'armor', effectValue: 25, effectLabel: '+25 Armor', description: 'Limited countdown drop cap.' },
        { id: 'nye_tote', name: 'KL Skyline Canvas Tote', price: 32, colorHex: 0xf59e0b, effect: 'gift', effectValue: 1, effectLabel: 'Souvenir', description: 'Reusable festival tote with gold Petronas print.' },
      ],
    },
  },
  {
    id: 'nye_batik',
    name: 'Baju & Batik Boutique',
    category: 'fashion',
    colorHex: 0x6d28d9,
    awningHex: 0xa855f7,
    x: CX - 20.5,
    z: 30.5,
    yaw: Math.PI / 2,
    shop: {
      name: 'Baju & Batik Boutique',
      floorLabel: 'West Boutique · Stall B2',
      category: 'fashion',
      mallName: 'KL Football Field Bazaar',
      items: [
        { id: 'nye_batik_shirt', name: 'Modern Batik Slim Shirt', price: 145, colorHex: 0x6d28d9, effect: 'armor', effectValue: 55, effectLabel: '+55 Armor', description: 'Hand-stamped Malaysian motif evening shirt.' },
        { id: 'nye_shawl', name: 'Songket Gold Shawl', price: 68, colorHex: 0xfbbf24, effect: 'gift', effectValue: 1, effectLabel: 'Fashion', description: 'Shimmering woven scarf for NYE photos.' },
        { id: 'nye_jacket_gold', name: 'Royal Batik Bomber', price: 185, colorHex: 0x7e22ce, effect: 'armor', effectValue: 75, effectLabel: '+75 Armor', description: 'Statement embroidered festival jacket.' },
      ],
    },
  },
  {
    id: 'nye_neon',
    name: 'Neon Party Gear',
    category: 'fashion',
    colorHex: 0x0e7490,
    awningHex: 0x06b6d4,
    x: CX + 20.5,
    z: 19.5,
    yaw: -Math.PI / 2,
    shop: {
      name: 'Neon Party Gear',
      floorLabel: 'East Boutique · Stall B3',
      category: 'fashion',
      mallName: 'KL Football Field Bazaar',
      items: [
        { id: 'nye_lightstick', name: '2027 LED Concert Lightstick', price: 24, colorHex: 0x22d3ee, effect: 'gift', effectValue: 1, effectLabel: 'Concert Gear', description: 'Color-changing baton to wave for Amira Zainal!' },
        { id: 'nye_glasses_27', name: 'Shutter Shades "2027"', price: 18, colorHex: 0xf472b6, effect: 'gift', effectValue: 1, effectLabel: 'Party Gear', description: 'Iconic glowing New Year glasses.' },
        { id: 'nye_sparkler', name: 'Golden Sparkler Pack', price: 20, colorHex: 0xfde047, effect: 'ammo', effectValue: 12, effectLabel: '+12 Ammo', description: 'Festive sparks & party flares pack.' },
      ],
    },
  },
  {
    id: 'nye_sneaker',
    name: 'Sneaker & Shades',
    category: 'fashion',
    colorHex: 0xbe123c,
    awningHex: 0xf43f5e,
    x: CX + 20.5,
    z: 30.5,
    yaw: -Math.PI / 2,
    shop: {
      name: 'Sneaker & Shades',
      floorLabel: 'East Boutique · Stall B4',
      category: 'fashion',
      mallName: 'KL Football Field Bazaar',
      items: [
        { id: 'nye_kicks', name: 'KL Midnight Runners', price: 220, colorHex: 0xf43f5e, effect: 'armor', effectValue: 80, effectLabel: '+80 Armor', description: 'Reflective sole limited edition street sneakers.' },
        { id: 'nye_aviators', name: 'Chrome Mirror Shades', price: 65, colorHex: 0x38bdf8, effect: 'armor', effectValue: 30, effectLabel: '+30 Armor', description: 'Tinted festival aviators reflecting the fireworks.' },
        { id: 'nye_wrist', name: '2027 VIP Wristband', price: 35, colorHex: 0xfbbf24, effect: 'heal', effectValue: 40, effectLabel: '+40 HP', description: 'All-access NYE countdown collector band.' },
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
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 256, 8);
  ctx.fillRect(0, 56, 256, 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name.slice(0, 20), 128, 36);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(isFood ? 'FOOD · [E] BUY' : 'BOUTIQUE · [E] BUY', 128, 51);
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

  // Festive firework glow halo behind text
  const grad = ctx.createRadialGradient(512, 128, 20, 512, 128, 490);
  grad.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
  grad.addColorStop(0.5, 'rgba(244, 63, 94, 0.25)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Sparkle dots spelling radiant starlight around letters
  for (let i = 0; i < 80; i++) {
    const sx = 60 + Math.random() * 904;
    const sy = 34 + Math.random() * 188;
    const r = 1.5 + Math.random() * 3.5;
    ctx.fillStyle = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#38bdf8' : '#fb7185';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 28;
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 4;
  ctx.strokeText('Welcome to 2027', 512, 126);
  ctx.fillStyle = '#fde047';
  ctx.fillText('Welcome to 2027', 512, 126);

  ctx.shadowBlur = 12;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('★  HAPPY NEW YEAR · KUALA LUMPUR  ★', 512, 206);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CrowdActor {
  group: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  stick?: THREE.Mesh;
  baseX: number;
  baseZ: number;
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
  private readonly stallGroups: THREE.Group[] = [];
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

  public readonly singerName = 'AMIRA ZAINAL';

  constructor(private readonly isSoftwareGl = false) {
    this.group.name = 'kl_football_field_nye_2027';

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

    // North Entrance Arch Banner (KL FOOTBALL FIELD · NYE 2027)
    this.archTex = makeBannerTex(
      'KL FOOTBALL FIELD',
      'NYE 2027 COUNTDOWN · TILL 2:00 AM',
      '#0f172a',
      '#fbbf24',
      '#f8fafc',
    );
    const archPillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.5 });
    for (const sx of [-6.4, 6.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.8, 0.85), archPillarMat);
      col.position.set(CX + sx, 3.4, KL_FIELD_BOUNDS.minZ + 0.6);
      this.group.add(col);
    }
    const archSign = new THREE.Mesh(
      new THREE.BoxGeometry(14.2, 2.6, 0.65),
      new THREE.MeshBasicMaterial({ map: this.archTex }),
    );
    archSign.position.set(CX, 6.4, KL_FIELD_BOUNDS.minZ + 0.6);
    this.group.add(archSign);

    // 2. Event-Only Group (Concert Stage, Live Singer, Stalls, Crowd, Lights, Fairy Bulbs)
    this.group.add(this.eventOnlyGroup);

    // Warm overhead fairy string bulbs
    this.fairyMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const bulbGeo = new THREE.SphereGeometry(0.22, 6, 6);
    for (let i = -3; i <= 3; i++) {
      const b = new THREE.Mesh(bulbGeo, this.fairyMat);
      b.position.set(CX + i * 5.2, 5.2, 12.2);
      this.eventOnlyGroup.add(b);
    }

    // Concert Stage (south end facing north toward crowd & player's house!)
    const stage = new THREE.Group();
    stage.position.set(STAGE_X, 0, STAGE_Z);
    stage.rotation.y = Math.PI; // face -Z (North)

    const deckMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.35 });
    const trussMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.8 });
    const neonTrimMat = new THREE.MeshBasicMaterial({ color: 0xec4899 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 1.55, 8.2), deckMat);
    deck.position.y = 0.78;
    stage.add(deck);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.22, 0.35), neonTrimMat);
    lip.position.set(0, 1.5, 4.15);
    stage.add(lip);

    // Steel truss towers & canopy roof
    for (const sx of [-9.4, 9.4]) {
      for (const sz of [-3.6, 3.6]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 9.6, 0.55), trussMat);
        leg.position.set(sx, 5.6, sz);
        stage.add(leg);
      }
      // Line-array speakers flanking stage
      const spk = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 4.2, 1.6),
        new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.6 }),
      );
      spk.position.set(sx * 0.86, 4.2, 2.8);
      stage.add(spk);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.9, 8.8), deckMat);
    roof.position.set(0, 10.6, 0);
    stage.add(roof);

    // Live animated LED backdrop canvas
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

    // Sweeping translucent concert spotlight cones
    const beamGeo = new THREE.ConeGeometry(3.4, 20, 12, 1, true);
    const beamColors = [0x38bdf8, 0xf472b6, 0xfde047, 0xa855f7];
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

    // Invited Singer ("Amira Zainal") + Guitarist + DJ on stage
    const makePerformer = (shirt: number, pants: number, skin = 0xe8be9e) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.34, 0.85, 10),
        new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.55 }),
      );
      body.position.y = 1.25;
      g.add(body);
      const legs = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.82, 0.24),
        new THREE.MeshStandardMaterial({ color: pants, roughness: 0.8 }),
      );
      legs.position.y = 0.42;
      g.add(legs);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 10),
        new THREE.MeshStandardMaterial({ color: skin, roughness: 0.6 }),
      );
      head.position.y = 1.9;
      g.add(head);
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.85 }),
      );
      hair.position.set(0, 1.96, -0.05);
      g.add(hair);
      const armGeo = new THREE.BoxGeometry(0.14, 0.62, 0.14);
      const armMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.55 });
      const armL = new THREE.Mesh(armGeo, armMat);
      armL.position.set(-0.38, 1.4, 0);
      g.add(armL);
      const armR = new THREE.Mesh(armGeo, armMat);
      armR.position.set(0.38, 1.4, 0);
      g.add(armR);
      return { g, armR, armL };
    };

    const singer = makePerformer(0xf43f5e, 0x1e293b);
    singer.g.position.set(0, 1.56, 1.7);
    singer.g.scale.setScalar(1.22);
    // Glowing stage mic in singer's right hand
    const mic = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.03, 0.34, 6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
    );
    mic.position.set(0, 0.34, 0.1);
    mic.rotation.x = 0.7;
    singer.armR.add(mic);
    const micHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    );
    micHead.position.set(0, 0.5, 0.18);
    singer.armR.add(micHead);
    stage.add(singer.g);
    this.singerGroup = singer.g;
    this.singerArmR = singer.armR;

    // Guitarist
    const guitarist = makePerformer(0x0ea5e9, 0x0f172a);
    guitarist.g.position.set(-4.2, 1.56, 0.5);
    const guitar = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.9, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25, metalness: 0.4 }),
    );
    guitar.position.set(0, 1.15, 0.25);
    guitar.rotation.z = 1.05;
    guitarist.g.add(guitar);
    stage.add(guitarist.g);
    this.guitaristGroup = guitarist.g;

    // DJ / Keyboardist
    const dj = makePerformer(0xa855f7, 0x111827);
    dj.g.position.set(4.3, 1.56, -0.1);
    const deckTable = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.05, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.4 }),
    );
    deckTable.position.set(4.3, 2.08, 0.7);
    stage.add(deckTable);
    const djGlow = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.15, 0.9), neonTrimMat);
    djGlow.position.set(4.3, 2.48, 0.7);
    stage.add(djGlow);
    stage.add(dj.g);
    this.djGroup = dj.g;

    this.eventOnlyGroup.add(stage);

    // 3. 8 Roadside Food & Boutique Bazaar Stalls (with actual buyable items!)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.75 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });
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
        s.category === 'food' ? '#f97316' : '#a855f7',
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
      this.stallGroups.push(sg);
    }

    // 4. Crowd of ~62 lightweight NPCs (40 cheering concertgoers + 22 strolling shoppers walking in & out!)
    const shirtColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7, 0xec4899, 0x14b8a6, 0xf8fafc, 0xf97316, 0x6366f1];
    const pantsColors = [0x1e293b, 0x334155, 0x0f172a, 0x3f3f46];
    const stickColors = [0x22d3ee, 0xf472b6, 0xfde047, 0x4ade80];
    const torsoGeo = new THREE.BoxGeometry(0.46, 0.66, 0.28);
    const legGeo = new THREE.BoxGeometry(0.38, 0.66, 0.24);
    const headGeo = new THREE.SphereGeometry(0.19, 7, 7);
    const armGeo = new THREE.BoxGeometry(0.12, 0.52, 0.12);
    const stickGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.44, 5);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xe2b796, roughness: 0.72 });

    const spawnActor = (x: number, z: number, mode: 'cheer' | 'stroll', idx: number) => {
      const g = new THREE.Group();
      const sMat = new THREE.MeshStandardMaterial({
        color: shirtColors[idx % shirtColors.length],
        roughness: 0.75,
      });
      const pMat = new THREE.MeshStandardMaterial({
        color: pantsColors[idx % pantsColors.length],
        roughness: 0.85,
      });
      const torso = new THREE.Mesh(torsoGeo, sMat);
      torso.position.y = 1.02;
      g.add(torso);
      const legs = new THREE.Mesh(legGeo, pMat);
      legs.position.y = 0.34;
      g.add(legs);
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 1.54;
      g.add(head);
      const leftArm = new THREE.Mesh(armGeo, sMat);
      leftArm.position.set(-0.3, 1.1, 0);
      g.add(leftArm);
      const rightArm = new THREE.Mesh(armGeo, sMat);
      rightArm.position.set(0.3, 1.1, 0);
      g.add(rightArm);

      let stick: THREE.Mesh | undefined;
      if (mode === 'cheer' && idx % 2 === 0) {
        stick = new THREE.Mesh(
          stickGeo,
          new THREE.MeshBasicMaterial({ color: stickColors[idx % stickColors.length] }),
        );
        stick.position.set(0, 0.4, 0.05);
        rightArm.add(stick);
      }

      g.position.set(x, 0.12, z);
      if (mode === 'cheer') g.rotation.y = Math.atan2(STAGE_X - x, STAGE_Z - z);
      this.eventOnlyGroup.add(g);
      this.crowd.push({
        group: g,
        leftArm,
        rightArm,
        stick,
        baseX: x,
        baseZ: z,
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
        spawnActor(px, pz, 'cheer', 62 + si * 3 + q);
        const last = this.crowd[this.crowd.length - 1];
        if (last) last.group.rotation.y = Math.atan2(s.x - px, s.z - pz);
      }
    });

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

    this.drawStageScreen(23.5, false, false, 0);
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
    // Immediate grand eruption burst right above KL Football Field!
    this.spawnFieldBurst(CX, 54, CZ + 2, 0xfde047, 130);
    this.spawnFieldBurst(CX - 20, 48, CZ + 6, 0xf43f5e, 110);
    this.spawnFieldBurst(CX + 20, 50, CZ + 6, 0x38bdf8, 110);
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

    // Vibrant animated concert gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, w, h);
    if (isMidnightWindow) {
      grad.addColorStop(0, '#7c2d12');
      grad.addColorStop(0.5, '#be123c');
      grad.addColorStop(1, '#3b0764');
    } else {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, '#312e81');
      grad.addColorStop(1, '#701a75');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Animated equalizer bars at bottom
    const barCount = 24;
    for (let i = 0; i < barCount; i++) {
      const amp = 16 + Math.abs(Math.sin(this.elapsed * 5.2 + i * 0.55)) * 48;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(56,189,248,0.55)' : 'rgba(250,204,21,0.55)';
      ctx.fillRect(16 + i * 20, h - amp, 12, amp);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (isMidnightWindow) {
      ctx.fillStyle = '#fde047';
      ctx.font = '900 50px system-ui, sans-serif';
      ctx.fillText('WELCOME TO 2027!', w / 2, 92);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText(`★  LIVE: ${this.singerName}  ★`, w / 2, 150);
    } else if (isFinalCountdown) {
      ctx.fillStyle = '#fde047';
      ctx.font = '900 108px system-ui, sans-serif';
      ctx.fillText(String(Math.max(1, countdownSec)), w / 2, 110);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('COUNTDOWN TO 2027', w / 2, 178);
    } else {
      const { hhmmss } = formatClock(timeHour);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(`LIVE ON STAGE: ${this.singerName}`, w / 2, 48);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 64px monospace';
      ctx.fillText(hhmmss, w / 2, 118);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('KL COUNTDOWN 2027 · TILL 2:00 AM', w / 2, 178);
    }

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
    const active = NyeCountdownEvent.isEventActiveHour(normH);
    const isMidnightHour = normH >= 0 && normH < 2.0;

    let justHitMidnight = false;
    if (this.prevHour >= 23.0 && normH < 2.0) {
      justHitMidnight = true;
      this.triggerMidnightShowcase(sound, allowAudio, camPos);
    }
    this.prevHour = normH;

    if (this.showcaseTimer > 0) this.showcaseTimer = Math.max(0, this.showcaseTimer - safeDt);

    // Always keep stage, stalls, singer, band, lights & crowd visible so KL Football Field is never empty!
    // Bumper-to-bumper jam cars kick in during the evening countdown (19:00..02:00) or showcase.
    this.eventOnlyGroup.visible = true;
    this.jamCarsGroup.visible = active || this.showcaseTimer > 0;

    // Floodlights turn crisp warm bright at dusk/night or during event
    const floodColor = active || nightFactor > 0.25 ? 0xfef3c7 : 0xdbeafe;
    for (const fm of this.floodMats) fm.color.setHex(floodColor);

    const { hhmmss, s } = formatClock(normH);
    const secsToMidnight = normH >= 19.0 ? Math.max(0, Math.round((24 - normH) * 3600)) : 0;
    const isFinalCountdown = normH >= 23.98 && normH < 24 && secsToMidnight <= 10 && secsToMidnight >= 1;
    const distToPlayer = Math.hypot(playerX - CX, playerZ - CZ);
    const audioGain = Math.max(0, Math.min(1, 1 - distToPlayer / 135));

    // Animate fairy bulbs softly
    const pulse = 0.85 + Math.sin(this.elapsed * 4.5) * 0.15;
    this.fairyMat.color.setRGB(1 * pulse, 0.86 * pulse, 0.28 * pulse);

    // Animate sweeping spotlights
    for (let i = 0; i < this.spotBeams.length; i++) {
      this.spotBeams[i].rotation.z = Math.sin(this.elapsed * (1.2 + i * 0.25) + i) * 0.55;
    }

    // Animate invited singer + band members dancing to the music!
    const b = this.elapsed * 5.2;
    this.singerGroup.position.y = 1.56 + Math.abs(Math.sin(b)) * 0.18;
    this.singerGroup.rotation.y = Math.sin(b * 0.5) * 0.35;
    this.singerArmR.rotation.x = -0.8 + Math.sin(b * 1.1) * 0.35;
    this.guitaristGroup.position.y = 1.56 + Math.abs(Math.sin(b + 1.1)) * 0.1;
    this.guitaristGroup.rotation.y = 0.2 + Math.sin(b * 0.45) * 0.28;
    this.djGroup.position.y = 1.56 + Math.abs(Math.sin(b * 1.5)) * 0.12;

    // Animate cheering crowd & strolling bazaar NPCs (walking in and out!)
    for (const a of this.crowd) {
      if (a.mode === 'cheer') {
        const j = Math.max(0, Math.sin(this.elapsed * a.speed + a.phase));
        a.group.position.y = 0.12 + j * (isMidnightHour || this.showcaseTimer > 0 ? 0.52 : 0.24);
        a.rightArm.rotation.x = -2.2 + Math.sin(this.elapsed * a.speed * 1.4 + a.phase) * 0.55;
        a.leftArm.rotation.x = -1.9 + Math.cos(this.elapsed * a.speed * 1.1 + a.phase) * 0.5;
      } else {
        const idx = a.pathIdx ?? 0;
        const target = STROLL_WAYPOINTS[idx];
        const dx = target[0] - a.group.position.x;
        const dz = target[1] - a.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.1) {
          const step = a.pathDir ?? 1;
          a.pathIdx = (idx + step + STROLL_WAYPOINTS.length) % STROLL_WAYPOINTS.length;
        } else {
          const move = Math.min(d, a.speed * safeDt);
          a.group.position.x += (dx / d) * move;
          a.group.position.z += (dz / d) * move;
          a.group.rotation.y = Math.atan2(dx, dz);
          const swing = Math.sin(this.elapsed * 6.5 + a.phase) * 0.45;
          a.leftArm.rotation.x = swing;
          a.rightArm.rotation.x = -swing;
        }
      }
    }

    // Refresh stage LED canvas ~4 Hz (super fast!)
    if (this.elapsed - this.lastScreenDraw > 0.24) {
      this.lastScreenDraw = this.elapsed;
      this.drawStageScreen(normH, isMidnightHour || this.showcaseTimer > 0, isFinalCountdown, secsToMidnight);
    }

    // Live concert music pulse & final 10-second countdown beeps
    this.beatTimer += safeDt;
    if (this.beatTimer >= 0.46) {
      this.beatTimer -= 0.46;
      if (allowAudio && sound && audioGain > 0.04) {
        sound.playNyeConcertBeat(audioGain, isMidnightHour || this.showcaseTimer > 0, this.beatStep++);
      }
    }
    if (isFinalCountdown && secsToMidnight !== this.lastCountdownSec) {
      this.lastCountdownSec = secsToMidnight;
      if (allowAudio && sound) sound.playCountdownBeep(false, Math.max(0.35, audioGain));
    } else if (!isFinalCountdown && this.lastCountdownSec !== -1 && isMidnightHour) {
      this.lastCountdownSec = -1;
      if (allowAudio && sound) sound.playCountdownBeep(true, Math.max(0.45, audioGain));
    }

    // Firework sky banner "Welcome to 2027" (glows during 00:00..02:00 or manual showcase!)
    const showBanner = isMidnightHour || this.showcaseTimer > 0;
    const targetOpacity = showBanner ? 0.94 + Math.sin(this.elapsed * 5) * 0.06 : 0;
    this.skyTextMat.opacity += (targetOpacity - this.skyTextMat.opacity) * Math.min(1, safeDt * 2.5);
    this.skyTextMesh.visible = this.skyTextMat.opacity > 0.02;
    if (this.skyTextMesh.visible) {
      // Billboard toward camera so readable from KL Football Field AND My Property Plot!
      this.skyTextMesh.lookAt(camPos.x, this.skyTextMesh.position.y, camPos.z);
    }

    // Launch rhythmic fireworks over KL Football Field at midnight (00:00..02:00) or during showcase
    if (showBanner) {
      this.fireworkTimer += safeDt;
      const rate = this.showcaseTimer > 0 ? 0.42 : 1.05;
      if (this.fireworkTimer >= rate) {
        this.fireworkTimer = 0;
        const palette = [0xfde047, 0xf43f5e, 0x38bdf8, 0xa855f7, 0x4ade80, 0xf97316];
        const bx = CX + (Math.random() - 0.5) * 52;
        const by = 40 + Math.random() * 24;
        const bz = CZ + (Math.random() - 0.5) * 38;
        this.spawnFieldBurst(
          bx,
          by,
          bz,
          palette[Math.floor(Math.random() * palette.length)],
          this.showcaseTimer > 0 ? 95 : 70,
        );
        if (allowAudio && sound && audioGain > 0.08 && Math.random() < 0.7) {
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
    const countdownLabel = isMidnightHour || this.showcaseTimer > 0
      ? 'WELCOME TO 2027!'
      : active
        ? isFinalCountdown
          ? `COUNTDOWN: ${secsToMidnight}s`
          : `T-${String(Math.floor(secsToMidnight / 3600)).padStart(2, '0')}:${String(Math.floor((secsToMidnight % 3600) / 60)).padStart(2, '0')}:${String(s).padStart(2, '0')}`
        : 'FESTIVAL LIVE · FIREWORKS 12 AM';

    return {
      justHitMidnight,
      hud: {
        active: true,
        isMidnight: isMidnightHour || this.showcaseTimer > 0,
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
