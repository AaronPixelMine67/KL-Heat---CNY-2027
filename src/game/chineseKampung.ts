import * as THREE from 'three';
import { optimizeVehicleMeshCount } from './cityOptimizer';
import { buildVehicleModel } from './models';
import type { VehicleType } from './types';

export interface KampungSolidBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

export interface ChineseKampungBuildResult {
  group: THREE.Group;
  solidBoxes: KampungSolidBox[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  /** Update gentle swaying of overhead red lantern strings & warm evening glow pulse. */
  update: (time: number, nightFactor: number) => void;
}

const VILLAGE_HALF_W = 54;
const VILLAGE_HALF_D = 54;
const MAIN_ROAD_W = 6.8;
const CROSS_ROAD_W = 5.6;

type PastelVariant = 'mint' | 'cream' | 'blue' | 'yellow';

interface HouseSpec {
  id: number;
  cx: number;
  cz: number;
  /** Facing direction: 0 = south (+Z toward main lane), PI = north (-Z toward main lane) */
  facing: 0 | typeof Math.PI;
  pastel: PastelVariant;
  roof: 'zinc' | 'terracotta';
  elevated: boolean;
  carSide: -1 | 1;
  carType: VehicleType;
  carColor: number;
  coupletPair: [string, string, string];
  houseNumber: string;
}

const HOUSE_SPECS: HouseSpec[] = [
  // North row (facing south +Z onto main village road z = 0)
  {
    id: 0, cx: -34, cz: -28, facing: 0,
    pastel: 'mint', roof: 'zinc', elevated: true, carSide: -1,
    carType: 'myvi', carColor: 0x1d4ed8,
    coupletPair: ['迎春接福', '四季平安', '恭喜发财'],
    houseNumber: 'NO. 8',
  },
  {
    id: 1, cx: -14.5, cz: -28, facing: 0,
    pastel: 'cream', roof: 'terracotta', elevated: false, carSide: 1,
    carType: 'saga', carColor: 0xe2e8f0,
    coupletPair: ['万事如意', '合家平安', '新年快乐'],
    houseNumber: 'NO. 12',
  },
  {
    id: 2, cx: 14.5, cz: -28, facing: 0,
    pastel: 'yellow', roof: 'zinc', elevated: true, carSide: -1,
    carType: 'axia', carColor: 0xdc2626,
    coupletPair: ['步步高升', '吉星高照', '迎春接福'],
    houseNumber: 'NO. 16',
  },
  {
    id: 3, cx: 34, cz: -28, facing: 0,
    pastel: 'blue', roof: 'terracotta', elevated: false, carSide: 1,
    carType: 'sedan', carColor: 0x94a3b8,
    coupletPair: ['财源广进', '出入平安', '新春大吉'],
    houseNumber: 'NO. 18',
  },
  // South row (facing north -Z onto main village road z = 0)
  {
    id: 4, cx: -34, cz: 28, facing: Math.PI,
    pastel: 'yellow', roof: 'terracotta', elevated: false, carSide: 1,
    carType: 'saga', carColor: 0x991b1b,
    coupletPair: ['春回大地', '福满人间', '马到成功'],
    houseNumber: 'NO. 7',
  },
  {
    id: 5, cx: -14.5, cz: 28, facing: Math.PI,
    pastel: 'blue', roof: 'zinc', elevated: true, carSide: -1,
    carType: 'myvi', carColor: 0xf8fafc,
    coupletPair: ['吉祥如意', '笑口常开', '恭喜发财'],
    houseNumber: 'NO. 11',
  },
  {
    id: 6, cx: 14.5, cz: 28, facing: Math.PI,
    pastel: 'mint', roof: 'terracotta', elevated: false, carSide: 1,
    carType: 'sedan', carColor: 0x1e293b,
    coupletPair: ['鸿运当头', '花开富贵', '心想事成'],
    houseNumber: 'NO. 15',
  },
  {
    id: 7, cx: 34, cz: 28, facing: Math.PI,
    pastel: 'cream', roof: 'zinc', elevated: true, carSide: -1,
    carType: 'axia', carColor: 0xd97706,
    coupletPair: ['岁岁平安', '年年有余', '合家欢乐'],
    houseNumber: 'NO. 19',
  },
];

const PASTEL_PALETTES: Record<PastelVariant, { timber: string; timberDark: string; brick: string; brickHex: number; trim: number }> = {
  mint: { timber: '#a3c8b2', timberDark: '#7da890', brick: '#dde3d9', brickHex: 0xcbd5c8, trim: 0x3b4d44 },
  cream: { timber: '#ece0c7', timberDark: '#cfc0a3', brick: '#dfd4c1', brickHex: 0xd6cab6, trim: 0x5d4332 },
  blue: { timber: '#9fc0d4', timberDark: '#7ba0b7', brick: '#d7dfe6', brickHex: 0xcbd4dd, trim: 0x2c4254 },
  yellow: { timber: '#eedb9a', timberDark: '#d0bc76', brick: '#e3dbc5', brickHex: 0xd7cfb8, trim: 0x624a2b },
};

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
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function createVillageRoadTex(horizontal: boolean): THREE.CanvasTexture {
  return makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#383b40';
    ctx.fillRect(0, 0, w, h);

    // Subtle weathered asphalt patches & tire wear tracks
    const rng = mulberry32(horizontal ? 881 : 997);
    for (let i = 0; i < 650; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const shade = 44 + Math.floor(rng() * 34);
      ctx.fillStyle = `rgba(${shade},${shade + 2},${shade + 4},0.35)`;
      ctx.fillRect(px, py, 3 + rng() * 14, 2 + rng() * 6);
    }

    // Dusty tropical earth shoulder stain along edges
    const gradTop = ctx.createLinearGradient(0, 0, 0, 26);
    gradTop.addColorStop(0, 'rgba(130, 96, 62, 0.72)');
    gradTop.addColorStop(1, 'rgba(130, 96, 62, 0)');
    ctx.fillStyle = gradTop;
    ctx.fillRect(0, 0, w, 26);

    const gradBot = ctx.createLinearGradient(0, h, 0, h - 26);
    gradBot.addColorStop(0, 'rgba(130, 96, 62, 0.72)');
    gradBot.addColorStop(1, 'rgba(130, 96, 62, 0)');
    ctx.fillStyle = gradBot;
    ctx.fillRect(0, h - 26, w, 26);

    // Tire wear strips
    ctx.fillStyle = 'rgba(20, 22, 26, 0.25)';
    ctx.fillRect(0, h * 0.22, w, 24);
    ctx.fillRect(0, h * 0.68, w, 24);

    // Faded yellow-white center dashed line
    ctx.fillStyle = 'rgba(235, 206, 118, 0.78)';
    for (let x = 16; x < w; x += 64) {
      ctx.fillRect(x, h * 0.5 - 3, 34, 6);
    }
  }, 6, 1);
}

function createVillageGrassTex(): THREE.CanvasTexture {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4a6b38';
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(4242);
    for (let i = 0; i < 900; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const g = 88 + Math.floor(rng() * 44);
      const r = 56 + Math.floor(rng() * 34);
      ctx.fillStyle = `rgba(${r},${g},${36 + Math.floor(rng() * 20)},0.45)`;
      ctx.fillRect(px, py, 2 + rng() * 6, 2 + rng() * 6);
    }
    // Subtle red-earth dirt specks
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = 'rgba(138, 96, 62, 0.22)';
      ctx.fillRect(rng() * w, rng() * h, 4 + rng() * 12, 3 + rng() * 10);
    }
  }, 9, 9);
}

function createPastelHalfBrickTimberTex(pastel: PastelVariant): THREE.CanvasTexture {
  const p = PASTEL_PALETTES[pastel];
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    // Upper half: horizontal weathered timber planks in faded pastel
    ctx.fillStyle = p.timber;
    ctx.fillRect(0, 0, w, h * 0.58);
    const plankH = 14;
    for (let y = 0; y < h * 0.58; y += plankH) {
      ctx.fillStyle = (Math.floor(y / plankH) % 2 === 0) ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, w, plankH);
      ctx.fillStyle = p.timberDark;
      ctx.fillRect(0, y + plankH - 2, w, 2);
    }

    // Subtle tropical dampness / weathering streaks near lower edge
    const weather = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.58);
    weather.addColorStop(0, 'rgba(70,60,42,0)');
    weather.addColorStop(1, 'rgba(70,60,42,0.18)');
    ctx.fillStyle = weather;
    ctx.fillRect(0, h * 0.42, w, h * 0.16);

    // Concrete horizontal waist band
    ctx.fillStyle = '#c8c3b8';
    ctx.fillRect(0, h * 0.57, w, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, h * 0.57 + 10, w, 3);

    // Lower half: painted brick/plaster dado wall
    ctx.fillStyle = p.brick;
    ctx.fillRect(0, h * 0.61, w, h * 0.39);
    const rowH = 16;
    for (let row = 0; row < 7; row++) {
      const y = h * 0.61 + row * rowH;
      ctx.fillStyle = 'rgba(90, 82, 70, 0.18)';
      ctx.fillRect(0, y, w, 1.5);
      const offset = (row % 2) * 18;
      for (let x = -offset; x < w; x += 36) {
        ctx.fillRect(x, y, 1.5, rowH);
      }
    }

    // Ground splash stain along bottom
    const dirt = ctx.createLinearGradient(0, h * 0.85, 0, h);
    dirt.addColorStop(0, 'rgba(72, 62, 48, 0)');
    dirt.addColorStop(1, 'rgba(72, 62, 48, 0.36)');
    ctx.fillStyle = dirt;
    ctx.fillRect(0, h * 0.85, w, h * 0.15);
  }, 2, 1);
}

function createCorrugatedZincTex(): THREE.CanvasTexture {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8b939a';
    ctx.fillRect(0, 0, w, h);
    // Vertical corrugated ribs
    for (let x = 0; x < w; x += 12) {
      const g = ctx.createLinearGradient(x, 0, x + 12, 0);
      g.addColorStop(0, '#6a727a');
      g.addColorStop(0.35, '#a9b1b8');
      g.addColorStop(0.7, '#7c848c');
      g.addColorStop(1, '#5a6269');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 12, h);
    }
    // Weathered rust & tropical patina patches
    const rng = mulberry32(2027);
    for (let i = 0; i < 36; i++) {
      const px = rng() * w;
      const py = rng() * h;
      ctx.fillStyle = rng() > 0.35 ? 'rgba(138, 72, 42, 0.24)' : 'rgba(62, 74, 54, 0.2)';
      ctx.fillRect(px, py, 6 + rng() * 18, 12 + rng() * 44);
    }
    // Sheet horizontal seam
    ctx.fillStyle = 'rgba(40, 44, 48, 0.45)';
    ctx.fillRect(0, h * 0.48, w, 3);
  }, 2, 1);
}

function createTerracottaRoofTex(): THREE.CanvasTexture {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8e402b';
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(3141);
    const tileW = 24;
    const tileH = 22;
    for (let row = 0; row < h / tileH + 1; row++) {
      for (let col = 0; col < w / tileW + 1; col++) {
        const x = col * tileW + (row % 2) * (tileW * 0.5);
        const y = row * tileH;
        const r = 132 + Math.floor((rng() - 0.5) * 42);
        const g = 60 + Math.floor((rng() - 0.5) * 24);
        const b = 40 + Math.floor((rng() - 0.5) * 16);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, y, tileW - 1.5, tileH - 2);
        // Rounded shadow trough under scalloped tile
        ctx.fillStyle = 'rgba(35, 16, 10, 0.35)';
        ctx.fillRect(x, y + tileH - 4, tileW, 4);
        ctx.fillStyle = 'rgba(255, 195, 155, 0.14)';
        ctx.fillRect(x + 2, y + 2, tileW - 5, 3);
      }
    }
    // Weathered mossy patches
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = 'rgba(56, 72, 42, 0.2)';
      ctx.fillRect(rng() * w, rng() * h, 14 + rng() * 24, 10 + rng() * 20);
    }
  }, 2, 1);
}

function createLouveredWindowTex(): THREE.CanvasTexture {
  return makeCanvasTex(192, 192, (ctx, w, h) => {
    // Dark warm interior backing
    ctx.fillStyle = '#1b1614';
    ctx.fillRect(0, 0, w, h);
    // Warm sunset interior glow peeking faintly between louvers
    ctx.fillStyle = 'rgba(255, 185, 95, 0.28)';
    ctx.fillRect(18, 18, w - 36, h - 36);

    // Outer dark teak timber window frame
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(w * 0.5 - 5, 0, 10, h);

    // Horizontal dark wooden louver slats on both shutters
    for (let side = 0; side < 2; side++) {
      const sx = side === 0 ? 16 : w * 0.5 + 8;
      const sw = w * 0.5 - 24;
      for (let y = 18; y < h - 16; y += 11) {
        ctx.fillStyle = '#4f301e';
        ctx.fillRect(sx, y, sw, 6);
        ctx.fillStyle = '#2c190e';
        ctx.fillRect(sx, y + 6, sw, 2.5);
      }
    }

    // Decorative Malaysian metal security grille (bunga besi) overlay in pale gold/cream
    ctx.strokeStyle = '#d6d2c4';
    ctx.lineWidth = 3;
    for (let x = 28; x < w - 16; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 14);
      ctx.lineTo(x, h - 14);
      ctx.stroke();
    }
    for (let y = 34; y < h - 14; y += 36) {
      ctx.beginPath();
      ctx.moveTo(14, y);
      ctx.lineTo(w - 14, y);
      ctx.stroke();
    }
    // Diamond scrollwork motifs in center of grille
    ctx.strokeStyle = '#b9ab86';
    ctx.lineWidth = 2.5;
    for (const cy of [h * 0.32, h * 0.68]) {
      for (const cx of [w * 0.28, w * 0.72]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 14);
        ctx.lineTo(cx + 14, cy);
        ctx.lineTo(cx, cy + 14);
        ctx.lineTo(cx - 14, cy);
        ctx.closePath();
        ctx.stroke();
      }
    }
  });
}

function createChainLinkTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#6c7774';
    ctx.lineWidth = 3;
    const step = 16;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i, h);
      ctx.lineTo(i + h, 0);
      ctx.stroke();
    }
  }, 4, 1);
}

function createPorchTileTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    // Classic retro Malaysian Kampung terracotta/cream mosaic tiles
    ctx.fillStyle = '#d7cab3';
    ctx.fillRect(0, 0, w, h);
    const sz = 32;
    for (let y = 0; y < h; y += sz) {
      for (let x = 0; x < w; x += sz) {
        const alt = ((x / sz) + (y / sz)) % 2 === 0;
        ctx.fillStyle = alt ? '#e1d4bc' : '#b7896b';
        ctx.fillRect(x + 1, y + 1, sz - 2, sz - 2);
      }
    }
  }, 3, 2);
}

function createCoupletTex(text: string, vertical: boolean): THREE.CanvasTexture {
  return makeCanvasTex(vertical ? 64 : 256, vertical ? 256 : 64, (ctx, w, h) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (vertical) {
      ctx.font = 'bold 40px "Noto Serif SC", "Microsoft YaHei", serif';
      const chars = Array.from(text);
      const step = (h - 28) / chars.length;
      chars.forEach((ch, idx) => {
        ctx.fillText(ch, w / 2, 14 + step * (idx + 0.5));
      });
    } else {
      ctx.font = 'bold 34px "Noto Serif SC", "Microsoft YaHei", serif';
      ctx.fillText(text, w / 2, h / 2 + 2);
    }
  });
}

function createUpsideDownFuTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    // Red diamond background rotated 45°
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-40, -40, 80, 80);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.strokeRect(-36, -36, 72, 72);
    // Rotate 135° so the 福 character is upside-down (倒福 = 福到了!)
    ctx.rotate(Math.PI * 0.75);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 54px "Noto Serif SC", "Microsoft YaHei", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('福', 0, 2);
    ctx.restore();
  });
}

function createGateBannerTex(numText: string): THREE.CanvasTexture {
  return makeCanvasTex(512, 96, (ctx, w, h) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 36px "Noto Serif SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`新年快乐 · 恭喜发财  ${numText}`, w / 2, h / 2 + 2);
  });
}

function createArchSignTex(): THREE.CanvasTexture {
  return makeCanvasTex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#881313';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 42px "Noto Serif SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('华人新村 · 恭喜发财', w / 2, 48);
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('CHINESE KAMPUNG (CNY EDITION)', w / 2, 92);
  });
}

function createTableclothTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c81e1e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 50, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 8, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createPalmFrondTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Central woody rib
    ctx.fillStyle = '#4e7a34';
    ctx.fillRect(w / 2 - 3, 8, 6, h - 16);
    // Feathery arching coconut palm leaflets
    for (let y = 16; y < h - 14; y += 11) {
      const t = (y - 16) / (h - 30);
      const span = Math.sin(t * Math.PI * 0.92 + 0.12) * 56;
      const g = 104 + Math.floor((1 - t) * 32);
      ctx.strokeStyle = `rgb(${44 + Math.floor(t * 18)}, ${g}, 34)`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.quadraticCurveTo(w / 2 - span * 0.55, y - 5, w / 2 - span, y + 10);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.quadraticCurveTo(w / 2 + span * 0.55, y - 5, w / 2 + span, y + 10);
      ctx.stroke();
    }
  });
}

function createBananaLeafTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Broad juicy tropical banana leaf blade with slight wind splits
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#2d6e2a');
    grad.addColorStop(0.5, '#5da241');
    grad.addColorStop(1, '#2d6e2a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(w / 2, 12);
    ctx.quadraticCurveTo(w - 8, h * 0.35, w - 12, h * 0.65);
    ctx.quadraticCurveTo(w - 20, h - 16, w / 2, h - 8);
    ctx.quadraticCurveTo(20, h - 16, 12, h * 0.65);
    ctx.quadraticCurveTo(8, h * 0.35, w / 2, 12);
    ctx.fill();

    // Pale central midrib
    ctx.strokeStyle = '#92c967';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 16);
    ctx.lineTo(w / 2, h - 10);
    ctx.stroke();

    // Subtle lateral leaf veins
    ctx.strokeStyle = 'rgba(40, 82, 28, 0.32)';
    ctx.lineWidth = 1.5;
    for (let y = 34; y < h - 22; y += 16) {
      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.lineTo(18, y + 8);
      ctx.moveTo(w / 2, y);
      ctx.lineTo(w - 18, y + 8);
      ctx.stroke();
    }
  });
}

function createLanternGlowTex(): THREE.CanvasTexture {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(255, 215, 130, 0.85)');
    grad.addColorStop(0.28, 'rgba(255, 92, 48, 0.48)');
    grad.addColorStop(0.65, 'rgba(220, 38, 38, 0.14)');
    grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = grad;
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

/**
 * Builds the complete traditional Malaysian "Chinese Kampung (CNY Edition)" district
 * at local origin (0, 0, 0), spanning [-54..+54, -54..+54].
 */
export function buildChineseKampung(): ChineseKampungBuildResult {
  const group = new THREE.Group();
  group.name = 'ChineseKampungCNY';
  const solidBoxes: KampungSolidBox[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const rng = mulberry32(20270206);

  // --- Shared procedural PBR textures & materials ---
  const grassTex = createVillageGrassTex();
  const roadTexH = createVillageRoadTex(true);
  const roadTexV = createVillageRoadTex(false);
  const zincTex = createCorrugatedZincTex();
  const terraTex = createTerracottaRoofTex();
  const winTex = createLouveredWindowTex();
  const chainTex = createChainLinkTex();
  const porchTex = createPorchTileTex();
  const fuTex = createUpsideDownFuTex();
  const archTex = createArchSignTex();
  const clothTex = createTableclothTex();
  const palmFrondTex = createPalmFrondTex();
  const bananaLeafTex = createBananaLeafTex();
  const glowTex = createLanternGlowTex();

  const wallMats: Record<PastelVariant, THREE.MeshStandardMaterial> = {
    mint: new THREE.MeshStandardMaterial({ map: createPastelHalfBrickTimberTex('mint'), roughness: 0.88, metalness: 0.02 }),
    cream: new THREE.MeshStandardMaterial({ map: createPastelHalfBrickTimberTex('cream'), roughness: 0.88, metalness: 0.02 }),
    blue: new THREE.MeshStandardMaterial({ map: createPastelHalfBrickTimberTex('blue'), roughness: 0.88, metalness: 0.02 }),
    yellow: new THREE.MeshStandardMaterial({ map: createPastelHalfBrickTimberTex('yellow'), roughness: 0.88, metalness: 0.02 }),
  };

  const brickLowMats: Record<PastelVariant, THREE.MeshStandardMaterial> = {
    mint: new THREE.MeshStandardMaterial({ color: PASTEL_PALETTES.mint.brickHex, roughness: 0.9, metalness: 0.02 }),
    cream: new THREE.MeshStandardMaterial({ color: PASTEL_PALETTES.cream.brickHex, roughness: 0.9, metalness: 0.02 }),
    blue: new THREE.MeshStandardMaterial({ color: PASTEL_PALETTES.blue.brickHex, roughness: 0.9, metalness: 0.02 }),
    yellow: new THREE.MeshStandardMaterial({ color: PASTEL_PALETTES.yellow.brickHex, roughness: 0.9, metalness: 0.02 }),
  };

  const trimMats: Record<PastelVariant, THREE.MeshStandardMaterial> = {
    mint: new THREE.MeshStandardMaterial({ color: PASTEL_PALETTES.mint.trim, roughness: 0.78, metalness: 0.06 }),
    cream: new THREE.MeshStandardMaterial({ color: PASTEL_PALETTES.cream.trim, roughness: 0.78, metalness: 0.06 }),
    blue: new THREE.MeshStandardMaterial({ color: PASTEL_PALETTES.blue.trim, roughness: 0.78, metalness: 0.06 }),
    yellow: new THREE.MeshStandardMaterial({ color: PASTEL_PALETTES.yellow.trim, roughness: 0.78, metalness: 0.06 }),
  };

  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1 });
  const roadMatH = new THREE.MeshStandardMaterial({ map: roadTexH, roughness: 0.88, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: -2 });
  const roadMatV = new THREE.MeshStandardMaterial({ map: roadTexV, roughness: 0.88, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: -2 });
  const interMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.9, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: -2 });
  const drainMat = new THREE.MeshStandardMaterial({ color: 0x6c6e6b, roughness: 0.92, metalness: 0.02 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xaba79d, roughness: 0.88, metalness: 0.03 });
  const zincMat = new THREE.MeshStandardMaterial({ map: zincTex, roughness: 0.48, metalness: 0.62, side: THREE.DoubleSide });
  const terraMat = new THREE.MeshStandardMaterial({ map: terraTex, roughness: 0.84, metalness: 0.06, side: THREE.DoubleSide });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x45281a, roughness: 0.82, metalness: 0.04 });
  const woodDoorMat = new THREE.MeshStandardMaterial({ color: 0x562f1b, roughness: 0.7, metalness: 0.06 });
  const winMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.65, metalness: 0.14 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x374147, roughness: 0.55, metalness: 0.68 });
  const gateMetalMat = new THREE.MeshStandardMaterial({ color: 0x2a4d3f, roughness: 0.45, metalness: 0.58 });
  const chainMat = new THREE.MeshStandardMaterial({ map: chainTex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.5 });
  const porchFloorMat = new THREE.MeshStandardMaterial({ map: porchTex, roughness: 0.74, metalness: 0.05 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x55524c, roughness: 0.9, metalness: 0.08 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x161618 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.25, metalness: 0.05 });
  const redPaintMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55, metalness: 0.08 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.28, metalness: 0.82 });
  const terracottaPotMat = new THREE.MeshStandardMaterial({ color: 0xa34d2c, roughness: 0.72, metalness: 0.04 });
  const fuMat = new THREE.MeshStandardMaterial({ map: fuTex, transparent: true, alphaTest: 0.3, roughness: 0.55 });
  const clothMat = new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.82 });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.25, metalness: 0.05 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.85 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x2f6a34, roughness: 0.9 });
  const bougMat = new THREE.MeshStandardMaterial({ color: 0xc92a6a, roughness: 0.75 });
  const kumquatLeafMat = new THREE.MeshStandardMaterial({ color: 0x276228, roughness: 0.65 });

  // Emissive festive red paper lantern + warm porch bulb materials (driven live by day/night cycle!)
  const lanternBodyMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xff3b18,
    emissiveIntensity: 1.45,
    roughness: 0.52,
    metalness: 0.02,
  });
  const porchBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff5cc,
    emissive: 0xffbe55,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  emissiveMaterials.push(lanternBodyMat, porchBulbMat);

  const lanternGlowMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // --- Ground pad, narrow two-lane village road & concrete longkang drains ---
  const basePad = new THREE.Mesh(new THREE.PlaneGeometry(VILLAGE_HALF_W * 2, VILLAGE_HALF_D * 2), grassMat);
  basePad.rotation.x = -Math.PI / 2;
  basePad.position.set(0, 0.04, 0);
  group.add(basePad);

  // Main narrow E-W village lane (z = 0, full width 108m connecting x = 420 & x = 540 roads)
  const mainLane = new THREE.Mesh(new THREE.PlaneGeometry(VILLAGE_HALF_W * 2 + 12, MAIN_ROAD_W), roadMatH);
  mainLane.rotation.x = -Math.PI / 2;
  mainLane.position.set(0, 0.06, 0);
  group.add(mainLane);

  // Narrow N-S cross-lane (x = 0, connecting z = 60 & z = 180 roads)
  const crossLane = new THREE.Mesh(new THREE.PlaneGeometry(CROSS_ROAD_W, VILLAGE_HALF_D * 2 + 12), roadMatV);
  crossLane.rotation.x = -Math.PI / 2;
  crossLane.position.set(0, 0.062, 0);
  group.add(crossLane);

  const centerPatch = new THREE.Mesh(new THREE.PlaneGeometry(CROSS_ROAD_W + 0.6, MAIN_ROAD_W + 0.6), interMat);
  centerPatch.rotation.x = -Math.PI / 2;
  centerPatch.position.set(0, 0.066, 0);
  group.add(centerPatch);

  // Side concrete drainage channels (longkang) lining the narrow village lane
  for (const sz of [-1, 1]) {
    const zDrain = sz * (MAIN_ROAD_W * 0.5 + 0.55);
    addBox(group, 46, 0.14, 0.65, drainMat, -28, 0.07, zDrain);
    addBox(group, 46, 0.14, 0.65, drainMat, 28, 0.07, zDrain);
  }

  // Track instance positions for batched high-count props
  const lanternPositions: Array<{ x: number; y: number; z: number; scale: number; isPorch?: boolean }> = [];
  const bulbPositions: Array<{ x: number; y: number; z: number }> = [];
  const chairMatrices: THREE.Matrix4[] = [];
  const kumquatMatrices: THREE.Matrix4[] = [];
  const scrapMatrices: THREE.Matrix4[] = [];
  const palmSpecs: Array<{ x: number; z: number; h: number; leanX: number; leanZ: number }> = [];
  const bananaSpecs: Array<{ x: number; z: number; scale: number }> = [];

  const tmpObj = new THREE.Object3D();

  // --- Helper: push solid collision box transformed from house local space to village space ---
  const addHouseSolid = (
    spec: HouseSpec,
    lx0: number,
    lx1: number,
    lz0: number,
    lz1: number,
    maxY: number,
  ) => {
    const s = spec.facing === 0 ? 1 : -1;
    const xA = spec.cx + lx0 * s;
    const xB = spec.cx + lx1 * s;
    const zA = spec.cz + lz0 * s;
    const zB = spec.cz + lz1 * s;
    solidBoxes.push({
      minX: Math.min(xA, xB),
      maxX: Math.max(xA, xB),
      minZ: Math.min(zA, zB),
      maxZ: Math.max(zA, zB),
      maxY,
    });
  };

  // --- Build each of the 8 Kampung Baru houses ---
  const coupletCache = new Map<string, THREE.MeshStandardMaterial>();
  const getCoupletMat = (text: string, vertical: boolean) => {
    const key = `${vertical ? 'v' : 'h'}_${text}`;
    let m = coupletCache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ map: createCoupletTex(text, vertical), roughness: 0.55 });
      coupletCache.set(key, m);
    }
    return m;
  };

  // Shared house-local coordinate convention:
  // House faces local +Z toward the main village street.
  // Lot width = 18m (local x: -9..+9), lot depth = 25m (back at local z = -12.5, front fence at z = +16.5..18.5).
  // Road center is at local z = +28.
  for (const spec of HOUSE_SPECS) {
    const hGroup = new THREE.Group();
    hGroup.position.set(spec.cx, 0, spec.cz);
    hGroup.rotation.y = spec.facing;
    group.add(hGroup);

    const wMat = wallMats[spec.pastel];
    const bMat = brickLowMats[spec.pastel];
    const tMat = trimMats[spec.pastel];
    const rMat = spec.roof === 'zinc' ? zincMat : terraMat;
    const baseY = spec.elevated ? 0.55 : 0.14;
    const wallH = 3.1;
    const houseW = 9.2;
    const houseD = 8.4;
    const houseZ = -2.4; // back = -6.6, front wall = +1.8
    const houseX = spec.carSide === -1 ? 1.8 : -1.8; // shift opposite the carport!
    const porchD = 3.4;
    const porchFrontZ = houseZ + houseD * 0.5 + porchD; // +5.2

    // Concrete lot driveway + side apron
    const carX = spec.carSide === -1 ? -5.6 : 5.6;
    addBox(hGroup, 4.9, 0.08, 17.5, concreteMat, carX, 0.05, 8.2);
    // Walk path from gate to porch steps
    addBox(hGroup, 2.2, 0.08, 11.4, concreteMat, houseX, 0.05, 11.2);

    // Elevated or ground-level concrete plinth foundation + front steps
    addBox(hGroup, houseW + 0.5, baseY + 0.06, houseD + 0.4, concreteMat, houseX, baseY * 0.5, houseZ);
    addBox(hGroup, houseW + 0.4, baseY + 0.06, porchD + 0.3, porchFloorMat, houseX, baseY * 0.5, houseZ + houseD * 0.5 + porchD * 0.5);

    if (spec.elevated) {
      for (let s = 0; s < 3; s++) {
        addBox(
          hGroup,
          2.6,
          0.18,
          0.42,
          concreteMat,
          houseX,
          0.09 + s * 0.16,
          porchFrontZ + 1.05 - s * 0.36,
        );
      }
      // Subtle under-plinth ventilation vents along sides
      for (let vx = -3; vx <= 3; vx += 2) {
        addBox(hGroup, 0.65, 0.24, 0.16, woodDarkMat, houseX + vx, baseY * 0.5, houseZ + houseD * 0.5 + 0.14);
      }
    }

    // Main single-story half-brick & horizontal timber house body
    addBox(hGroup, houseW, wallH, houseD, wMat, houseX, baseY + wallH * 0.5, houseZ);
    // Solid house collision box
    addHouseSolid(
      spec,
      houseX - houseW * 0.5,
      houseX + houseW * 0.5,
      houseZ - houseD * 0.5,
      houseZ + houseD * 0.5,
      baseY + wallH + 2.0,
    );

    // Corner timber trim posts
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addBox(hGroup, 0.22, wallH + 0.1, 0.22, tMat, houseX + sx * (houseW * 0.5 + 0.02), baseY + wallH * 0.5, houseZ + sz * (houseD * 0.5 + 0.02));
      }
    }

    // Front dark wooden door + frame
    const doorZ = houseZ + houseD * 0.5 + 0.06;
    addBox(hGroup, 1.48, 2.28, 0.12, woodDarkMat, houseX, baseY + 1.14, doorZ);
    addBox(hGroup, 1.24, 2.16, 0.09, woodDoorMat, houseX, baseY + 1.08, doorZ + 0.04);

    // Upside-down Fu (福) diamond plaque on front door!
    const fuMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), fuMat);
    fuMesh.position.set(houseX, baseY + 1.48, doorZ + 0.1);
    hGroup.add(fuMesh);

    // Gold-on-red Spring Festival couplets (Chunlian) flanking front door + horizontal scroll!
    const [leftTxt, rightTxt, topTxt] = spec.coupletPair;
    const leftScroll = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.62), getCoupletMat(leftTxt, true));
    leftScroll.position.set(houseX - 0.94, baseY + 1.25, doorZ + 0.06);
    hGroup.add(leftScroll);
    const rightScroll = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.62), getCoupletMat(rightTxt, true));
    rightScroll.position.set(houseX + 0.94, baseY + 1.25, doorZ + 0.06);
    hGroup.add(rightScroll);
    const topScroll = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.34), getCoupletMat(topTxt, false));
    topScroll.position.set(houseX, baseY + 2.48, doorZ + 0.06);
    hGroup.add(topScroll);

    // Dark wooden louvered windows with decorative metal security grilles
    for (const wx of [-2.9, 2.9]) {
      const winMesh = addBox(hGroup, 1.9, 1.38, 0.12, winMat, houseX + wx, baseY + 1.62, doorZ);
      winMesh.name = 'louver_win';
      // Timber sill & rain hood awning
      addBox(hGroup, 2.08, 0.1, 0.24, woodDarkMat, houseX + wx, baseY + 0.92, doorZ + 0.08);
      addBox(hGroup, 2.15, 0.08, 0.45, rMat, houseX + wx, baseY + 2.38, doorZ + 0.16, 0.28, 0, 0);
    }
    // Side louvered windows
    for (const sx of [-1, 1]) {
      for (const wz of [houseZ - 1.8, houseZ + 1.6]) {
        addBox(hGroup, 0.12, 1.28, 1.6, winMat, houseX + sx * (houseW * 0.5 + 0.05), baseY + 1.62, wz);
      }
    }

    // Pitched Malaysian roof (corrugated zinc OR weathered terracotta clay tiles)
    const eaveY = baseY + wallH;
    const ridgeH = 2.05;
    const roofW = houseW + 1.4;
    const roofSpan = houseD + 1.6;
    const slopeLen = Math.hypot(roofSpan * 0.5, ridgeH) + 0.25;
    const slopeAng = Math.atan2(ridgeH, roofSpan * 0.5);

    // Back roof slope
    addBox(hGroup, roofW, 0.14, slopeLen, rMat, houseX, eaveY + ridgeH * 0.5, houseZ - roofSpan * 0.25, -slopeAng, 0, 0);
    // Front roof slope (extends smoothly down slightly past porch fascia!)
    addBox(hGroup, roofW, 0.14, slopeLen, rMat, houseX, eaveY + ridgeH * 0.5, houseZ + roofSpan * 0.25, slopeAng, 0, 0);
    // Ridge cap beam
    addBox(hGroup, roofW + 0.1, 0.18, 0.34, spec.roof === 'zinc' ? steelMat : terracottaPotMat, houseX, eaveY + ridgeH + 0.04, houseZ);

    // Triangular timber gable walls (left & right ends) with horizontal louver vent
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-houseD * 0.5, 0);
    gableShape.lineTo(houseD * 0.5, 0);
    gableShape.lineTo(0, ridgeH);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.22, bevelEnabled: false });
    gableGeo.rotateY(Math.PI / 2);
    for (const sx of [-1, 1]) {
      const gMesh = new THREE.Mesh(gableGeo, wMat);
      gMesh.position.set(houseX + sx * (houseW * 0.5 - 0.11) - 0.11 * (sx === 1 ? 0 : 0), eaveY, houseZ);
      hGroup.add(gMesh);
      // Ventilation slat near apex
      addBox(hGroup, 0.28, 0.44, 1.35, woodDarkMat, houseX + sx * (houseW * 0.5), eaveY + 0.92, houseZ);
    }

    // Wide front porch (veranda) sloped zinc/terracotta awning roof + columns + low balustrade
    const porchEaveY = baseY + 2.55;
    addBox(hGroup, houseW + 0.9, 0.11, porchD + 0.7, rMat, houseX, baseY + 2.86, houseZ + houseD * 0.5 + porchD * 0.5 + 0.15, 0.18, 0, 0);
    // Decorative fascia board across porch front
    addBox(hGroup, houseW + 0.95, 0.22, 0.09, tMat, houseX, porchEaveY, porchFrontZ + 0.42);
    // 4 Porch columns (painted brick bases + slender timber posts)
    for (const cxOff of [-4.2, -1.6, 1.6, 4.2]) {
      addBox(hGroup, 0.34, 0.92, 0.34, bMat, houseX + cxOff, baseY + 0.46, porchFrontZ);
      addBox(hGroup, 0.15, 1.72, 0.15, tMat, houseX + cxOff, baseY + 1.78, porchFrontZ);
    }
    // Low porch half-walls flanking entrance opening
    addBox(hGroup, 2.5, 0.74, 0.2, bMat, houseX - 2.9, baseY + 0.37, porchFrontZ);
    addBox(hGroup, 2.5, 0.74, 0.2, bMat, houseX + 2.9, baseY + 0.37, porchFrontZ);
    addBox(hGroup, 2.58, 0.09, 0.28, concreteMat, houseX - 2.9, baseY + 0.78, porchFrontZ);
    addBox(hGroup, 2.58, 0.09, 0.28, concreteMat, houseX + 2.9, baseY + 0.78, porchFrontZ);

    // Warm hanging porch light bulb (world coords pushed for halo instancing)
    const porchWorld = new THREE.Vector3(houseX, baseY + 2.45, porchFrontZ - 1.15);
    const bulbWorld = porchWorld.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spec.facing).add(new THREE.Vector3(spec.cx, 0, spec.cz));
    addBox(hGroup, 0.04, 0.38, 0.04, wireMat, porchWorld.x, baseY + 2.66, porchWorld.z);
    const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), porchBulbMat);
    bulbMesh.position.set(porchWorld.x, porchWorld.y, porchWorld.z);
    hGroup.add(bulbMesh);
    bulbPositions.push({ x: bulbWorld.x, y: bulbWorld.y, z: bulbWorld.z });

    // Strings of glowing red paper lanterns draped across EVERY front porch!
    for (let li = 0; li < 5; li++) {
      const lx = houseX - 3.6 + li * 1.8;
      const sag = Math.sin((li / 4) * Math.PI) * 0.22;
      const lv = new THREE.Vector3(lx, porchEaveY - 0.32 - sag, porchFrontZ + 0.42);
      lv.applyAxisAngle(new THREE.Vector3(0, 1, 0), spec.facing);
      lanternPositions.push({
        x: spec.cx + lv.x,
        y: lv.y,
        z: spec.cz + lv.z,
        scale: 0.92,
        isPorch: true,
      });
    }

    // Reunion Dinner (团圆饭) round dining table & red plastic chairs on the front veranda!
    const tblX = houseX + (spec.carSide === -1 ? 2.45 : -2.45);
    const tblZ = porchFrontZ - 1.45;
    const tblTopY = baseY + 0.78;
    const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.07, 14), clothMat);
    tblTop.position.set(tblX, tblTopY, tblZ);
    hGroup.add(tblTop);
    // Table tablecloth skirt & pedestal leg
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.82, 0.34, 14, 1, true), clothMat);
    skirt.position.set(tblX, tblTopY - 0.19, tblZ);
    hGroup.add(skirt);
    const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.74, 8), steelMat);
    tblLeg.position.set(tblX, baseY + 0.37, tblZ);
    hGroup.add(tblLeg);
    // Steamboat hotpot + porcelain dishes on reunion dinner table!
    const hotpot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.12, 10), potMat);
    hotpot.position.set(tblX, tblTopY + 0.09, tblZ);
    hGroup.add(hotpot);
    for (let di = 0; di < 5; di++) {
      const ang = (di / 5) * Math.PI * 2;
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.035, 8), dishMat);
      dish.position.set(tblX + Math.cos(ang) * 0.42, tblTopY + 0.055, tblZ + Math.sin(ang) * 0.42);
      hGroup.add(dish);
    }
    // 4 Red plastic chairs arranged around the reunion table
    for (let ci = 0; ci < 4; ci++) {
      const ang = (ci / 4) * Math.PI * 2 + 0.38;
      const chLocal = new THREE.Vector3(tblX + Math.cos(ang) * 1.05, baseY, tblZ + Math.sin(ang) * 1.05);
      chLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), spec.facing);
      tmpObj.position.set(spec.cx + chLocal.x, chLocal.y, spec.cz + chLocal.z);
      tmpObj.rotation.set(0, spec.facing + Math.atan2(-Math.cos(ang), -Math.sin(ang)), 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      chairMatrices.push(tmpObj.matrix.clone());
    }

    // Covered corrugated-zinc carport beside every house
    const cpW = 4.6;
    const cpD = 7.4;
    const cpZ = 2.8;
    const cpRoofY = 2.65;
    addBox(hGroup, cpW + 0.4, 0.09, cpD + 0.5, zincMat, carX, cpRoofY, cpZ, 0.1, 0, 0);
    for (const px of [-cpW * 0.46, cpW * 0.46]) {
      for (const pz of [cpZ - cpD * 0.44, cpZ + cpD * 0.44]) {
        addBox(hGroup, 0.11, cpRoofY, 0.11, steelMat, carX + px, cpRoofY * 0.5, pz);
      }
    }

    // Parked Malaysian hatchback / sedan inside the covered carport!
    const carRig = buildVehicleModel(spec.carType, spec.carColor);
    optimizeVehicleMeshCount(carRig.group, undefined, true);
    carRig.group.position.set(carX, 0.09, cpZ + 0.25);
    carRig.group.rotation.y = 0; // parked nose-out ready to drive!
    hGroup.add(carRig.group);

    // Potted kumquat / lime trees (年桔) flanking the porch steps AND front gate!
    const potCoords: Array<[number, number]> = [
      [houseX - 1.55, porchFrontZ + 0.85],
      [houseX + 1.55, porchFrontZ + 0.85],
      [houseX - 1.65, 16.4],
      [houseX + 1.65, 16.4],
    ];
    for (const [px, pz] of potCoords) {
      const pot = new THREE.Mesh(
        new THREE.LatheGeometry([
          new THREE.Vector2(0.0, 0),
          new THREE.Vector2(0.24, 0),
          new THREE.Vector2(0.32, 0.46),
          new THREE.Vector2(0.36, 0.52),
          new THREE.Vector2(0.29, 0.52),
        ], 8),
        terracottaPotMat,
      );
      pot.position.set(px, 0.04, pz);
      hGroup.add(pot);
      addBox(hGroup, 0.09, 0.72, 0.09, woodDarkMat, px, 0.74, pz);
      const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), kumquatLeafMat);
      canopy.position.set(px, 1.18, pz);
      hGroup.add(canopy);
      const canopyTop = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), kumquatLeafMat);
      canopyTop.position.set(px + 0.1, 1.52, pz - 0.05);
      hGroup.add(canopyTop);

      // Tiny bright golden-orange kumquats clustered on the foliage!
      for (let ki = 0; ki < 7; ki++) {
        const ka = rng() * Math.PI * 2;
        const ke = (rng() - 0.3) * 0.65;
        const kr = 0.36 + rng() * 0.12;
        const kv = new THREE.Vector3(
          px + Math.cos(ka) * kr,
          1.22 + ke * 0.52,
          pz + Math.sin(ka) * kr,
        );
        kv.applyAxisAngle(new THREE.Vector3(0, 1, 0), spec.facing);
        tmpObj.position.set(spec.cx + kv.x, kv.y, spec.cz + kv.z);
        tmpObj.rotation.set(0, 0, 0);
        const ks = 0.8 + rng() * 0.45;
        tmpObj.scale.set(ks, ks, ks);
        tmpObj.updateMatrix();
        kumquatMatrices.push(tmpObj.matrix.clone());
      }
    }

    // Low painted brick + chain-link perimeter fence + open front double gate with red CNY banner!
    const fZ = 17.5;
    const fHalfW = 8.9;
    // Left & right fence segments flanking the wide driveway/entrance gate
    // Back fence (solid low wall)
    addBox(hGroup, fHalfW * 2, 1.25, 0.24, bMat, 0, 0.625, -10.2);
    addBox(hGroup, fHalfW * 2 + 0.12, 0.1, 0.3, concreteMat, 0, 1.28, -10.2);

    // Side chain-link fences on low brick curbs
    for (const sx of [-1, 1]) {
      const fx = sx * fHalfW;
      addBox(hGroup, 0.22, 0.48, 27.6, bMat, fx, 0.24, 3.6);
      const chainSide = new THREE.Mesh(new THREE.PlaneGeometry(27.6, 0.85), chainMat);
      chainSide.position.set(fx, 0.92, 3.6);
      chainSide.rotation.y = Math.PI / 2;
      hGroup.add(chainSide);
      for (let pz = -9.5; pz <= 17; pz += 4.4) {
        addBox(hGroup, 0.08, 1.38, 0.08, gateMetalMat, fx, 0.69, pz);
      }
    }

    // Front perimeter wall: brick base + chain-link mesh + pillars framing open gate (carSide has driveway gap!)
    const gateMin = Math.min(carX - 2.35, houseX - 1.3);
    const gateMax = Math.max(carX + 2.35, houseX + 1.3);
    // Use one generous double-gate bay centered on the driveway/walkway
    const gCenter = (gateMin + gateMax) * 0.5;
    const gHalfSpan = Math.min(3.5, Math.max(2.65, (gateMax - gateMin) * 0.4));
    const gLeft = Math.max(-fHalfW + 0.8, gCenter - gHalfSpan);
    const gRight = Math.min(fHalfW - 0.8, gCenter + gHalfSpan);

    // Left front fence section
    const leftLen = gLeft - (-fHalfW);
    if (leftLen > 0.3) {
      addBox(hGroup, leftLen, 0.85, 0.24, bMat, -fHalfW + leftLen * 0.5, 0.425, fZ);
      addBox(hGroup, leftLen + 0.08, 0.09, 0.3, concreteMat, -fHalfW + leftLen * 0.5, 0.88, fZ);
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(leftLen, 0.58), chainMat);
      cl.position.set(-fHalfW + leftLen * 0.5, 1.2, fZ);
      hGroup.add(cl);
      addHouseSolid(spec, -fHalfW, gLeft, fZ - 0.25, fZ + 0.25, 1.6);
    }
    // Right front fence section
    const rightLen = fHalfW - gRight;
    if (rightLen > 0.3) {
      addBox(hGroup, rightLen, 0.85, 0.24, bMat, gRight + rightLen * 0.5, 0.425, fZ);
      addBox(hGroup, rightLen + 0.08, 0.09, 0.3, concreteMat, gRight + rightLen * 0.5, 0.88, fZ);
      const cr = new THREE.Mesh(new THREE.PlaneGeometry(rightLen, 0.58), chainMat);
      cr.position.set(gRight + rightLen * 0.5, 1.2, fZ);
      hGroup.add(cr);
      addHouseSolid(spec, gRight, fHalfW, fZ - 0.25, fZ + 0.25, 1.6);
    }

    // Two painted brick gate pillars + swung-open double metal gates + red CNY banner overhead!
    for (const gx of [gLeft, gRight]) {
      addBox(hGroup, 0.55, 2.25, 0.55, bMat, gx, 1.125, fZ);
      addBox(hGroup, 0.68, 0.14, 0.68, concreteMat, gx, 2.3, fZ);
      // Small pillar top lamp
      const pl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), porchBulbMat);
      pl.position.set(gx, 2.48, fZ);
      hGroup.add(pl);
    }
    // Swung-open metal gate leaves
    const leafW = Math.min(2.2, (gRight - gLeft) * 0.44);
    addBox(hGroup, leafW, 1.4, 0.08, gateMetalMat, gLeft + 0.25, 0.78, fZ - leafW * 0.48, 0, Math.PI * 0.42, 0);
    addBox(hGroup, leafW, 1.4, 0.08, gateMetalMat, gRight - 0.25, 0.78, fZ - leafW * 0.48, 0, -Math.PI * 0.42, 0);

    // Overhead steel lintel & festive crimson CNY banner spanning across the front gate!
    const bannerW = gRight - gLeft + 0.1;
    addBox(hGroup, bannerW, 0.09, 0.1, steelMat, (gLeft + gRight) * 0.5, 2.68, fZ);
    const bMatTex = new THREE.MeshStandardMaterial({
      map: createGateBannerTex(spec.houseNumber),
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(bannerW - 0.2, 0.62), bMatTex);
    bannerMesh.position.set((gLeft + gRight) * 0.5, 2.36, fZ + 0.22);
    hGroup.add(bannerMesh);
    const bannerBack = new THREE.Mesh(new THREE.PlaneGeometry(bannerW - 0.2, 0.62), bMatTex);
    bannerBack.position.set((gLeft + gRight) * 0.5, 2.36, fZ - 0.22);
    bannerBack.rotation.y = Math.PI;
    hGroup.add(bannerBack);

    // Tropical backyard bougainvillea hedge bushes by the fence corners
    for (const bx of [-6.8, 6.8]) {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), bushMat);
      bush.position.set(bx, 0.65, 16.3);
      bush.scale.set(1.2, 0.85, 0.8);
      hGroup.add(bush);
      const flower = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), bougMat);
      flower.position.set(bx + (rng() - 0.5) * 0.6, 1.05, 16.5);
      hGroup.add(flower);
    }

    // Scattered red firecracker paper scraps heaped outside the gate & spilling onto the village road!
    const gateWorld = new THREE.Vector3((gLeft + gRight) * 0.5, 0, fZ + 4.2);
    gateWorld.applyAxisAngle(new THREE.Vector3(0, 1, 0), spec.facing);
    const scrapOriginX = spec.cx + gateWorld.x;
    const scrapOriginZ = spec.cz + gateWorld.z;
    for (let si = 0; si < 56; si++) {
      const rDist = Math.pow(rng(), 0.72) * 5.2;
      const rAng = rng() * Math.PI * 2;
      tmpObj.position.set(
        scrapOriginX + Math.cos(rAng) * rDist * 1.15,
        0.072 + rng() * 0.012,
        scrapOriginZ + Math.sin(rAng) * rDist * 0.8,
      );
      tmpObj.rotation.set(-Math.PI / 2, 0, rng() * Math.PI * 2);
      tmpObj.scale.set(0.65 + rng() * 1.35, 0.55 + rng() * 1.15, 1);
      tmpObj.updateMatrix();
      scrapMatrices.push(tmpObj.matrix.clone());
    }

    // Backyard tropical banana & palm groves framing every house
    bananaSpecs.push(
      { x: spec.cx + (rng() - 0.5) * 4, z: spec.cz + (spec.facing === 0 ? -15 : 15), scale: 0.9 + rng() * 0.35 },
      { x: spec.cx + (spec.carSide * 7.2), z: spec.cz + (spec.facing === 0 ? -12 : 12), scale: 0.8 + rng() * 0.3 },
    );
    if (spec.id % 2 === 0) {
      palmSpecs.push({
        x: spec.cx + (spec.carSide === -1 ? 7.8 : -7.8),
        z: spec.cz + (spec.facing === 0 ? -16.5 : 16.5),
        h: 9.5 + rng() * 3.8,
        leanX: (rng() - 0.5) * 1.6,
        leanZ: (rng() - 0.5) * 1.4,
      });
    }
  }

  // --- Perimeter lush tropical palm & banana tree belt around village edges ---
  for (let px = -46; px <= 46; px += 15) {
    if (Math.abs(px) < 8) continue; // keep north/south village road entries open!
    palmSpecs.push(
      { x: px + (rng() - 0.5) * 4, z: -48 + (rng() - 0.5) * 3, h: 10.5 + rng() * 4.2, leanX: (rng() - 0.5) * 1.8, leanZ: 0.8 + rng() * 0.8 },
      { x: px + (rng() - 0.5) * 4, z: 48 + (rng() - 0.5) * 3, h: 10.5 + rng() * 4.2, leanX: (rng() - 0.5) * 1.8, leanZ: -0.8 - rng() * 0.8 },
    );
    bananaSpecs.push(
      { x: px + 6, z: -47, scale: 1.0 + rng() * 0.3 },
      { x: px - 6, z: 47, scale: 1.0 + rng() * 0.3 },
    );
  }
  for (let pz = -36; pz <= 36; pz += 18) {
    if (Math.abs(pz) < 12) continue;
    palmSpecs.push(
      { x: -49 + (rng() - 0.5) * 2.5, z: pz + (rng() - 0.5) * 3, h: 10 + rng() * 3.5, leanX: 1.1, leanZ: (rng() - 0.5) * 1.5 },
      { x: 49 + (rng() - 0.5) * 2.5, z: pz + (rng() - 0.5) * 3, h: 10 + rng() * 3.5, leanX: -1.1, leanZ: (rng() - 0.5) * 1.5 },
    );
    bananaSpecs.push(
      { x: -47, z: pz + 5, scale: 0.95 + rng() * 0.25 },
      { x: 47, z: pz - 5, scale: 0.95 + rng() * 0.25 },
    );
  }

  // --- Traditional Kampung Baru Welcome Archways (牌楼) at West & East road entrances ---
  const archSignMat = new THREE.MeshStandardMaterial({ map: archTex, roughness: 0.45, side: THREE.DoubleSide });
  for (const ax of [-47.5, 47.5]) {
    const aGroup = new THREE.Group();
    aGroup.position.set(ax, 0, 0);
    aGroup.rotation.y = Math.PI / 2;
    group.add(aGroup);

    for (const sx of [-4.6, 4.6]) {
      // Concrete plinth + crimson pillar
      addBox(aGroup, 0.95, 1.1, 0.95, concreteMat, sx, 0.55, 0);
      addBox(aGroup, 0.58, 5.4, 0.58, redPaintMat, sx, 3.8, 0);
      addBox(aGroup, 0.72, 0.22, 0.72, goldMat, sx, 1.22, 0);
      // Solid pillar collision box
      solidBoxes.push({
        minX: ax - 0.55,
        maxX: ax + 0.55,
        minZ: sx - 0.55,
        maxZ: sx + 0.55,
        maxY: 6.5,
      });
    }
    // Crossbeam + signboard + curved terracotta tiled eave roof
    addBox(aGroup, 10.6, 0.42, 0.55, redPaintMat, 0, 6.25, 0);
    addBox(aGroup, 10.8, 0.14, 0.72, goldMat, 0, 6.52, 0);
    const signF = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.8), archSignMat);
    signF.position.set(0, 5.65, 0.36);
    aGroup.add(signF);
    const signB = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.8), archSignMat);
    signB.position.set(0, 5.65, -0.36);
    signB.rotation.y = Math.PI;
    aGroup.add(signB);
    addBox(aGroup, 11.4, 0.22, 2.2, terraMat, 0, 7.05, 0.65, 0.34, 0, 0);
    addBox(aGroup, 11.4, 0.22, 2.2, terraMat, 0, 7.05, -0.65, -0.34, 0, 0);
    addBox(aGroup, 11.8, 0.26, 0.36, goldMat, 0, 7.52, 0);

    // Pair of big gateway red lanterns!
    lanternPositions.push(
      { x: ax, y: 4.55, z: -3.2, scale: 1.5 },
      { x: ax, y: 4.55, z: 3.2, scale: 1.5 },
    );
  }

  // --- Utility Poles, Overhead Sagging Power Wires & Street-Spanning Red Lantern Strings ---
  const poleXs = [-42, -26, -10, 10, 26, 42];
  const wireZOffsets = [-4.95, 4.95];

  for (const pzSide of wireZOffsets) {
    for (let i = 0; i < poleXs.length; i++) {
      const px = poleXs[i];
      // Tapered concrete/timber Malaysian TNB utility pole
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 6), poleMat);
      pole.position.set(px, 3.8, pzSide);
      group.add(pole);
      // Cross-arm & 3 white ceramic insulators
      addBox(group, 0.16, 0.16, 1.85, steelMat, px, 7.05, pzSide);
      for (const iz of [-0.72, 0, 0.72]) {
        const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 6), ceramicMat);
        ins.position.set(px, 7.2, pzSide + iz);
        group.add(ins);
      }
      // Overhead sagging catenary utility wires connecting adjacent poles
      if (i < poleXs.length - 1) {
        const nx = poleXs[i + 1];
        for (const iz of [-0.72, 0, 0.72]) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(px, 7.24, pzSide + iz),
            new THREE.Vector3((px + nx) * 0.5, 6.52 - Math.abs(iz) * 0.12, pzSide + iz),
            new THREE.Vector3(nx, 7.24, pzSide + iz),
          ]);
          const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.025, 4, false), wireMat);
          group.add(wire);
        }
      }
    }
  }

  // Crisscrossing strings of glowing red paper lanterns draped high across the narrow village road!
  for (let i = 0; i < poleXs.length; i++) {
    const px = poleXs[i];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 5.85, -4.95),
      new THREE.Vector3(px, 5.05, 0),
      new THREE.Vector3(px, 5.85, 4.95),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.024, 4, false), wireMat));
    for (let li = 1; li <= 7; li++) {
      const pt = curve.getPoint(li / 8);
      lanternPositions.push({ x: pt.x, y: pt.y - 0.34, z: pt.z, scale: 1.08 });
    }
  }
  // Diagonal festive lantern garlands between center poles
  const diagPairs: Array<[number, number, number, number]> = [
    [-26, -4.95, -10, 4.95],
    [-10, -4.95, -26, 4.95],
    [10, -4.95, 26, 4.95],
    [26, -4.95, 10, 4.95],
  ];
  for (const [x0, z0, x1, z1] of diagPairs) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, 5.75, z0),
      new THREE.Vector3((x0 + x1) * 0.5, 4.95, (z0 + z1) * 0.5),
      new THREE.Vector3(x1, 5.75, z1),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.02, 4, false), wireMat));
    for (let li = 1; li <= 5; li++) {
      const pt = curve.getPoint(li / 6);
      lanternPositions.push({ x: pt.x, y: pt.y - 0.32, z: pt.z, scale: 0.96 });
    }
  }

  // --- InstancedMesh: Glowing Red Paper Lanterns + Gold Caps/Tassels + Warm Glow Halos ---
  const lanternBodyGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0, -0.26),
    new THREE.Vector2(0.11, -0.24),
    new THREE.Vector2(0.24, -0.14),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.11, 0.24),
    new THREE.Vector2(0.0, 0.26),
  ], 10);
  const lanternCapGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.06, 8);
  const lanternTasselGeo = new THREE.ConeGeometry(0.045, 0.22, 6);

  const lCount = lanternPositions.length;
  const lanternBodyInst = new THREE.InstancedMesh(lanternBodyGeo, lanternBodyMat, lCount);
  const lanternCapInst = new THREE.InstancedMesh(lanternCapGeo, goldMat, lCount * 2);
  const lanternTasselInst = new THREE.InstancedMesh(lanternTasselGeo, goldMat, lCount);
  const totalGlowPts = lCount + bulbPositions.length;
  const lanternGlowInst = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    lanternGlowMat,
    totalGlowPts * 2,
  );
  lanternGlowInst.frustumCulled = false;

  const baseLanternMatrices: THREE.Matrix4[] = [];
  for (let i = 0; i < lCount; i++) {
    const lp = lanternPositions[i];
    tmpObj.position.set(lp.x, lp.y, lp.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(lp.scale, lp.scale, lp.scale);
    tmpObj.updateMatrix();
    baseLanternMatrices.push(tmpObj.matrix.clone());
    lanternBodyInst.setMatrixAt(i, tmpObj.matrix);

    // Top & bottom gold caps
    tmpObj.position.set(lp.x, lp.y + 0.24 * lp.scale, lp.z);
    tmpObj.updateMatrix();
    lanternCapInst.setMatrixAt(i * 2, tmpObj.matrix);
    tmpObj.position.set(lp.x, lp.y - 0.24 * lp.scale, lp.z);
    tmpObj.updateMatrix();
    lanternCapInst.setMatrixAt(i * 2 + 1, tmpObj.matrix);

    // Hanging gold tassel
    tmpObj.position.set(lp.x, lp.y - 0.36 * lp.scale, lp.z);
    tmpObj.rotation.set(Math.PI, 0, 0);
    tmpObj.updateMatrix();
    lanternTasselInst.setMatrixAt(i, tmpObj.matrix);

    // Crossed warm additive glow halo planes (visible from all 360° angles)
    tmpObj.position.set(lp.x, lp.y, lp.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(lp.scale, lp.scale, lp.scale);
    tmpObj.updateMatrix();
    lanternGlowInst.setMatrixAt(i * 2, tmpObj.matrix);
    tmpObj.rotation.set(0, Math.PI / 2, 0);
    tmpObj.updateMatrix();
    lanternGlowInst.setMatrixAt(i * 2 + 1, tmpObj.matrix);
  }
  for (let i = 0; i < bulbPositions.length; i++) {
    const bp = bulbPositions[i];
    const baseIdx = (lCount + i) * 2;
    tmpObj.position.set(bp.x, bp.y, bp.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1.25, 1.25, 1.25);
    tmpObj.updateMatrix();
    lanternGlowInst.setMatrixAt(baseIdx, tmpObj.matrix);
    tmpObj.rotation.set(0, Math.PI / 2, 0);
    tmpObj.updateMatrix();
    lanternGlowInst.setMatrixAt(baseIdx + 1, tmpObj.matrix);
  }
  lanternBodyInst.computeBoundingSphere();
  lanternCapInst.computeBoundingSphere();
  lanternTasselInst.computeBoundingSphere();
  group.add(lanternBodyInst, lanternCapInst, lanternTasselInst, lanternGlowInst);

  // --- InstancedMesh: Iconic Red Plastic Reunion Dinner Chairs ---
  const chairMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.04 });
  const chairSeatGeo = new THREE.BoxGeometry(0.42, 0.05, 0.42);
  const chairBackGeo = new THREE.BoxGeometry(0.42, 0.4, 0.05);
  const chairLegGeo = new THREE.CylinderGeometry(0.025, 0.02, 0.44, 5);
  const chairCount = chairMatrices.length;
  const seatInst = new THREE.InstancedMesh(chairSeatGeo, chairMat, chairCount);
  const backInst = new THREE.InstancedMesh(chairBackGeo, chairMat, chairCount);
  const legInst = new THREE.InstancedMesh(chairLegGeo, chairMat, chairCount * 4);
  const mLocal = new THREE.Matrix4();
  const mLeg = new THREE.Matrix4();
  for (let i = 0; i < chairCount; i++) {
    const base = chairMatrices[i];
    mLocal.makeTranslation(0, 0.44, 0);
    seatInst.setMatrixAt(i, mLeg.multiplyMatrices(base, mLocal));
    mLocal.makeTranslation(0, 0.65, -0.19);
    backInst.setMatrixAt(i, mLeg.multiplyMatrices(base, mLocal));
    const legs: Array<[number, number]> = [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]];
    legs.forEach(([lx, lz], li) => {
      mLocal.makeTranslation(lx, 0.22, lz);
      legInst.setMatrixAt(i * 4 + li, mLeg.multiplyMatrices(base, mLocal));
    });
  }
  seatInst.computeBoundingSphere();
  backInst.computeBoundingSphere();
  legInst.computeBoundingSphere();
  group.add(seatInst, backInst, legInst);

  // --- InstancedMesh: Tiny Golden-Orange Kumquat Fruits ---
  const kumquatMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.04 });
  const kumquatInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 6, 6), kumquatMat, kumquatMatrices.length);
  kumquatMatrices.forEach((m, i) => kumquatInst.setMatrixAt(i, m));
  kumquatInst.computeBoundingSphere();
  group.add(kumquatInst);

  // --- InstancedMesh: Scattered Red Firecracker Paper Scraps Outside Every Gate ---
  const scrapMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const scrapInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.26, 0.11), scrapMat, scrapMatrices.length);
  const scrapPalette = [0xdc2626, 0xef4444, 0xf87171, 0xb91c1c, 0xfca5a5];
  const col = new THREE.Color();
  scrapMatrices.forEach((m, i) => {
    scrapInst.setMatrixAt(i, m);
    col.setHex(scrapPalette[Math.floor(rng() * scrapPalette.length)]);
    scrapInst.setColorAt(i, col);
  });
  if (scrapInst.instanceColor) scrapInst.instanceColor.needsUpdate = true;
  scrapInst.computeBoundingSphere();
  group.add(scrapInst);

  // --- InstancedMesh: Lush Tropical Coconut Palms & Banana Trees ---
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x7a654f, roughness: 0.92 });
  const palmFrondMat = new THREE.MeshStandardMaterial({
    map: palmFrondTex,
    transparent: true,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  const bananaStemMat = new THREE.MeshStandardMaterial({ color: 0x5c8a41, roughness: 0.78 });
  const bananaLeafMat = new THREE.MeshStandardMaterial({
    map: bananaLeafTex,
    transparent: true,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.65,
  });
  const bananaFlowerMat = new THREE.MeshStandardMaterial({ color: 0x7c1d3d, roughness: 0.6 });

  const frondsPerPalm = 8;
  const palmFrondGeo = new THREE.PlaneGeometry(1.75, 4.4, 1, 3);
  // Arch the palm frond gracefully downward
  const pPos = palmFrondGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const y = pPos.getY(i) + 2.2;
    const t = y / 4.4;
    pPos.setY(i, y);
    pPos.setZ(i, t * t * 1.15);
  }
  palmFrondGeo.computeVertexNormals();
  const palmFrondInst = new THREE.InstancedMesh(palmFrondGeo, palmFrondMat, palmSpecs.length * frondsPerPalm);
  let pfIdx = 0;

  for (const p of palmSpecs) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(p.x, 0, p.z),
      new THREE.Vector3(p.x + p.leanX * 0.45, p.h * 0.52, p.z + p.leanZ * 0.45),
      new THREE.Vector3(p.x + p.leanX, p.h, p.z + p.leanZ),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.24, 6, false), palmTrunkMat);
    group.add(trunk);

    const topX = p.x + p.leanX;
    const topZ = p.z + p.leanZ;
    for (let fi = 0; fi < frondsPerPalm; fi++) {
      const yaw = (fi / frondsPerPalm) * Math.PI * 2 + rng() * 0.25;
      tmpObj.position.set(topX, p.h - 0.15, topZ);
      tmpObj.rotation.set(0, yaw, 0);
      tmpObj.rotateX(0.95 + (fi % 2) * 0.34);
      const fs = 0.85 + rng() * 0.32;
      tmpObj.scale.set(fs, fs, fs);
      tmpObj.updateMatrix();
      palmFrondInst.setMatrixAt(pfIdx++, tmpObj.matrix);
    }
  }
  palmFrondInst.computeBoundingSphere();
  group.add(palmFrondInst);

  // Banana tree clumps (pokok pisang)
  const leavesPerBanana = 6;
  const bananaLeafGeo = new THREE.PlaneGeometry(1.15, 3.0, 1, 3);
  const bPos = bananaLeafGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const y = bPos.getY(i) + 1.5;
    const t = y / 3.0;
    bPos.setY(i, y);
    bPos.setZ(i, t * t * 0.92);
  }
  bananaLeafGeo.computeVertexNormals();
  const bananaStemInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.22, 2.7, 6), bananaStemMat, bananaSpecs.length);
  const bananaLeafInst = new THREE.InstancedMesh(bananaLeafGeo, bananaLeafMat, bananaSpecs.length * leavesPerBanana);
  const bananaFlowerInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.14, 0.45, 6), bananaFlowerMat, bananaSpecs.length);
  let blIdx = 0;
  bananaSpecs.forEach((b, bi) => {
    tmpObj.position.set(b.x, 1.35 * b.scale, b.z);
    tmpObj.rotation.set(0, rng() * Math.PI * 2, 0);
    tmpObj.scale.set(b.scale, b.scale, b.scale);
    tmpObj.updateMatrix();
    bananaStemInst.setMatrixAt(bi, tmpObj.matrix);

    tmpObj.position.set(b.x + 0.36 * b.scale, 2.1 * b.scale, b.z);
    tmpObj.rotation.set(Math.PI, 0, 0);
    tmpObj.updateMatrix();
    bananaFlowerInst.setMatrixAt(bi, tmpObj.matrix);

    for (let li = 0; li < leavesPerBanana; li++) {
      const yaw = (li / leavesPerBanana) * Math.PI * 2 + rng() * 0.35;
      tmpObj.position.set(b.x, 2.35 * b.scale, b.z);
      tmpObj.rotation.set(0, yaw, 0);
      tmpObj.rotateX(0.75 + rng() * 0.55);
      const ls = b.scale * (0.85 + rng() * 0.28);
      tmpObj.scale.set(ls, ls, ls);
      tmpObj.updateMatrix();
      bananaLeafInst.setMatrixAt(blIdx++, tmpObj.matrix);
    }
  });
  bananaStemInst.computeBoundingSphere();
  bananaLeafInst.computeBoundingSphere();
  bananaFlowerInst.computeBoundingSphere();
  group.add(bananaStemInst, bananaLeafInst, bananaFlowerInst);

  // --- Animation hook: gentle swaying overhead red lanterns + warm golden glow intensity ---
  const _swayMat = new THREE.Matrix4();
  const _rotZ = new THREE.Matrix4();
  let lastGlowNight = -1;

  const update = (time: number, nightFactor: number) => {
    const glowBoost = 0.28 + Math.max(0.25, nightFactor) * 0.62;
    if (Math.abs(glowBoost - lastGlowNight) > 0.02) {
      lastGlowNight = glowBoost;
      lanternGlowMat.opacity = Math.min(0.85, glowBoost);
      lanternBodyMat.emissiveIntensity = 0.95 + nightFactor * 1.15;
      porchBulbMat.emissiveIntensity = 1.15 + nightFactor * 1.65;
    }

    // Subtle breeze sway on lanterns
    for (let i = 0; i < lCount; i++) {
      const angle = Math.sin(time * 1.45 + i * 0.72) * 0.055;
      _rotZ.makeRotationZ(angle);
      _swayMat.multiplyMatrices(baseLanternMatrices[i], _rotZ);
      lanternBodyInst.setMatrixAt(i, _swayMat);
    }
    lanternBodyInst.instanceMatrix.needsUpdate = true;
  };

  return { group, solidBoxes, emissiveMaterials, update };
}
