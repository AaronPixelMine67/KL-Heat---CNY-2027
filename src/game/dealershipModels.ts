import * as THREE from 'three';
import type { DealershipId, DealershipVehicleType, RimOption } from './dealerships';
import type { DeformableMesh, InteriorRoomRig, VehicleRig } from './models';
import type { ProceduralTexturePack } from './textures';
import { buildHollowTireGeometry, buildRimSpokesGroup } from './rims';
import { makeLicensePlateTexture } from './licensePlate';
import { buildRealisticInteriorCabin } from './carInterior';
import type { BumperStyle, LicensePlateStyle, SpoilerStyle } from './types';

function makeTextCanvasTex(
  text: string,
  subtext: string,
  bg: string,
  fg: string,
  accent: string,
  w = 1024,
  h = 256,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = `900 ${subtext ? Math.round(h * 0.36) : Math.round(h * 0.44)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(text, w / 2, subtext ? h * 0.42 : h * 0.5);

  if (subtext) {
    ctx.fillStyle = accent;
    ctx.font = `700 ${Math.round(h * 0.14)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(subtext, w / 2, h * 0.74);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeEscaladeGrilleTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle dashed chrome/dark-silver luxury horizontal mesh rows
  for (let row = 0; row < 14; row++) {
    const y = 18 + row * 16.5;
    const inset = row * 2.6;
    const cols = 13 - Math.floor(row * 0.25);
    const span = 512 - inset * 2 - 24;
    for (let col = 0; col < cols; col++) {
      const x = inset + 12 + (col / Math.max(1, cols - 1)) * span;
      ctx.fillStyle = row % 2 === 0 ? '#7c8490' : '#4f5662';
      ctx.fillRect(x - 10, y - 2, 20, 4);
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(x - 4, y - 1.5, 8, 2);
    }
  }

  // Glossy vignette edge
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Centered Cadillac-inspired multi-color shield crest
  const cx = 256;
  const cy = 92;
  const cw = 96;
  const ch = 46;
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.moveTo(cx - cw / 2, cy - ch / 2);
  ctx.lineTo(cx + cw / 2, cy - ch / 2);
  ctx.lineTo(cx + cw * 0.42, cy + ch * 0.34);
  ctx.lineTo(cx, cy + ch / 2 + 4);
  ctx.lineTo(cx - cw * 0.42, cy + ch * 0.34);
  ctx.closePath();
  ctx.fill();

  // Inner heraldic quadrants
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - cw / 2 + 5, cy - ch / 2 + 5);
  ctx.lineTo(cx + cw / 2 - 5, cy - ch / 2 + 5);
  ctx.lineTo(cx + cw * 0.36, cy + ch * 0.25);
  ctx.lineTo(cx, cy + ch / 2 - 3);
  ctx.lineTo(cx - cw * 0.36, cy + ch * 0.25);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#f5b82e';
  ctx.fillRect(cx - cw / 2, cy - ch / 2, cw / 2, ch / 2);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(cx, cy - ch / 2, cw / 2, ch / 2);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(cx - cw / 2, cy, cw / 2, ch / 2 + 8);
  ctx.fillStyle = '#111827';
  ctx.fillRect(cx, cy, cw / 2, ch / 2 + 8);
  ctx.strokeStyle = '#f3f4f6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - ch / 2);
  ctx.lineTo(cx, cy + ch / 2 + 4);
  ctx.moveTo(cx - cw / 2, cy);
  ctx.lineTo(cx + cw / 2, cy);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeHellcatGrilleTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090a0c';
  ctx.fillRect(0, 0, 512, 128);

  // Tight dark honeycomb cross-hatch
  ctx.strokeStyle = '#1f2329';
  ctx.lineWidth = 2.5;
  for (let x = -32; x < 544; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 28, 128);
    ctx.moveTo(x + 28, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }

  // Subtle horizontal splitter bar
  ctx.fillStyle = '#14171c';
  ctx.fillRect(0, 58, 512, 12);

  // Crisp SRT badge on passenger side
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 900 22px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText('SRT', 356, 65);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(380, 55, 8, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeTacomaGrilleTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f1115';
  ctx.fillRect(0, 0, 512, 256);

  // Chunky matte-black hexagonal off-road mesh
  ctx.strokeStyle = '#252932';
  ctx.lineWidth = 6;
  const r = 20;
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 16; col++) {
      const cx = col * r * 1.78 + (row % 2 === 0 ? 0 : r * 0.89);
      const cy = row * r * 1.5;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + Math.PI / 6;
        const px = cx + Math.cos(a) * (r * 0.9);
        const py = cy + Math.sin(a) * (r * 0.9);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Thick center matte cross-bar
  ctx.fillStyle = '#111419';
  ctx.fillRect(42, 68, 428, 72);
  ctx.strokeStyle = '#2a2f3a';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 68, 428, 72);

  // Crisp classic TRD Pro white TOYOTA heritage wordmark
  ctx.fillStyle = '#e5e7eb';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 50px system-ui, -apple-system, sans-serif';
  ctx.fillText('T O Y O T A', 256, 105);

  // Slim recessed white LED lightbar right below the center bar
  ctx.fillStyle = '#1a1f28';
  ctx.fillRect(108, 146, 296, 20);
  ctx.fillStyle = '#f8fafc';
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(118 + i * 23.5, 151, 16, 10);
  }

  // Recessed front camera lens in lower center
  ctx.fillStyle = '#050608';
  ctx.beginPath();
  ctx.arc(256, 204, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(256, 204, 7, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeGClassGrilleTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, 512, 192);

  // Vertical AMG Panamericana glossy dark slats
  for (let i = 0; i < 13; i++) {
    const x = 20 + i * 39;
    const g = ctx.createLinearGradient(x - 6, 0, x + 6, 0);
    g.addColorStop(0, '#14171d');
    g.addColorStop(0.45, '#4b5563');
    g.addColorStop(0.6, '#181c24');
    g.addColorStop(1, '#0c0e12');
    ctx.fillStyle = g;
    ctx.fillRect(x - 5, 12, 10, 168);
  }

  // Subtle AMG badge
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AMG', 416, 132);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeArteraLipTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, 512, 64);
  ctx.strokeStyle = '#262b35';
  ctx.lineWidth = 2;
  for (let x = -64; x < 576; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 64, 64);
    ctx.stroke();
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('A S T E R A', 256, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSagaGrilleTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0d1016';
  ctx.fillRect(0, 0, 512, 128);
  // Vertical tooth / diamond-stud gloss-black mesh
  for (let row = 0; row < 4; row++) {
    const y = 20 + row * 28;
    const count = 24;
    for (let i = 0; i < count; i++) {
      const x = 14 + (i / (count - 1)) * 484 + (row % 2 ? 6 : 0);
      ctx.fillStyle = row % 2 === 0 ? '#64748b' : '#475569';
      ctx.beginPath();
      ctx.ellipse(x, y, 4.2, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Sweeping silver Ethereal Bow curving beneath the centered crest
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 38);
  ctx.quadraticCurveTo(130, 82, 204, 82);
  ctx.quadraticCurveTo(256, 114, 308, 82);
  ctx.quadraticCurveTo(382, 82, 512, 38);
  ctx.stroke();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Centered round chrome Proton tiger crest
  ctx.fillStyle = '#11151d';
  ctx.beginPath();
  ctx.arc(256, 56, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(256, 56, 18, Math.PI * 0.15, Math.PI * 1.15);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeMyviGrilleTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#101319';
  ctx.fillRect(0, 0, 512, 128);
  // Subtle mesh grid
  ctx.strokeStyle = '#252b36';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 16; y < 128; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  // Signature twin chrome horizontal bars inside dark trapezoidal grille
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(10, 44, 492, 9);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(36, 80, 440, 5);
  // Centered oval Perodua emblem
  ctx.fillStyle = '#0f1318';
  ctx.beginPath();
  ctx.ellipse(256, 54, 48, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(226, 62);
  ctx.lineTo(256, 36);
  ctx.lineTo(286, 62);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 6;
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeAxiaGrilleTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#12151b';
  ctx.fillRect(0, 0, 512, 128);
  // Clean horizontal slat pattern
  ctx.fillStyle = '#252b34';
  for (let y = 58; y < 120; y += 16) {
    ctx.fillRect(18, y, 476, 6);
  }
  // Prominent straight silver/chrome upper cross-bar
  const grad = ctx.createLinearGradient(0, 14, 0, 48);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(0.5, '#cbd5e1');
  grad.addColorStop(1, '#64748b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 16, 512, 26);
  // Centered round oval Perodua emblem
  ctx.fillStyle = '#11151d';
  ctx.beginPath();
  ctx.ellipse(256, 48, 46, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(226, 56);
  ctx.lineTo(256, 30);
  ctx.lineTo(286, 56);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 6;
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeS70GrilleTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c0f15';
  ctx.fillRect(0, 0, 512, 160);
  // Studded chrome diamond pin-matrix across wide grille
  for (let row = 0; row < 5; row++) {
    const y = 26 + row * 27;
    const cols = 16 - Math.floor(row * 0.4);
    for (let i = 0; i < cols; i++) {
      const span = 468 - row * 12;
      const x = (512 - span) / 2 + (i / Math.max(1, cols - 1)) * span;
      if (Math.hypot(x - 256, y - 76) < 46) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = i % 2 === 0 ? '#e5e7eb' : '#cbd5e1';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }
  }
  // Sweeping chrome lower U-frame border
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(54, 150);
  ctx.lineTo(458, 150);
  ctx.lineTo(512, 10);
  ctx.stroke();
  // Centered round chrome Proton tiger crest
  ctx.fillStyle = '#11151c';
  ctx.beginPath();
  ctx.arc(256, 76, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(256, 76, 20, Math.PI * 0.1, Math.PI * 1.15);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeViosGrilleTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0e1116';
  ctx.fillRect(0, 0, 512, 192);
  // Iconic tall trapezoidal horizontal slatted lower mouth
  for (let i = 0; i < 8; i++) {
    const y = 14 + i * 22;
    const inset = (7 - i) * 14;
    const g = ctx.createLinearGradient(0, y, 0, y + 10);
    g.addColorStop(0, '#cbd5e1');
    g.addColorStop(0.55, '#64748b');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.fillRect(inset, y, 512 - inset * 2, 9);
  }
  // Vertical subtle divider ribs behind slats
  ctx.strokeStyle = '#1e242d';
  ctx.lineWidth = 4;
  for (let x = 96; x <= 416; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x, 184);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeCityGrilleTex(withRsBadge: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f1218';
  ctx.fillRect(0, 0, 512, 96);
  // Gloss-black RS honeycomb mesh
  ctx.strokeStyle = '#2d3442';
  ctx.lineWidth = 3;
  const hw = 22;
  const hh = 18;
  for (let row = 0; row < 6; row++) {
    const y = row * hh;
    const off = (row % 2) * (hw / 2);
    for (let x = -hw; x < 540; x += hw) {
      ctx.beginPath();
      ctx.moveTo(x + off, y + 4);
      ctx.lineTo(x + off + hw / 2, y);
      ctx.lineTo(x + off + hw, y + 4);
      ctx.lineTo(x + off + hw, y + hh - 4);
      ctx.lineTo(x + off + hw / 2, y + hh);
      ctx.lineTo(x + off, y + hh - 4);
      ctx.closePath();
      ctx.stroke();
    }
  }
  if (withRsBadge) {
    ctx.fillStyle = '#dc2626';
    ctx.font = 'italic 900 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RS', 402, 50);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function registerDeform(list: DeformableMesh[], mesh: THREE.Mesh, maxDent = 0.5): void {
  const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!posAttr) return;
  list.push({
    mesh,
    basePos: new Float32Array(posAttr.array as Float32Array),
    maxDent,
  });
}

/**
 * One longitudinal cross-section station for a lofted automotive body shell.
 * Ordered front (+Z) -> rear (-Z). All widths are half-widths from centerline X=0.
 */
interface BodyStation {
  z: number;
  botY: number;
  botW: number;
  midY: number;
  midW: number;
  beltY: number;
  beltW: number;
  deckY: number;
  deckW?: number; // half-width of flat crown shoulder (defaults to beltW * 0.72)
  crown?: number; // extra height at centerline X=0
}

/**
 * Builds a smooth, closed, outward-wound lofted automotive BufferGeometry from
 * longitudinal cross-section stations (front +Z -> rear -Z).
 */
function buildLoftedShell(
  stations: BodyStation[],
  cabinCutout?: { rearZ: number; frontZ: number; floorY: number },
): THREE.BufferGeometry {
  const ringPts = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < stations.length; i++) {
    const s = stations[i];
    const dw = s.deckW ?? s.beltW * 0.72;
    const crown = s.crown ?? 0.03;
    const vCoord = i / Math.max(1, stations.length - 1);

    const inCabin =
      cabinCutout && s.z > cabinCutout.rearZ + 0.14 && s.z < cabinCutout.frontZ - 0.14;
    const innerY = inCabin ? cabinCutout.floorY : s.deckY;
    const innerW = inCabin ? s.beltW * 0.88 : dw;
    const innerCrown = inCabin ? 0 : crown;

    // CCW around +Z (viewed from front looking toward -Z):
    // 0: bottom-center, 1..5: right side going up, 6: top-center, 7..11: left side going down
    const ring: Array<[number, number]> = [
      [0, s.botY],
      [s.botW * 0.92, s.botY + 0.02],
      [s.midW, s.midY],
      [s.beltW, s.beltY],
      [innerW, innerY],
      [innerW * 0.48, innerY + innerCrown * 0.75],
      [0, innerY + innerCrown],
      [-innerW * 0.48, innerY + innerCrown * 0.75],
      [-innerW, innerY],
      [-s.beltW, s.beltY],
      [-s.midW, s.midY],
      [-s.botW * 0.92, s.botY + 0.02],
    ];
    for (let j = 0; j < ringPts; j++) {
      positions.push(ring[j][0], ring[j][1], s.z);
      uvs.push(j / ringPts, vCoord);
    }
  }

  // Side quads (front z0 -> rear z1, CCW ring -> (a, b, c) + (a, c, d) faces outward)
  for (let i = 0; i < stations.length - 1; i++) {
    const rowA = i * ringPts;
    const rowB = (i + 1) * ringPts;
    for (let j = 0; j < ringPts; j++) {
      const jn = (j + 1) % ringPts;
      const a = rowA + j;
      const b = rowB + j;
      const c = rowB + jn;
      const d = rowA + jn;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Front cap (+Z)
  const sf = stations[0];
  const frontCenterIdx = positions.length / 3;
  positions.push(0, (sf.botY + sf.deckY) * 0.5, sf.z);
  uvs.push(0.5, 0.5);
  for (let j = 0; j < ringPts; j++) {
    const jn = (j + 1) % ringPts;
    indices.push(frontCenterIdx, j, jn);
  }

  // Rear cap (-Z)
  const sr = stations[stations.length - 1];
  const lastRow = (stations.length - 1) * ringPts;
  const rearCenterIdx = positions.length / 3;
  positions.push(0, (sr.botY + sr.deckY) * 0.5, sr.z);
  uvs.push(0.5, 0.5);
  for (let j = 0; j < ringPts; j++) {
    const jn = (j + 1) % ringPts;
    indices.push(rearCenterIdx, lastRow + jn, lastRow + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Smoothly subdivided loft along Z with Catmull-Rom interpolation for organic curves */
function subdivideStations(raw: BodyStation[], samplesPerSeg = 2): BodyStation[] {
  if (raw.length < 3) return raw;
  const out: BodyStation[] = [];
  for (let i = 0; i < raw.length - 1; i++) {
    const p0 = raw[Math.max(0, i - 1)];
    const p1 = raw[i];
    const p2 = raw[i + 1];
    const p3 = raw[Math.min(raw.length - 1, i + 2)];
    const steps = i === 0 || i === raw.length - 2 ? samplesPerSeg : samplesPerSeg;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const interp = (a: number, b: number, c: number, d: number) => {
        const t2 = t * t;
        const t3 = t2 * t;
        return 0.5 * (
          2 * b +
          (-a + c) * t +
          (2 * a - 5 * b + 4 * c - d) * t2 +
          (-a + 3 * b - 3 * c + d) * t3
        );
      };
      out.push({
        z: THREE.MathUtils.lerp(p1.z, p2.z, t),
        botY: interp(p0.botY, p1.botY, p2.botY, p3.botY),
        botW: Math.max(0.15, interp(p0.botW, p1.botW, p2.botW, p3.botW)),
        midY: interp(p0.midY, p1.midY, p2.midY, p3.midY),
        midW: Math.max(0.2, interp(p0.midW, p1.midW, p2.midW, p3.midW)),
        beltY: interp(p0.beltY, p1.beltY, p2.beltY, p3.beltY),
        beltW: Math.max(0.18, interp(p0.beltW, p1.beltW, p2.beltW, p3.beltW)),
        deckY: interp(p0.deckY, p1.deckY, p2.deckY, p3.deckY),
        deckW: Math.max(
          0.12,
          interp(
            p0.deckW ?? p0.beltW * 0.72,
            p1.deckW ?? p1.beltW * 0.72,
            p2.deckW ?? p2.beltW * 0.72,
            p3.deckW ?? p3.beltW * 0.72,
          ),
        ),
        crown: Math.max(0, interp(p0.crown ?? 0.03, p1.crown ?? 0.03, p2.crown ?? 0.03, p3.crown ?? 0.03)),
      });
    }
  }
  out.push(raw[raw.length - 1]);
  return out;
}

/**
 * Helper to create a curved pillar / trim bar connecting two 3D points.
 */
function makeBeamBetween(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radiusX: number,
  radiusZ: number,
  mat: THREE.Material,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(radiusX, len, radiusZ), mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

interface VehicleBlueprint {
  width: number;
  length: number;
  beltY: number;
  roofY: number;
  roofZ: number;
  roofLen: number;
  roofW: number;
  cabinFrontZ: number;
  cabinRearZ: number;
  hoodZ: number;
  hoodLen: number;
  hoodRotX: number;
  wheelBaseZ: number;
  wheelRadius: number;
  wheelRimRatio: number;
  wheelOffsetX: number;
  tireWidth: number;
  rearTireWidth?: number;
  groundClearance: number;
  frontOverhangZ: number;
  rearOverhangZ: number;
  caliperHex: number;
  seatHex: number;
  bodyStations: BodyStation[];
  smoothSteps?: number;
  glassStations: BodyStation[];
  isPickup?: boolean;
  isHyper?: boolean;
  isHatch?: boolean;
  isTallSuv?: boolean;
  isBoxy4x4?: boolean;
  contrastRoofHex?: number;
}

function getBlueprint(type: DealershipVehicleType): VehicleBlueprint {
  switch (type) {
    // =========================================================================
    // 1. CADILLAC ESCALADE (OPRUS) — Towering flagship luxury SUV
    // =========================================================================
    case 'escalade':
      return {
        width: 2.16,
        length: 5.38,
        beltY: 1.24,
        roofY: 1.98,
        roofZ: -0.58,
        roofLen: 3.22,
        roofW: 1.84,
        cabinFrontZ: 1.32,
        cabinRearZ: -2.42,
        hoodZ: 1.98,
        hoodLen: 1.34,
        hoodRotX: 0.03,
        wheelBaseZ: 1.66,
        wheelRadius: 0.45,
        wheelRimRatio: 0.72,
        wheelOffsetX: 0.99,
        tireWidth: 0.31,
        groundClearance: 0.32,
        frontOverhangZ: 2.66,
        rearOverhangZ: -2.62,
        caliperHex: 0x94a3b8,
        seatHex: 0x3b2f26,
        isTallSuv: true,
        smoothSteps: 2,
        bodyStations: [
          { z: 2.66, botY: 0.42, botW: 0.84, midY: 0.78, midW: 0.96, beltY: 1.12, beltW: 0.9, deckY: 1.16, deckW: 0.72, crown: 0.03 },
          { z: 2.42, botY: 0.33, botW: 0.98, midY: 0.8, midW: 1.07, beltY: 1.2, beltW: 1.03, deckY: 1.24, deckW: 0.86, crown: 0.03 },
          { z: 1.66, botY: 0.32, botW: 1.02, midY: 0.82, midW: 1.11, beltY: 1.24, beltW: 1.06, deckY: 1.28, deckW: 0.9, crown: 0.03 },
          { z: 0.82, botY: 0.32, botW: 1.0, midY: 0.82, midW: 1.06, beltY: 1.24, beltW: 1.02, deckY: 1.26, deckW: 0.92, crown: 0.02 },
          { z: -0.75, botY: 0.32, botW: 1.0, midY: 0.82, midW: 1.06, beltY: 1.25, beltW: 1.02, deckY: 1.27, deckW: 0.92, crown: 0.02 },
          { z: -1.66, botY: 0.32, botW: 1.02, midY: 0.82, midW: 1.11, beltY: 1.26, beltW: 1.06, deckY: 1.28, deckW: 0.92, crown: 0.02 },
          { z: -2.46, botY: 0.36, botW: 0.96, midY: 0.8, midW: 1.05, beltY: 1.24, beltW: 1.0, deckY: 1.25, deckW: 0.86, crown: 0.02 },
          { z: -2.62, botY: 0.44, botW: 0.86, midY: 0.78, midW: 0.96, beltY: 1.18, beltW: 0.92, deckY: 1.2, deckW: 0.78, crown: 0.02 },
        ],
        glassStations: [
          { z: 1.32, botY: 1.23, botW: 0.98, midY: 1.26, midW: 0.98, beltY: 1.3, beltW: 0.94, deckY: 1.31, deckW: 0.74, crown: 0.01 },
          { z: 0.86, botY: 1.24, botW: 0.99, midY: 1.58, midW: 0.93, beltY: 1.9, beltW: 0.86, deckY: 1.94, deckW: 0.78, crown: 0.02 },
          { z: -2.14, botY: 1.25, botW: 0.99, midY: 1.58, midW: 0.93, beltY: 1.9, beltW: 0.86, deckY: 1.94, deckW: 0.78, crown: 0.02 },
          { z: -2.46, botY: 1.23, botW: 0.94, midY: 1.28, midW: 0.92, beltY: 1.3, beltW: 0.88, deckY: 1.31, deckW: 0.72, crown: 0.01 },
        ],
      };

    // =========================================================================
    // 2. MERCEDES-AMG G 63 (OPRUS) — Iconic crisp boxy 4x4 + upright glass
    // =========================================================================
    case 'gklass':
      return {
        width: 2.08,
        length: 4.76,
        beltY: 1.28,
        roofY: 2.02,
        roofZ: -0.62,
        roofLen: 2.86,
        roofW: 1.82,
        cabinFrontZ: 0.94,
        cabinRearZ: -2.18,
        hoodZ: 1.66,
        hoodLen: 1.38,
        hoodRotX: 0.02,
        wheelBaseZ: 1.44,
        wheelRadius: 0.44,
        wheelRimRatio: 0.66,
        wheelOffsetX: 0.96,
        tireWidth: 0.32,
        groundClearance: 0.38,
        frontOverhangZ: 2.38,
        rearOverhangZ: -2.26,
        caliperHex: 0xdc2626,
        seatHex: 0x2c201a,
        isBoxy4x4: true,
        isTallSuv: true,
        smoothSteps: 1,
        bodyStations: [
          { z: 2.38, botY: 0.42, botW: 0.94, midY: 0.84, midW: 0.99, beltY: 1.22, beltW: 0.96, deckY: 1.24, deckW: 0.84, crown: 0.01 },
          { z: 2.15, botY: 0.38, botW: 0.98, midY: 0.86, midW: 1.03, beltY: 1.26, beltW: 0.99, deckY: 1.29, deckW: 0.88, crown: 0.02 },
          { z: 1.44, botY: 0.38, botW: 0.98, midY: 0.86, midW: 1.05, beltY: 1.28, beltW: 0.99, deckY: 1.3, deckW: 0.9, crown: 0.02 },
          { z: -1.44, botY: 0.38, botW: 0.98, midY: 0.86, midW: 1.05, beltY: 1.28, beltW: 0.99, deckY: 1.3, deckW: 0.9, crown: 0.02 },
          { z: -2.18, botY: 0.39, botW: 0.97, midY: 0.85, midW: 1.01, beltY: 1.27, beltW: 0.97, deckY: 1.29, deckW: 0.88, crown: 0.01 },
          { z: -2.26, botY: 0.42, botW: 0.93, midY: 0.84, midW: 0.96, beltY: 1.24, beltW: 0.94, deckY: 1.26, deckW: 0.84, crown: 0.01 },
        ],
        glassStations: [
          { z: 0.96, botY: 1.27, botW: 0.94, midY: 1.32, midW: 0.94, beltY: 1.34, beltW: 0.92, deckY: 1.35, deckW: 0.84, crown: 0.01 },
          { z: 0.72, botY: 1.28, botW: 0.95, midY: 1.62, midW: 0.93, beltY: 1.94, beltW: 0.89, deckY: 1.98, deckW: 0.82, crown: 0.01 },
          { z: -2.08, botY: 1.28, botW: 0.95, midY: 1.62, midW: 0.93, beltY: 1.94, beltW: 0.89, deckY: 1.98, deckW: 0.82, crown: 0.01 },
          { z: -2.18, botY: 1.27, botW: 0.93, midY: 1.32, midW: 0.92, beltY: 1.34, beltW: 0.9, deckY: 1.35, deckW: 0.82, crown: 0.01 },
        ],
      };

    // =========================================================================
    // 3. TOYOTA TACOMA TRD PRO (OPRUS) — Real cab + hollowed-out pickup bed!
    // =========================================================================
    case 'tacoma':
      return {
        width: 2.04,
        length: 5.34,
        beltY: 1.2,
        roofY: 1.88,
        roofZ: 0.14,
        roofLen: 1.66,
        roofW: 1.72,
        cabinFrontZ: 1.22,
        cabinRearZ: -0.78,
        hoodZ: 1.92,
        hoodLen: 1.34,
        hoodRotX: 0.05,
        wheelBaseZ: 1.64,
        wheelRadius: 0.46,
        wheelRimRatio: 0.62,
        wheelOffsetX: 0.96,
        tireWidth: 0.34,
        groundClearance: 0.4,
        frontOverhangZ: 2.66,
        rearOverhangZ: -2.62,
        caliperHex: 0xea580c,
        seatHex: 0x23272f,
        isPickup: true,
        contrastRoofHex: 0x14171c,
        smoothSteps: 2,
        // Lofted body covers FRONT NOSE + CREW CAB only (-0.86 to +2.66), leaving a TRUE hollow cargo bed behind!
        bodyStations: [
          { z: 2.66, botY: 0.48, botW: 0.84, midY: 0.82, midW: 0.94, beltY: 1.12, beltW: 0.9, deckY: 1.15, deckW: 0.74, crown: 0.03 },
          { z: 2.38, botY: 0.4, botW: 0.94, midY: 0.82, midW: 1.04, beltY: 1.17, beltW: 0.98, deckY: 1.21, deckW: 0.84, crown: 0.04 },
          { z: 1.64, botY: 0.39, botW: 0.96, midY: 0.82, midW: 1.06, beltY: 1.2, beltW: 1.0, deckY: 1.24, deckW: 0.86, crown: 0.04 },
          { z: 0.88, botY: 0.39, botW: 0.94, midY: 0.82, midW: 1.0, beltY: 1.2, beltW: 0.97, deckY: 1.22, deckW: 0.88, crown: 0.02 },
          { z: -0.78, botY: 0.39, botW: 0.94, midY: 0.82, midW: 1.0, beltY: 1.2, beltW: 0.97, deckY: 1.22, deckW: 0.88, crown: 0.02 },
          { z: -0.88, botY: 0.41, botW: 0.92, midY: 0.82, midW: 0.98, beltY: 1.18, beltW: 0.95, deckY: 1.2, deckW: 0.86, crown: 0.01 },
        ],
        glassStations: [
          { z: 1.22, botY: 1.19, botW: 0.93, midY: 1.22, midW: 0.92, beltY: 1.25, beltW: 0.88, deckY: 1.26, deckW: 0.72, crown: 0.01 },
          { z: 0.82, botY: 1.2, botW: 0.93, midY: 1.52, midW: 0.88, beltY: 1.81, beltW: 0.82, deckY: 1.85, deckW: 0.74, crown: 0.02 },
          { z: -0.68, botY: 1.2, botW: 0.93, midY: 1.52, midW: 0.88, beltY: 1.81, beltW: 0.82, deckY: 1.85, deckW: 0.74, crown: 0.02 },
          { z: -0.78, botY: 1.19, botW: 0.92, midY: 1.26, midW: 0.9, beltY: 1.3, beltW: 0.88, deckY: 1.32, deckW: 0.74, crown: 0.01 },
        ],
      };

    // =========================================================================
    // 4. DODGE CHALLENGER HELLCAT WIDEBODY (OPRUS) — Low sculpted muscle coupe
    // =========================================================================
    case 'hellcat':
      return {
        width: 2.08,
        length: 5.02,
        beltY: 0.92,
        roofY: 1.38,
        roofZ: -0.32,
        roofLen: 1.54,
        roofW: 1.54,
        cabinFrontZ: 0.82,
        cabinRearZ: -1.62,
        hoodZ: 1.66,
        hoodLen: 1.58,
        hoodRotX: 0.05,
        wheelBaseZ: 1.5,
        wheelRadius: 0.39,
        wheelRimRatio: 0.73,
        wheelOffsetX: 0.98,
        tireWidth: 0.31,
        rearTireWidth: 0.38,
        groundClearance: 0.22,
        frontOverhangZ: 2.48,
        rearOverhangZ: -2.48,
        caliperHex: 0xdc2626,
        seatHex: 0x1f1d20,
        smoothSteps: 2,
        bodyStations: [
          { z: 2.48, botY: 0.26, botW: 0.86, midY: 0.54, midW: 0.95, beltY: 0.81, beltW: 0.91, deckY: 0.84, deckW: 0.74, crown: 0.03 },
          { z: 2.15, botY: 0.22, botW: 0.96, midY: 0.58, midW: 1.05, beltY: 0.88, beltW: 0.98, deckY: 0.92, deckW: 0.8, crown: 0.05 },
          { z: 1.5, botY: 0.22, botW: 0.98, midY: 0.6, midW: 1.1, beltY: 0.92, beltW: 1.02, deckY: 0.96, deckW: 0.82, crown: 0.05 },
          { z: 0.45, botY: 0.22, botW: 0.94, midY: 0.58, midW: 1.0, beltY: 0.92, beltW: 0.96, deckY: 0.94, deckW: 0.82, crown: 0.02 },
          { z: -0.78, botY: 0.22, botW: 0.96, midY: 0.6, midW: 1.05, beltY: 0.94, beltW: 0.99, deckY: 0.97, deckW: 0.84, crown: 0.02 },
          { z: -1.5, botY: 0.23, botW: 1.0, midY: 0.62, midW: 1.12, beltY: 0.97, beltW: 1.03, deckY: 1.0, deckW: 0.86, crown: 0.02 },
          { z: -2.26, botY: 0.28, botW: 0.92, midY: 0.58, midW: 1.0, beltY: 0.92, beltW: 0.96, deckY: 0.95, deckW: 0.82, crown: 0.02 },
          { z: -2.48, botY: 0.34, botW: 0.86, midY: 0.56, midW: 0.94, beltY: 0.88, beltW: 0.91, deckY: 0.9, deckW: 0.78, crown: 0.01 },
        ],
        glassStations: [
          { z: 0.84, botY: 0.91, botW: 0.9, midY: 0.94, midW: 0.89, beltY: 0.96, beltW: 0.85, deckY: 0.97, deckW: 0.68, crown: 0.01 },
          { z: 0.3, botY: 0.92, botW: 0.91, midY: 1.18, midW: 0.84, beltY: 1.34, beltW: 0.74, deckY: 1.37, deckW: 0.62, crown: 0.02 },
          { z: -0.92, botY: 0.93, botW: 0.91, midY: 1.18, midW: 0.84, beltY: 1.33, beltW: 0.74, deckY: 1.36, deckW: 0.62, crown: 0.02 },
          { z: -1.62, botY: 0.95, botW: 0.88, midY: 0.99, midW: 0.85, beltY: 1.01, beltW: 0.8, deckY: 1.02, deckW: 0.66, crown: 0.01 },
        ],
      };

    // =========================================================================
    // 5. ARTERA FLA-27 (OPRUS) — Sculpted mid-engine wedge hypersport!
    // =========================================================================
    case 'artera':
      return {
        width: 2.12,
        length: 4.86,
        beltY: 0.74,
        roofY: 1.15,
        roofZ: 0.08,
        roofLen: 1.24,
        roofW: 1.32,
        cabinFrontZ: 1.16,
        cabinRearZ: -1.16,
        hoodZ: 1.66,
        hoodLen: 1.12,
        hoodRotX: 0.17,
        wheelBaseZ: 1.48,
        wheelRadius: 0.39,
        wheelRimRatio: 0.75,
        wheelOffsetX: 0.99,
        tireWidth: 0.31,
        rearTireWidth: 0.4,
        groundClearance: 0.16,
        frontOverhangZ: 2.44,
        rearOverhangZ: -2.4,
        caliperHex: 0xd97706,
        seatHex: 0x16191f,
        isHyper: true,
        smoothSteps: 2,
        bodyStations: [
          { z: 2.44, botY: 0.16, botW: 0.78, midY: 0.27, midW: 0.88, beltY: 0.36, beltW: 0.82, deckY: 0.39, deckW: 0.56, crown: 0.02 },
          { z: 2.08, botY: 0.15, botW: 0.94, midY: 0.42, midW: 1.05, beltY: 0.61, beltW: 0.96, deckY: 0.52, deckW: 0.5, crown: 0.01 },
          { z: 1.48, botY: 0.15, botW: 0.98, midY: 0.5, midW: 1.1, beltY: 0.78, beltW: 1.02, deckY: 0.64, deckW: 0.5, crown: 0.01 },
          { z: 0.55, botY: 0.15, botW: 0.9, midY: 0.46, midW: 0.92, beltY: 0.72, beltW: 0.86, deckY: 0.74, deckW: 0.66, crown: 0.02 },
          { z: -0.45, botY: 0.16, botW: 0.92, midY: 0.48, midW: 0.96, beltY: 0.76, beltW: 0.92, deckY: 0.82, deckW: 0.72, crown: 0.03 },
          { z: -1.48, botY: 0.18, botW: 1.0, midY: 0.56, midW: 1.13, beltY: 0.89, beltW: 1.05, deckY: 0.86, deckW: 0.74, crown: 0.02 },
          { z: -2.18, botY: 0.24, botW: 0.94, midY: 0.52, midW: 1.02, beltY: 0.8, beltW: 0.96, deckY: 0.8, deckW: 0.74, crown: 0.01 },
          { z: -2.4, botY: 0.3, botW: 0.84, midY: 0.5, midW: 0.92, beltY: 0.74, beltW: 0.88, deckY: 0.74, deckW: 0.68, crown: 0.01 },
        ],
        glassStations: [],
      };

    // =========================================================================
    // 6. PERODUA AXIA D74A (RAHMAH) — Crisp urban compact 5-door hatchback
    // =========================================================================
    case 'axia':
      return {
        width: 1.72,
        length: 3.76,
        beltY: 0.87,
        roofY: 1.49,
        roofZ: -0.34,
        roofLen: 1.88,
        roofW: 1.44,
        cabinFrontZ: 0.98,
        cabinRearZ: -1.68,
        hoodZ: 1.38,
        hoodLen: 0.82,
        hoodRotX: 0.19,
        wheelBaseZ: 1.24,
        wheelRadius: 0.32,
        wheelRimRatio: 0.72,
        wheelOffsetX: 0.81,
        tireWidth: 0.21,
        groundClearance: 0.24,
        frontOverhangZ: 1.88,
        rearOverhangZ: -1.86,
        caliperHex: 0x64748b,
        seatHex: 0x252a32,
        isHatch: true,
        smoothSteps: 2,
        bodyStations: [
          { z: 1.88, botY: 0.28, botW: 0.68, midY: 0.48, midW: 0.77, beltY: 0.66, beltW: 0.74, deckY: 0.68, deckW: 0.56, crown: 0.02 },
          { z: 1.56, botY: 0.24, botW: 0.78, midY: 0.54, midW: 0.85, beltY: 0.78, beltW: 0.81, deckY: 0.82, deckW: 0.66, crown: 0.03 },
          { z: 1.2, botY: 0.24, botW: 0.8, midY: 0.56, midW: 0.88, beltY: 0.85, beltW: 0.83, deckY: 0.89, deckW: 0.69, crown: 0.03 },
          { z: 0.2, botY: 0.24, botW: 0.78, midY: 0.56, midW: 0.83, beltY: 0.87, beltW: 0.81, deckY: 0.89, deckW: 0.7, crown: 0.02 },
          { z: -0.9, botY: 0.24, botW: 0.79, midY: 0.57, midW: 0.84, beltY: 0.89, beltW: 0.82, deckY: 0.91, deckW: 0.7, crown: 0.02 },
          { z: -1.28, botY: 0.24, botW: 0.8, midY: 0.58, midW: 0.87, beltY: 0.9, beltW: 0.82, deckY: 0.92, deckW: 0.69, crown: 0.02 },
          { z: -1.72, botY: 0.28, botW: 0.74, midY: 0.54, midW: 0.81, beltY: 0.87, beltW: 0.78, deckY: 0.89, deckW: 0.66, crown: 0.02 },
          { z: -1.86, botY: 0.34, botW: 0.68, midY: 0.52, midW: 0.74, beltY: 0.8, beltW: 0.72, deckY: 0.82, deckW: 0.58, crown: 0.01 },
        ],
        glassStations: [
          { z: 0.98, botY: 0.86, botW: 0.77, midY: 0.9, midW: 0.76, beltY: 0.92, beltW: 0.73, deckY: 0.93, deckW: 0.58, crown: 0.01 },
          { z: 0.44, botY: 0.87, botW: 0.78, midY: 1.2, midW: 0.72, beltY: 1.43, beltW: 0.66, deckY: 1.46, deckW: 0.58, crown: 0.02 },
          { z: -1.36, botY: 0.89, botW: 0.78, midY: 1.21, midW: 0.72, beltY: 1.44, beltW: 0.65, deckY: 1.47, deckW: 0.56, crown: 0.02 },
          { z: -1.72, botY: 0.87, botW: 0.73, midY: 0.92, midW: 0.71, beltY: 0.95, beltW: 0.68, deckY: 0.96, deckW: 0.56, crown: 0.01 },
        ],
      };

    // =========================================================================
    // 7. PERODUA MYVI D20N (RAHMAH) — Sporty "King of the Road" wide hatch
    // =========================================================================
    case 'myvi_rs':
      return {
        width: 1.82,
        length: 3.98,
        beltY: 0.88,
        roofY: 1.48,
        roofZ: -0.36,
        roofLen: 1.98,
        roofW: 1.52,
        cabinFrontZ: 1.02,
        cabinRearZ: -1.78,
        hoodZ: 1.46,
        hoodLen: 0.9,
        hoodRotX: 0.17,
        wheelBaseZ: 1.3,
        wheelRadius: 0.34,
        wheelRimRatio: 0.74,
        wheelOffsetX: 0.86,
        tireWidth: 0.23,
        groundClearance: 0.23,
        frontOverhangZ: 1.98,
        rearOverhangZ: -1.96,
        caliperHex: 0xef4444,
        seatHex: 0x22262e,
        isHatch: true,
        contrastRoofHex: 0x16181e,
        smoothSteps: 2,
        bodyStations: [
          { z: 1.98, botY: 0.25, botW: 0.72, midY: 0.46, midW: 0.81, beltY: 0.65, beltW: 0.78, deckY: 0.68, deckW: 0.58, crown: 0.03 },
          { z: 1.66, botY: 0.23, botW: 0.83, midY: 0.54, midW: 0.9, beltY: 0.79, beltW: 0.86, deckY: 0.83, deckW: 0.69, crown: 0.04 },
          { z: 1.3, botY: 0.23, botW: 0.86, midY: 0.56, midW: 0.93, beltY: 0.86, beltW: 0.88, deckY: 0.9, deckW: 0.72, crown: 0.04 },
          { z: 0.22, botY: 0.23, botW: 0.83, midY: 0.56, midW: 0.88, beltY: 0.89, beltW: 0.85, deckY: 0.91, deckW: 0.73, crown: 0.02 },
          { z: -0.96, botY: 0.23, botW: 0.84, midY: 0.57, midW: 0.89, beltY: 0.91, beltW: 0.86, deckY: 0.93, deckW: 0.73, crown: 0.02 },
          { z: -1.32, botY: 0.23, botW: 0.86, midY: 0.59, midW: 0.93, beltY: 0.92, beltW: 0.88, deckY: 0.94, deckW: 0.72, crown: 0.02 },
          { z: -1.8, botY: 0.27, botW: 0.78, midY: 0.55, midW: 0.86, beltY: 0.89, beltW: 0.82, deckY: 0.91, deckW: 0.68, crown: 0.02 },
          { z: -1.96, botY: 0.32, botW: 0.72, midY: 0.52, midW: 0.79, beltY: 0.81, beltW: 0.76, deckY: 0.83, deckW: 0.62, crown: 0.01 },
        ],
        glassStations: [
          { z: 1.02, botY: 0.87, botW: 0.82, midY: 0.9, midW: 0.81, beltY: 0.92, beltW: 0.77, deckY: 0.93, deckW: 0.6, crown: 0.01 },
          { z: 0.46, botY: 0.88, botW: 0.83, midY: 1.2, midW: 0.76, beltY: 1.42, beltW: 0.7, deckY: 1.45, deckW: 0.61, crown: 0.02 },
          { z: -1.42, botY: 0.9, botW: 0.83, midY: 1.21, midW: 0.76, beltY: 1.43, beltW: 0.69, deckY: 1.46, deckW: 0.59, crown: 0.02 },
          { z: -1.8, botY: 0.89, botW: 0.78, midY: 0.94, midW: 0.75, beltY: 0.97, beltW: 0.71, deckY: 0.98, deckW: 0.58, crown: 0.01 },
        ],
      };

    // =========================================================================
    // 8. PROTON S70 FLAGSHIP (RAHMAH) — Sleek C-segment European fastback sedan
    // =========================================================================
    case 's70':
      return {
        width: 1.9,
        length: 4.72,
        beltY: 0.91,
        roofY: 1.44,
        roofZ: -0.2,
        roofLen: 1.66,
        roofW: 1.54,
        cabinFrontZ: 1.08,
        cabinRearZ: -1.62,
        hoodZ: 1.68,
        hoodLen: 1.24,
        hoodRotX: 0.11,
        wheelBaseZ: 1.46,
        wheelRadius: 0.37,
        wheelRimRatio: 0.74,
        wheelOffsetX: 0.9,
        tireWidth: 0.25,
        groundClearance: 0.23,
        frontOverhangZ: 2.34,
        rearOverhangZ: -2.32,
        caliperHex: 0xdc2626,
        seatHex: 0x1e222b,
        smoothSteps: 2,
        bodyStations: [
          { z: 2.34, botY: 0.26, botW: 0.74, midY: 0.49, midW: 0.84, beltY: 0.7, beltW: 0.8, deckY: 0.73, deckW: 0.62, crown: 0.03 },
          { z: 2.02, botY: 0.23, botW: 0.86, midY: 0.56, midW: 0.94, beltY: 0.83, beltW: 0.9, deckY: 0.87, deckW: 0.72, crown: 0.04 },
          { z: 1.46, botY: 0.23, botW: 0.89, midY: 0.58, midW: 0.97, beltY: 0.9, beltW: 0.93, deckY: 0.94, deckW: 0.75, crown: 0.04 },
          { z: 0.32, botY: 0.23, botW: 0.87, midY: 0.58, midW: 0.92, beltY: 0.91, beltW: 0.89, deckY: 0.93, deckW: 0.77, crown: 0.02 },
          { z: -0.82, botY: 0.23, botW: 0.88, midY: 0.59, midW: 0.93, beltY: 0.93, beltW: 0.9, deckY: 0.96, deckW: 0.77, crown: 0.02 },
          { z: -1.46, botY: 0.24, botW: 0.9, midY: 0.61, midW: 0.98, beltY: 0.96, beltW: 0.93, deckY: 0.99, deckW: 0.76, crown: 0.02 },
          { z: -2.14, botY: 0.28, botW: 0.82, midY: 0.57, midW: 0.9, beltY: 0.91, beltW: 0.86, deckY: 0.94, deckW: 0.72, crown: 0.02 },
          { z: -2.32, botY: 0.34, botW: 0.76, midY: 0.54, midW: 0.84, beltY: 0.85, beltW: 0.8, deckY: 0.88, deckW: 0.68, crown: 0.01 },
        ],
        glassStations: [
          { z: 1.08, botY: 0.9, botW: 0.85, midY: 0.93, midW: 0.84, beltY: 0.95, beltW: 0.8, deckY: 0.96, deckW: 0.64, crown: 0.01 },
          { z: 0.42, botY: 0.91, botW: 0.86, midY: 1.19, midW: 0.79, beltY: 1.39, beltW: 0.72, deckY: 1.42, deckW: 0.62, crown: 0.02 },
          { z: -0.92, botY: 0.93, botW: 0.86, midY: 1.19, midW: 0.79, beltY: 1.38, beltW: 0.71, deckY: 1.41, deckW: 0.61, crown: 0.02 },
          { z: -1.68, botY: 0.96, botW: 0.83, midY: 1.01, midW: 0.8, beltY: 1.02, beltW: 0.76, deckY: 1.03, deckW: 0.63, crown: 0.01 },
        ],
      };

    // =========================================================================
    // 9. TOYOTA VIOS AC100 (RAHMAH) — Aggressive fastback-roofed sedan
    // =========================================================================
    case 'vios':
      return {
        width: 1.84,
        length: 4.5,
        beltY: 0.89,
        roofY: 1.44,
        roofZ: -0.22,
        roofLen: 1.58,
        roofW: 1.49,
        cabinFrontZ: 1.02,
        cabinRearZ: -1.56,
        hoodZ: 1.6,
        hoodLen: 1.14,
        hoodRotX: 0.12,
        wheelBaseZ: 1.4,
        wheelRadius: 0.35,
        wheelRimRatio: 0.73,
        wheelOffsetX: 0.88,
        tireWidth: 0.23,
        groundClearance: 0.24,
        frontOverhangZ: 2.24,
        rearOverhangZ: -2.2,
        caliperHex: 0x64748b,
        seatHex: 0x262930,
        smoothSteps: 2,
        bodyStations: [
          { z: 2.24, botY: 0.26, botW: 0.72, midY: 0.48, midW: 0.82, beltY: 0.67, beltW: 0.78, deckY: 0.7, deckW: 0.6, crown: 0.03 },
          { z: 1.92, botY: 0.24, botW: 0.83, midY: 0.55, midW: 0.91, beltY: 0.81, beltW: 0.87, deckY: 0.85, deckW: 0.7, crown: 0.04 },
          { z: 1.4, botY: 0.24, botW: 0.86, midY: 0.57, midW: 0.94, beltY: 0.88, beltW: 0.89, deckY: 0.92, deckW: 0.72, crown: 0.04 },
          { z: 0.25, botY: 0.24, botW: 0.84, midY: 0.56, midW: 0.89, beltY: 0.89, beltW: 0.86, deckY: 0.91, deckW: 0.74, crown: 0.02 },
          { z: -0.78, botY: 0.24, botW: 0.85, midY: 0.58, midW: 0.91, beltY: 0.91, beltW: 0.87, deckY: 0.94, deckW: 0.74, crown: 0.02 },
          { z: -1.4, botY: 0.25, botW: 0.87, midY: 0.6, midW: 0.95, beltY: 0.94, beltW: 0.9, deckY: 0.96, deckW: 0.74, crown: 0.02 },
          { z: -2.04, botY: 0.29, botW: 0.79, midY: 0.56, midW: 0.87, beltY: 0.89, beltW: 0.83, deckY: 0.92, deckW: 0.7, crown: 0.02 },
          { z: -2.2, botY: 0.34, botW: 0.73, midY: 0.53, midW: 0.81, beltY: 0.84, beltW: 0.78, deckY: 0.86, deckW: 0.65, crown: 0.01 },
        ],
        glassStations: [
          { z: 1.02, botY: 0.88, botW: 0.82, midY: 0.91, midW: 0.81, beltY: 0.93, beltW: 0.77, deckY: 0.94, deckW: 0.61, crown: 0.01 },
          { z: 0.38, botY: 0.89, botW: 0.83, midY: 1.18, midW: 0.77, beltY: 1.39, beltW: 0.7, deckY: 1.42, deckW: 0.6, crown: 0.02 },
          { z: -0.9, botY: 0.91, botW: 0.83, midY: 1.18, midW: 0.76, beltY: 1.38, beltW: 0.69, deckY: 1.41, deckW: 0.59, crown: 0.02 },
          { z: -1.62, botY: 0.94, botW: 0.8, midY: 0.99, midW: 0.77, beltY: 1.0, beltW: 0.73, deckY: 1.01, deckW: 0.6, crown: 0.01 },
        ],
      };

    // =========================================================================
    // 10. HONDA CITY RS GN2 (RAHMAH) — Sharp sporty sedan with Solid Wing Face
    // =========================================================================
    case 'city':
      return {
        width: 1.84,
        length: 4.58,
        beltY: 0.88,
        roofY: 1.43,
        roofZ: -0.22,
        roofLen: 1.64,
        roofW: 1.49,
        cabinFrontZ: 1.04,
        cabinRearZ: -1.44,
        hoodZ: 1.64,
        hoodLen: 1.18,
        hoodRotX: 0.11,
        wheelBaseZ: 1.41,
        wheelRadius: 0.35,
        wheelRimRatio: 0.74,
        wheelOffsetX: 0.88,
        tireWidth: 0.24,
        groundClearance: 0.23,
        frontOverhangZ: 2.28,
        rearOverhangZ: -2.22,
        caliperHex: 0xef4444,
        seatHex: 0x22242b,
        smoothSteps: 2,
        bodyStations: [
          { z: 2.28, botY: 0.25, botW: 0.72, midY: 0.47, midW: 0.82, beltY: 0.67, beltW: 0.79, deckY: 0.7, deckW: 0.62, crown: 0.03 },
          { z: 1.96, botY: 0.23, botW: 0.83, midY: 0.54, midW: 0.91, beltY: 0.8, beltW: 0.87, deckY: 0.84, deckW: 0.71, crown: 0.04 },
          { z: 1.41, botY: 0.23, botW: 0.86, midY: 0.56, midW: 0.94, beltY: 0.87, beltW: 0.89, deckY: 0.91, deckW: 0.73, crown: 0.04 },
          { z: 0.26, botY: 0.23, botW: 0.84, midY: 0.56, midW: 0.9, beltY: 0.88, beltW: 0.86, deckY: 0.9, deckW: 0.74, crown: 0.02 },
          { z: -0.78, botY: 0.23, botW: 0.85, midY: 0.57, midW: 0.91, beltY: 0.9, beltW: 0.87, deckY: 0.92, deckW: 0.74, crown: 0.02 },
          { z: -1.41, botY: 0.24, botW: 0.87, midY: 0.59, midW: 0.94, beltY: 0.92, beltW: 0.89, deckY: 0.95, deckW: 0.74, crown: 0.02 },
          { z: -2.06, botY: 0.28, botW: 0.79, midY: 0.55, midW: 0.87, beltY: 0.88, beltW: 0.83, deckY: 0.91, deckW: 0.7, crown: 0.02 },
          { z: -2.22, botY: 0.33, botW: 0.74, midY: 0.52, midW: 0.81, beltY: 0.82, beltW: 0.78, deckY: 0.85, deckW: 0.65, crown: 0.01 },
        ],
        glassStations: [
          { z: 1.04, botY: 0.87, botW: 0.82, midY: 0.9, midW: 0.81, beltY: 0.92, beltW: 0.77, deckY: 0.93, deckW: 0.61, crown: 0.01 },
          { z: 0.4, botY: 0.88, botW: 0.83, midY: 1.17, midW: 0.77, beltY: 1.38, beltW: 0.7, deckY: 1.41, deckW: 0.6, crown: 0.02 },
          { z: -0.92, botY: 0.9, botW: 0.83, midY: 1.17, midW: 0.76, beltY: 1.37, beltW: 0.69, deckY: 1.4, deckW: 0.59, crown: 0.02 },
          { z: -1.48, botY: 0.92, botW: 0.8, midY: 0.97, midW: 0.78, beltY: 0.99, beltW: 0.74, deckY: 1.0, deckW: 0.61, crown: 0.01 },
        ],
      };

    // =========================================================================
    // 11. PROTON SAGA MC2 (RAHMAH) — Clean upright compact 3-box sedan
    // =========================================================================
    case 'saga':
    default:
      return {
        width: 1.78,
        length: 4.4,
        beltY: 0.89,
        roofY: 1.46,
        roofZ: -0.22,
        roofLen: 1.66,
        roofW: 1.44,
        cabinFrontZ: 0.96,
        cabinRearZ: -1.32,
        hoodZ: 1.54,
        hoodLen: 1.12,
        hoodRotX: 0.11,
        wheelBaseZ: 1.36,
        wheelRadius: 0.34,
        wheelRimRatio: 0.7,
        wheelOffsetX: 0.84,
        tireWidth: 0.22,
        groundClearance: 0.25,
        frontOverhangZ: 2.2,
        rearOverhangZ: -2.18,
        caliperHex: 0x64748b,
        seatHex: 0x272a32,
        smoothSteps: 2,
        bodyStations: [
          { z: 2.2, botY: 0.28, botW: 0.7, midY: 0.5, midW: 0.8, beltY: 0.7, beltW: 0.76, deckY: 0.73, deckW: 0.59, crown: 0.03 },
          { z: 1.88, botY: 0.25, botW: 0.8, midY: 0.56, midW: 0.88, beltY: 0.82, beltW: 0.84, deckY: 0.86, deckW: 0.68, crown: 0.03 },
          { z: 1.36, botY: 0.25, botW: 0.83, midY: 0.58, midW: 0.91, beltY: 0.88, beltW: 0.86, deckY: 0.92, deckW: 0.7, crown: 0.03 },
          { z: 0.22, botY: 0.25, botW: 0.81, midY: 0.58, midW: 0.86, beltY: 0.89, beltW: 0.83, deckY: 0.91, deckW: 0.72, crown: 0.02 },
          { z: -0.78, botY: 0.25, botW: 0.82, midY: 0.59, midW: 0.88, beltY: 0.91, beltW: 0.84, deckY: 0.93, deckW: 0.72, crown: 0.02 },
          { z: -1.36, botY: 0.26, botW: 0.84, midY: 0.61, midW: 0.91, beltY: 0.93, beltW: 0.86, deckY: 0.95, deckW: 0.72, crown: 0.02 },
          { z: -2.02, botY: 0.3, botW: 0.76, midY: 0.57, midW: 0.84, beltY: 0.89, beltW: 0.8, deckY: 0.91, deckW: 0.68, crown: 0.02 },
          { z: -2.18, botY: 0.36, botW: 0.71, midY: 0.54, midW: 0.78, beltY: 0.84, beltW: 0.75, deckY: 0.86, deckW: 0.62, crown: 0.01 },
        ],
        glassStations: [
          { z: 0.96, botY: 0.88, botW: 0.79, midY: 0.91, midW: 0.78, beltY: 0.93, beltW: 0.74, deckY: 0.94, deckW: 0.58, crown: 0.01 },
          { z: 0.38, botY: 0.89, botW: 0.8, midY: 1.19, midW: 0.74, beltY: 1.4, beltW: 0.67, deckY: 1.44, deckW: 0.58, crown: 0.02 },
          { z: -0.86, botY: 0.91, botW: 0.8, midY: 1.19, midW: 0.74, beltY: 1.4, beltW: 0.66, deckY: 1.43, deckW: 0.57, crown: 0.02 },
          { z: -1.36, botY: 0.92, botW: 0.77, midY: 0.97, midW: 0.75, beltY: 1.0, beltW: 0.71, deckY: 1.01, deckW: 0.59, crown: 0.01 },
        ],
      };
  }
}

function buildDetailedWheel(
  radius: number,
  width: number,
  rimRatio: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  rotorMat: THREE.Material,
  caliperMat: THREE.Material,
  darkMat: THREE.Material,
  style: RimOption['spokeStyle'],
  isRight: boolean,
  offroadKnobby: boolean,
): THREE.Group {
  const wg = new THREE.Group();
  const outSign: 1 | -1 = isRight ? 1 : -1;
  const hw = width * 0.5;
  const rRim = radius * rimRatio;

  // Hollow curved-sidewall tire so spokes, barrel, rotor & caliper are 100% open and visible
  const tire = new THREE.Mesh(
    buildHollowTireGeometry(radius, width, rRim, 28),
    tireMat,
  );
  tire.castShadow = true;
  tire.receiveShadow = true;
  wg.add(tire);

  // Off-road knobby tread lugs with FIXED +a tangent orientation!
  if (offroadKnobby) {
    const lugCount = 18;
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.86, 0.028, 0.068),
        tireMat,
      );
      lug.position.set(0, Math.cos(a) * (radius + 0.006), Math.sin(a) * (radius + 0.006));
      lug.rotation.x = a; // FIXED from -a -> +a so lugs wrap tangentially around the tread
      wg.add(lug);
    }
  }

  // Open dark inner barrel
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(rRim * 0.96, rRim * 0.96, width * 0.88, 24, 1, true),
    darkMat,
  );
  barrel.rotation.z = Math.PI / 2;
  wg.add(barrel);

  // Ventilated brake rotor disc clearly visible behind open spokes
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(rRim * 0.74, rRim * 0.74, 0.04, 24),
    rotorMat,
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = outSign * (hw * 0.34);
  wg.add(rotor);

  // Sculpted painted performance brake caliper
  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.088, rRim * 0.48, 0.14),
    caliperMat,
  );
  caliper.position.set(outSign * (hw * 0.46), rRim * 0.16, -rRim * 0.54);
  caliper.rotation.x = -0.28;
  wg.add(caliper);

  // Distinct sculpted 3D rim spokes (all 8 styles clearly visible!)
  const rimSpokes = buildRimSpokesGroup(
    style,
    rRim,
    hw,
    outSign,
    rimMat,
    rotorMat,
    caliperMat,
  );
  wg.add(rimSpokes);

  return wg;
}

export function buildDealershipVehicleModel(
  type: DealershipVehicleType,
  paintHex: number,
  options?: {
    rimHex?: number;
    rimStyle?: RimOption['spokeStyle'];
    finish?: 'metallic' | 'gloss' | 'matte';
    spoiler?: SpoilerStyle;
    bumper?: BumperStyle;
    plateText?: string;
    plateStyle?: LicensePlateStyle;
    underglowHex?: number | null;
    versionId?: string;
  },
): VehicleRig {
  const m = getBlueprint(type);
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);
  const deformMeshes: DeformableMesh[] = [];
  const halfW = m.width * 0.5;
  const finish = options?.finish ?? 'metallic';
  const rimHex = options?.rimHex ?? (type === 'tacoma' ? 0x1a1d22 : type === 'artera' ? 0x252830 : type === 'gklass' || type === 'hellcat' ? 0x1e2128 : 0xdbe3ea);
  const rimStyle: RimOption['spokeStyle'] =
    options?.rimStyle ??
    (type === 'artera'
      ? 'multi10'
      : type === 'tacoma'
        ? 'offroad'
        : type === 'escalade'
          ? 'multi10'
          : type === 'hellcat'
            ? 'star5'
            : type === 'gklass'
              ? 'split5'
              : type === 's70'
                ? 'forged_ring'
                : type === 'myvi_rs'
                  ? 'mesh'
                  : 'split5');

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    metalness: finish === 'matte' ? 0.24 : finish === 'gloss' ? 0.16 : 0.78,
    roughness: finish === 'matte' ? 0.58 : finish === 'gloss' ? 0.13 : 0.17,
    clearcoat: finish === 'matte' ? 0.08 : 1.0,
    clearcoatRoughness: finish === 'matte' ? 0.45 : 0.04,
  });

  const trimMat = new THREE.MeshStandardMaterial({ color: 0x15181f, roughness: 0.48, metalness: 0.42 });
  const glossBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x101318,
    roughness: 0.16,
    metalness: 0.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const carbonMat = new THREE.MeshPhysicalMaterial({
    color: 0x15181e,
    roughness: 0.3,
    metalness: 0.5,
    clearcoat: 0.9,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.96, roughness: 0.1 });
  const matteBlackMat = new THREE.MeshStandardMaterial({ color: 0x13151a, roughness: 0.84, metalness: 0.18 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.52, metalness: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.92, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimHex, metalness: 0.92, roughness: 0.16 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c5, metalness: 0.9, roughness: 0.24 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: m.caliperHex, metalness: 0.48, roughness: 0.26 });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d1a28,
    metalness: 0.25,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: m.isHyper ? 0.54 : 0.62,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // ---- 1. SCULPTED LOFTED REALISTIC MAIN BODY ----
  const smoothBodyStations = subdivideStations(m.bodyStations, m.smoothSteps ?? 2);
  const bodyGeo = buildLoftedShell(smoothBodyStations, {
    rearZ: m.cabinRearZ,
    frontZ: m.cabinFrontZ,
    floorY: m.groundClearance + 0.04,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);
  registerDeform(deformMeshes, bodyMesh, 0.45);

  // Dark underbody floor pan sealing the chassis bottom cleanly
  const underLen = m.isPickup ? 3.5 : m.length * 0.86;
  const underZ = m.isPickup ? 0.88 : 0;
  const underTray = new THREE.Mesh(
    new THREE.BoxGeometry(m.width * 0.8, 0.08, underLen),
    matteBlackMat,
  );
  underTray.position.set(0, m.groundClearance - 0.01, underZ);
  bodyGroup.add(underTray);

  // ---- 1B. TRUE HOLLOWED-OUT OPEN PICKUP BED (Takeno Takoma!) ----
  if (m.isPickup) {
    const bedCenterZ = -1.75;
    const bedLen = 1.76;
    const bedInnerW = 1.62;
    const bedFloorY = 0.78;

    // Steel chassis frame rails underneath bed
    [-0.55, 0.55].forEach((fx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 1.9), darkMetalMat);
      rail.position.set(fx, 0.58, bedCenterZ);
      bodyGroup.add(rail);
    });
    // Ribbed dark composite bedliner floor
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(bedInnerW + 0.14, 0.1, bedLen), matteBlackMat);
    bedFloor.position.set(0, bedFloorY, bedCenterZ);
    bedFloor.receiveShadow = true;
    bodyGroup.add(bedFloor);
    for (let r = -3; r <= 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.024, bedLen - 0.12), trimMat);
      rib.position.set(r * 0.2, bedFloorY + 0.06, bedCenterZ);
      bodyGroup.add(rib);
    }
    // Left & right painted outer bed quarter walls + black top caps + inner liners
    [-1, 1].forEach((side) => {
      const qWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, bedLen), paintMat);
      qWall.position.set(side * 0.91, bedFloorY + 0.24, bedCenterZ);
      qWall.castShadow = true;
      bodyGroup.add(qWall);
      const qCap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, bedLen + 0.02), matteBlackMat);
      qCap.position.set(side * 0.91, bedFloorY + 0.49, bedCenterZ);
      bodyGroup.add(qCap);
      const innerLiner = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, bedLen - 0.06), matteBlackMat);
      innerLiner.position.set(side * 0.81, bedFloorY + 0.22, bedCenterZ);
      bodyGroup.add(innerLiner);
      // Wheel-well inner humps inside bed
      const hump = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.72), matteBlackMat);
      hump.position.set(side * 0.68, bedFloorY + 0.15, -m.wheelBaseZ);
      bodyGroup.add(hump);
    });
    // Front bulkhead wall against cab
    const bulkhead = new THREE.Mesh(new THREE.BoxGeometry(bedInnerW + 0.28, 0.48, 0.1), matteBlackMat);
    bulkhead.position.set(0, bedFloorY + 0.24, -0.88);
    bodyGroup.add(bulkhead);
    // Hinged sculpted tailgate
    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(bedInnerW + 0.3, 0.48, 0.12), paintMat);
    tailgate.position.set(0, bedFloorY + 0.24, -2.59);
    tailgate.castShadow = true;
    bodyGroup.add(tailgate);
    const tgCap = new THREE.Mesh(new THREE.BoxGeometry(bedInnerW + 0.32, 0.05, 0.14), matteBlackMat);
    tgCap.position.set(0, bedFloorY + 0.49, -2.59);
    bodyGroup.add(tgCap);
    // Keep pickup bed cleanly open for Tacoma TRD Pro to match the sleek reference profile
  }

  // Side rocker aero skirts / running boards
  [-1, 1].forEach((side) => {
    const skirtMat = m.isHyper ? carbonMat : m.isTallSuv || m.isPickup ? matteBlackMat : glossBlackMat;
    const skirtH = m.isTallSuv || m.isPickup ? 0.065 : 0.075;
    const skirtW = m.isTallSuv || m.isPickup ? 0.2 : 0.09;
    const skirtLen = m.isPickup ? 2.1 : m.wheelBaseZ * 1.46;
    const skirtZ = m.isPickup ? 0.22 : 0;
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(skirtW, skirtH, skirtLen), skirtMat);
    skirt.position.set(
      side * (halfW - (m.isTallSuv || m.isPickup ? 0.02 : 0.04)),
      m.groundClearance + 0.04,
      skirtZ,
    );
    bodyGroup.add(skirt);

    // Subtle brushed side character trim bar on sedans / Escalade / G-Class
    if (!m.isHyper && !m.isPickup) {
      const stripMat =
        type === 'escalade' || type === 'gklass'
          ? chromeMat
          : type === 'myvi_rs'
            ? new THREE.MeshBasicMaterial({ color: 0xdc2626 })
            : glossBlackMat;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, m.length * 0.44), stripMat);
      strip.position.set(side * (halfW - 0.015), m.beltY - 0.24, -0.06);
      bodyGroup.add(strip);
    }
  });

  // Sculpted Wheel Well Arch Liners + Flare Lips (snug around tires, zero ugly floating donuts!)
  const archR = m.wheelRadius + (m.isPickup || m.isBoxy4x4 ? 0.075 : 0.048);
  const archFlareMat = m.isPickup || m.isBoxy4x4 ? matteBlackMat : paintMat;
  [
    [-1, m.wheelBaseZ],
    [1, m.wheelBaseZ],
    [-1, -m.wheelBaseZ],
    [1, -m.wheelBaseZ],
  ].forEach(([side, wz]) => {
    // Dark recessed wheel well backing
    const liner = new THREE.Mesh(
      new THREE.CylinderGeometry(archR + 0.01, archR + 0.01, 0.42, 22, 1, false, 0, Math.PI),
      matteBlackMat,
    );
    liner.rotation.z = Math.PI / 2;
    liner.position.set(side * (m.wheelOffsetX - 0.14), m.wheelRadius + 0.01, wz);
    bodyGroup.add(liner);

    // Sculpted snug outer fender arch lip
    const flareTube = m.isPickup || type === 'hellcat' ? 0.072 : m.isBoxy4x4 ? 0.08 : 0.036;
    const flare = new THREE.Mesh(
      new THREE.TorusGeometry(archR + 0.008, flareTube, 8, 24, Math.PI),
      type === 'gklass' ? paintMat : archFlareMat,
    );
    flare.rotation.y = Math.PI / 2;
    flare.position.set(
      side * (m.wheelOffsetX + (m.isPickup || m.isBoxy4x4 ? 0.065 : type === 'hellcat' ? 0.045 : 0.025)),
      m.wheelRadius + 0.015,
      wz,
    );
    bodyGroup.add(flare);
  });

  // Subtle hood seam reference mesh for crash pop physics (flush with lofted hood crown!)
  const hoodPanel = new THREE.Mesh(
    new THREE.BoxGeometry(m.width * 0.62, 0.03, m.hoodLen * 0.72),
    paintMat,
  );
  hoodPanel.position.set(0, m.beltY - (m.isHyper ? 0.12 : 0.015), m.hoodZ);
  hoodPanel.rotation.x = m.hoodRotX;
  hoodPanel.visible = false; // Lofted shell provides seamless curved hood; kept as rig handle
  bodyGroup.add(hoodPanel);

  // ---- 2. SCULPTED LOFTED GREENHOUSE / ROOF / PILLARS / TEARDROP CANOPY ----
  const roofMat: THREE.Material =
    type === 'artera'
      ? carbonMat
      : m.contrastRoofHex
        ? new THREE.MeshPhysicalMaterial({
            color: m.contrastRoofHex,
            metalness: 0.35,
            roughness: 0.18,
            clearcoat: 1.0,
          })
        : paintMat;

  if (m.isHyper) {
    // Fighter-jet curved teardrop canopy + single center racing wiper + flying buttresses!
    const canopyGeo = new THREE.SphereGeometry(0.84, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.5);
    canopyGeo.scale(0.86, 0.56, 1.54);
    const canopy = new THREE.Mesh(canopyGeo, glassMat);
    canopy.position.set(0, m.beltY - 0.06, 0.18);
    canopy.renderOrder = 2;
    bodyGroup.add(canopy);

    // Signature single centered endurance racing windshield wiper
    const wiper = makeBeamBetween(
      new THREE.Vector3(0.02, m.beltY + 0.04, 1.32),
      new THREE.Vector3(0.06, m.roofY - 0.05, 0.66),
      0.024,
      0.018,
      matteBlackMat,
    );
    bodyGroup.add(wiper);

    // Carbon canopy roof arch frame
    const roofSpine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 1.48), carbonMat);
    roofSpine.position.set(0, m.roofY - 0.02, -0.34);
    roofSpine.rotation.x = -0.14;
    bodyGroup.add(roofSpine);

    // Roof snorkel air intake scoop
    const roofScoop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.42), carbonMat);
    roofScoop.position.set(0, m.roofY + 0.02, -0.02);
    bodyGroup.add(roofScoop);

    // Sculpted flying buttresses framing the exposed V12 engine bay
    [-1, 1].forEach((side) => {
      const buttress = makeBeamBetween(
        new THREE.Vector3(side * 0.52, m.roofY - 0.08, -0.36),
        new THREE.Vector3(side * 0.72, m.beltY + 0.1, -1.96),
        0.13,
        0.18,
        paintMat,
      );
      bodyGroup.add(buttress);
    });

    // Clear glass rear deck window over visible V12 twin-turbo manifold!
    const engineDeck = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.06, 1.05),
      carbonMat,
    );
    engineDeck.position.set(0, m.beltY + 0.04, -1.24);
    bodyGroup.add(engineDeck);
    [-0.24, 0.24].forEach((cx) => {
      const manifold = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.12, 0.88),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.72, roughness: 0.28 }),
      );
      manifold.position.set(cx, m.beltY + 0.09, -1.24);
      bodyGroup.add(manifold);
    });
    for (let i = 0; i < 6; i++) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.02, 0.075), carbonMat);
      louver.position.set(0, m.beltY + 0.19 - i * 0.02, -0.82 - i * 0.17);
      louver.rotation.x = -0.16;
      bodyGroup.add(louver);
    }
  } else {
    // True lofted tumblehome greenhouse glass shell (narrower at roof than beltline!)
    const smoothGlass = subdivideStations(m.glassStations, 2);
    const glassGeo = buildLoftedShell(smoothGlass);
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.renderOrder = 2;
    bodyGroup.add(glassMesh);

    // Sleek crowned body-colored (or contrast-black) roof cap hugging the top of the greenhouse
    const roofW = m.roofW * 0.86;
    const roofGeo = new THREE.BoxGeometry(roofW, 0.075, m.roofLen * 0.92, 6, 1, 6);
    const rPos = roofGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < rPos.count; i++) {
      const x = rPos.getX(i);
      const z = rPos.getZ(i);
      const archX = 1 - Math.pow(x / (roofW * 0.5), 2);
      const archZ = 1 - Math.pow(z / (m.roofLen * 0.46), 2);
      if (rPos.getY(i) > 0) {
        rPos.setY(i, rPos.getY(i) + archX * 0.032 + archZ * 0.018);
      }
    }
    roofGeo.computeVertexNormals();
    const roofMesh = new THREE.Mesh(roofGeo, roofMat);
    roofMesh.position.set(0, m.roofY - 0.02, m.roofZ);
    roofMesh.castShadow = true;
    bodyGroup.add(roofMesh);
    registerDeform(deformMeshes, roofMesh, 0.3);

    // Flush dark glass panoramic sunroof insert
    const sunroof = new THREE.Mesh(
      new THREE.BoxGeometry(roofW * 0.72, 0.024, Math.min(1.2, m.roofLen * 0.48)),
      glossBlackMat,
    );
    sunroof.position.set(0, m.roofY + 0.035, m.roofZ + 0.08);
    bodyGroup.add(sunroof);

    // Shark-fin roof antenna
    if (!m.isBoxy4x4) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 4), roofMat);
      fin.position.set(0, m.roofY + 0.095, m.roofZ - m.roofLen * 0.34);
      fin.scale.set(0.55, 1, 1.8);
      fin.rotation.x = -0.3;
      bodyGroup.add(fin);
    }

    // Precision-fitted A, B, and C Pillars hugging the exact tumblehome angles!
    const gs = m.glassStations;
    const gFront = gs[0];
    const gRoofF = gs[1];
    const gRoofR = gs[gs.length - 2];
    const gRear = gs[gs.length - 1];
    const pillarBMat = m.isTallSuv || m.isBoxy4x4 ? glossBlackMat : glossBlackMat;

    [-1, 1].forEach((side) => {
      // A-pillar (front windshield frame — uses contrast roofMat for TRD Pro Tacoma!)
      const pA = makeBeamBetween(
        new THREE.Vector3(side * gFront.botW * 0.99, gFront.botY + 0.01, gFront.z - 0.02),
        new THREE.Vector3(side * gRoofF.beltW * 0.98, gRoofF.beltY, gRoofF.z),
        0.072,
        0.078,
        m.contrastRoofHex ? roofMat : paintMat,
      );
      bodyGroup.add(pA);

      // B-pillar (gloss-black flush mid-door frame)
      const bZ = (gRoofF.z + gRoofR.z) * 0.5 + 0.08;
      const pB = makeBeamBetween(
        new THREE.Vector3(side * gRoofF.botW * 0.99, gRoofF.botY, bZ),
        new THREE.Vector3(side * gRoofF.beltW * 0.99, gRoofF.beltY, bZ),
        0.045,
        0.14,
        pillarBMat,
      );
      bodyGroup.add(pB);

      // C-pillar (rear roofline frame)
      const pC = makeBeamBetween(
        new THREE.Vector3(side * gRear.botW * 0.99, gRear.botY + 0.01, gRear.z + 0.02),
        new THREE.Vector3(side * gRoofR.beltW * 0.98, gRoofR.beltY, gRoofR.z),
        0.095,
        0.14,
        m.contrastRoofHex ? roofMat : paintMat,
      );
      bodyGroup.add(pC);

      // Chrome / gloss-black window beltline trim strip
      const beltLen = gFront.z - gRear.z - 0.06;
      const beltTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, 0.028, beltLen),
        type === 'escalade' || type === 's70' || type === 'saga' || type === 'vios' ? chromeMat : glossBlackMat,
      );
      beltTrim.position.set(
        side * (gRoofF.botW * 0.99),
        gRoofF.botY + 0.01,
        (gFront.z + gRear.z) * 0.5,
      );
      bodyGroup.add(beltTrim);
    });
  }

  // ---- 3. REALISTIC RHD INTERIOR CABIN ----
  const dashZ = m.isHyper ? 0.56 : m.cabinFrontZ - 0.34;
  const driverX = -0.36;
  const seatZ = m.isHyper ? -0.14 : dashZ - 0.74;
  const cabinAccent =
    options?.underglowHex ??
    (type === 'hellcat' || type === 'myvi_rs' || type === 'city' ? 0xf43f5e : type === 'artera' ? 0x38bdf8 : 0x60a5fa);
  const wsTopZ = m.isHyper ? 0.36 : m.glassStations[1]?.z ?? m.roofZ + m.roofLen * 0.45;
  const { steeringWheel } = buildRealisticInteriorCabin({
    target: bodyGroup,
    width: m.width,
    cabinFrontZ: m.cabinFrontZ,
    cabinRearZ: m.cabinRearZ,
    floorY: m.groundClearance + 0.08,
    dashY: m.beltY - 0.04,
    dashZ,
    roofY: m.roofY,
    wsTopZ,
    driverX,
    seatHex: m.seatHex,
    accentHex: cabinAccent,
    ambientHex: options?.underglowHex ?? (m.isHyper ? 0x38bdf8 : type === 'hellcat' ? 0xf43f5e : 0x38bdf8),
    sportMode: m.isHyper || type === 'hellcat' || type === 'myvi_rs' || type === 's70' || options?.versionId === 'rs',
    isCoupe: type === 'hellcat',
    isHyper: m.isHyper,
    hasRearBench: !m.isHyper && type !== 'hellcat',
    chromeMat,
    pianoMat: glossBlackMat,
  });

  const driverEyeLocal = new THREE.Vector3(
    driverX,
    Math.min(m.roofY - 0.22, (m.beltY - 0.04) + 0.31),
    m.isHyper ? seatZ + 0.02 : dashZ - 0.8,
  );

  // ---- 4. SIDE MIRRORS & DOOR HANDLES ----
  [-1, 1].forEach((side) => {
    const mirror = new THREE.Group();
    mirror.position.set(side * (halfW - 0.02), m.beltY + 0.1, m.cabinFrontZ - 0.32);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.075), trimMat);
    arm.position.x = -side * 0.05;
    mirror.add(arm);
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.095, 0.13),
      m.isHyper ? carbonMat : (type === 'city' && options?.versionId !== 'v') || type === 'myvi_rs' ? glossBlackMat : paintMat,
    );
    cap.position.x = side * 0.06;
    mirror.add(cap);
    bodyGroup.add(mirror);

    const hMat =
      type === 'escalade' || type === 'gklass' || type === 'saga'
        ? chromeMat
        : type === 'city' && options?.versionId === 'v'
          ? paintMat
          : type === 'axia' || type === 'vios' || type === 's70'
            ? paintMat
            : glossBlackMat;
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.18), hMat);
    h1.position.set(side * (halfW - 0.015), m.beltY - 0.14, 0.08);
    bodyGroup.add(h1);
    if (!m.isHyper && type !== 'hellcat') {
      const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.18), hMat);
      h2.position.set(side * (halfW - 0.015), m.beltY - 0.14, -0.78);
      bodyGroup.add(h2);
    }
  });

  // ---- 5. FRONT & REAR BUMPERS ----
  const frontBumper = new THREE.Group();
  frontBumper.position.set(0, 0, m.frontOverhangZ);
  bodyGroup.add(frontBumper);
  const rearBumper = new THREE.Group();
  rearBumper.position.set(0, 0, m.rearOverhangZ);
  bodyGroup.add(rearBumper);

  const headlights: THREE.Mesh[] = [];
  const taillights: THREE.Mesh[] = [];
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeef6ff, emissiveIntensity: 1.55, roughness: 0.08 });
  const drlMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 1.4, roughness: 0.14 });
  const leftSigMat = new THREE.MeshStandardMaterial({ color: 0x4b3510, emissive: 0xf59e0b, emissiveIntensity: 0 });
  const rightSigMat = new THREE.MeshStandardMaterial({ color: 0x4b3510, emissive: 0xf59e0b, emissiveIntensity: 0 });

  // Customizable Malaysian JPJ-style Front & Rear License Plates
  const plateTex = makeLicensePlateTexture(options?.plateText, options?.plateStyle);
  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.32,
    metalness: 0.12,
  });
  const plateFrameMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.35 });
  const makePlateGroup = (isRear: boolean): THREE.Group => {
    const pg = new THREE.Group();
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.135, 0.022), plateFrameMat);
    pg.add(back);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.122), plateMat);
    face.position.z = isRear ? -0.012 : 0.012;
    if (isRear) face.rotation.y = Math.PI;
    pg.add(face);
    return pg;
  };
  const fPlate = makePlateGroup(false);
  const rPlate = makePlateGroup(true);

  // ---- 6. VEHICLE-SPECIFIC REAL-LIFE FRONT & REAR FASCIAS ----
  if (type === 'escalade') {
    // Cadillac Escalade: Towering tapered black mesh shield grille + crest + slim upper LEDs + vertical DRL fangs!
    const grilleTex = makeEscaladeGrilleTex();
    const grilleMat = new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.25, metalness: 0.65 });
    const gFrameShape = new THREE.Shape();
    gFrameShape.moveTo(-0.62, 0.28);
    gFrameShape.lineTo(0.62, 0.28);
    gFrameShape.lineTo(0.5, -0.26);
    gFrameShape.lineTo(-0.5, -0.26);
    gFrameShape.closePath();
    const gFrame = new THREE.Mesh(
      new THREE.ExtrudeGeometry(gFrameShape, { depth: 0.05, bevelEnabled: false }),
      chromeMat,
    );
    gFrame.position.set(0, 0.84, -0.02);
    frontBumper.add(gFrame);

    const gCoreGeo = new THREE.PlaneGeometry(1.12, 0.5);
    // Taper lower corners inward to match shield shape
    const gPos = gCoreGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < gPos.count; i++) {
      if (gPos.getY(i) < 0) gPos.setX(i, gPos.getX(i) * 0.82);
    }
    gCoreGeo.computeVertexNormals();
    const gCore = new THREE.Mesh(gCoreGeo, grilleMat);
    gCore.position.set(0, 0.845, 0.036);
    frontBumper.add(gCore);

    // Lower horizontal black bumper intake + slim chin blade
    const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.17, 0.06), matteBlackMat);
    lowerIntake.position.set(0, 0.45, 0.01);
    frontBumper.add(lowerIntake);
    const chinTrim = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.038, 0.075), glossBlackMat);
    chinTrim.position.set(0, 0.36, 0.018);
    frontBumper.add(chinTrim);

    fPlate.position.set(0, 0.5, 0.048);
    frontBumper.add(fPlate);
    rPlate.position.set(0, 0.88, -0.04);
    rearBumper.add(rPlate);

    [-1, 1].forEach((side) => {
      // Recessed vertical corner bumper housing framing the iconic LED DRL fang
      const fangPocket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.065), glossBlackMat);
      fangPocket.position.set(side * 0.84, 0.72, -0.025);
      frontBumper.add(fangPocket);
      const drlBlade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.5, 0.076), drlMat);
      drlBlade.position.set(side * 0.84, 0.72, -0.014);
      frontBumper.add(drlBlade);

      // Sleek dark-housed horizontal upper LED projector headlight directly flanking top of grille
      const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.092, 0.078), glossBlackMat);
      hlHousing.position.set(side * 0.73, 1.07, -0.028);
      hlHousing.rotation.y = side * -0.18;
      frontBumper.add(hlHousing);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.046, 0.086), hlMat);
      hl.position.set(side * 0.73, 1.075, -0.02);
      hl.rotation.y = side * -0.18;
      frontBumper.add(hl);
      headlights.push(hl);

      // Amber vertical front fender side-marker ahead of front wheel arch
      const fMarker = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.045), amberMat);
      fMarker.position.set(side * (halfW - 0.02), 0.78, m.wheelBaseZ + 0.52);
      bodyGroup.add(fMarker);

      // Towering Escalade rear LED tail-light pillars rising up to roofline
      const tlPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.18, 0.08), tlMat);
      tlPillar.position.set(side * 0.89, 1.24, -0.02);
      rearBumper.add(tlPillar);
      taillights.push(tlPillar);

      // Low-profile chrome luxury roof rails
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.065, 2.85), chromeMat);
      rail.position.set(side * (m.roofW * 0.41), m.roofY + 0.055, m.roofZ);
      bodyGroup.add(rail);

      // Silver running-board edge accent
      const stepTrim = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.028, m.wheelBaseZ * 1.46), chromeMat);
      stepTrim.position.set(side * (halfW + 0.07), m.groundClearance + 0.045, 0);
      bodyGroup.add(stepTrim);

      // Dual chrome rectangular exhaust tips
      const ex = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.12), chromeMat);
      ex.position.set(side * 0.62, 0.48, -0.03);
      rearBumper.add(ex);
    });
  } else if (type === 'hellcat') {
    // Dodge Challenger SRT Hellcat Widebody: F8 twin matte-black stripes + SRT honeycomb grille + quad halo lamps + twin hood scoops!
    const hcGrilleTex = makeHellcatGrilleTex();
    const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.22, 0.07), glossBlackMat);
    grilleBack.position.set(0, 0.64, -0.005);
    frontBumper.add(grilleBack);
    const grilleFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.56, 0.19),
      new THREE.MeshStandardMaterial({ map: hcGrilleTex, roughness: 0.55, metalness: 0.25 }),
    );
    grilleFace.position.set(0, 0.64, 0.033);
    frontBumper.add(grilleFace);

    const lowerMouth = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.18, 0.07), matteBlackMat);
    lowerMouth.position.set(0, 0.37, 0.008);
    frontBumper.add(lowerMouth);

    // Wide sculpted matte-black front chin splitter (clean, matching reference image)
    const chinSplitter = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.044, 0.34), matteBlackMat);
    chinSplitter.position.set(0, 0.23, 0.08);
    frontBumper.add(chinSplitter);

    // Twin matte-black center racing stripes running nose -> hood -> roof -> rear deck!
    [-0.175, 0.175].forEach((sx) => {
      const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.08, 0.28), matteBlackMat);
      noseStripe.position.set(sx, 0.5, -0.01);
      frontBumper.add(noseStripe);

      const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.018, m.hoodLen + 0.14), matteBlackMat);
      hoodStripe.position.set(sx, m.beltY + 0.056, m.hoodZ + 0.02);
      hoodStripe.rotation.x = m.hoodRotX;
      bodyGroup.add(hoodStripe);

      const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.018, m.roofLen * 0.94), matteBlackMat);
      roofStripe.position.set(sx, m.roofY + 0.034, m.roofZ);
      bodyGroup.add(roofStripe);

      const trunkStripe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.018, 0.92), matteBlackMat);
      trunkStripe.position.set(sx, m.beltY + 0.068, -1.96);
      trunkStripe.rotation.x = -0.04;
      bodyGroup.add(trunkStripe);
    });

    [-1, 1].forEach((side) => {
      // Twin crisp recessed circular halo headlights per side
      [0.52, 0.72].forEach((ox) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.014, 10, 24), drlMat);
        ring.position.set(side * ox, 0.64, 0.044);
        frontBumper.add(ring);
        const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.04, 16), matteBlackMat);
        bucket.rotation.x = Math.PI / 2;
        bucket.position.set(side * ox, 0.64, 0.02);
        frontBumper.add(bucket);
        const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 12), hlMat);
        bulb.rotation.x = Math.PI / 2;
        bulb.position.set(side * ox, 0.64, 0.028);
        frontBumper.add(bulb);
        headlights.push(bulb);
      });

      // Signature wide Challenger twin-snorkel matte-black hood air scoops flanking stripes!
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.56), matteBlackMat);
      scoop.position.set(side * 0.42, m.beltY + 0.068, m.hoodZ + 0.06);
      scoop.rotation.x = m.hoodRotX;
      bodyGroup.add(scoop);

      // Amber horizontal rectangular front fender side-marker
      const fMarker = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.036, 0.16), amberMat);
      fMarker.position.set(side * (halfW + 0.015), 0.53, m.wheelBaseZ + 0.54);
      bodyGroup.add(fMarker);

      // Signature wide Challenger racetrack taillights
      const tlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.055), glossBlackMat);
      tlHousing.position.set(side * 0.56, 0.74, -0.01);
      rearBumper.add(tlHousing);
      const tlGlow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.105, 0.068), tlMat);
      tlGlow.position.set(side * 0.56, 0.74, -0.015);
      rearBumper.add(tlGlow);
      taillights.push(tlGlow);

      // Dual wide exhaust tips
      const ex = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.088, 0.14), chromeMat);
      ex.position.set(side * 0.62, 0.36, -0.04);
      rearBumper.add(ex);
    });

    fPlate.position.set(0, 0.44, 0.065);
    frontBumper.add(fPlate);
    rPlate.position.set(0, 0.52, -0.035);
    rearBumper.add(rPlate);
  } else if (type === 'tacoma') {
    // Toyota Tacoma TRD Pro: Hex black mesh grille + white TOYOTA wordmark + LED bar + body-color scoop + twin red tow hooks!
    const tacomaTex = makeTacomaGrilleTex();
    const gFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.4, 0.08), matteBlackMat);
    gFrame.position.set(0, 0.9, 0.005);
    frontBumper.add(gFrame);
    const gFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.35),
      new THREE.MeshStandardMaterial({ map: tacomaTex, roughness: 0.48, metalness: 0.22 }),
    );
    gFace.position.set(0, 0.9, 0.048);
    frontBumper.add(gFace);

    // Lower matte-black front bumper valance + twin horizontal white LED fog strips
    const lowerValance = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 0.1), matteBlackMat);
    lowerValance.position.set(0, 0.56, 0.005);
    frontBumper.add(lowerValance);
    [-0.44, 0.44].forEach((fx) => {
      const fogStrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.04), drlMat);
      fogStrip.position.set(fx, 0.585, 0.045);
      frontBumper.add(fogStrip);
    });

    // Angled matte-black armored skid plate + twin bright red recovery tow hooks!
    const skid = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.2, 0.26), darkMetalMat);
    skid.position.set(0, 0.43, -0.01);
    skid.rotation.x = -0.4;
    frontBumper.add(skid);
    const hookMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.35 });
    [-0.42, 0.42].forEach((hx) => {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.014, 8, 14), hookMat);
      hook.position.set(hx, 0.41, 0.045);
      hook.rotation.y = Math.PI / 2;
      frontBumper.add(hook);
    });

    // Sculpted TRD Pro body-colored hood scoop dome with recessed dark forward mouth!
    const scoopDome = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.088, 0.46), paintMat);
    scoopDome.position.set(0, m.beltY + 0.056, m.hoodZ + 0.02);
    scoopDome.rotation.x = m.hoodRotX;
    bodyGroup.add(scoopDome);
    const scoopMouth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.046, 0.06), matteBlackMat);
    scoopMouth.position.set(0, m.beltY + 0.056, m.hoodZ + 0.23);
    scoopMouth.rotation.x = m.hoodRotX;
    bodyGroup.add(scoopMouth);

    [-1, 1].forEach((side) => {
      // Sculpted smoked LED headlight housings + sharp white L-DRLs
      const hlBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), glossBlackMat);
      hlBox.position.set(side * 0.74, 0.96, -0.025);
      hlBox.rotation.y = side * -0.18;
      frontBumper.add(hlBox);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.055, 0.088), hlMat);
      hl.position.set(side * 0.74, 0.985, -0.018);
      hl.rotation.y = side * -0.18;
      frontBumper.add(hl);
      headlights.push(hl);
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.092), drlMat);
      drl.position.set(side * 0.74, 0.92, -0.014);
      drl.rotation.y = side * -0.18;
      frontBumper.add(drl);

      // Vertical matte-black corner air curtains beneath headlights
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.075), matteBlackMat);
      vent.position.set(side * 0.78, 0.76, -0.018);
      frontBumper.add(vent);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.08), tlMat);
      tl.position.set(side * 0.89, 1.02, -0.01);
      rearBumper.add(tl);
      taillights.push(tl);
    });

    // Rear step steel bumper
    const rStep = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 0.24), matteBlackMat);
    rStep.position.set(0, 0.62, -0.04);
    rearBumper.add(rStep);

    fPlate.position.set(0, 0.69, 0.045);
    frontBumper.add(fPlate);
    rPlate.position.set(0, 0.63, -0.17);
    rearBumper.add(rPlate);
  } else if (type === 'gklass') {
    // Mercedes-AMG G 63: Black Panamericana vertical-slat grille + 3-point chrome star + black tubular wrap-around bull bar + roof rack + hood pods!
    const gTex = makeGClassGrilleTex();
    const gFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.42, 0.07), glossBlackMat);
    gFrame.position.set(0, 0.99, 0.005);
    frontBumper.add(gFrame);
    const gFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.06, 0.38),
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.28, metalness: 0.6 }),
    );
    gFace.position.set(0, 0.99, 0.042);
    frontBumper.add(gFace);

    // 3D Chrome Mercedes 3-pointed star emblem inside ring
    const starRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 10, 24), chromeMat);
    starRing.position.set(0, 0.99, 0.056);
    frontBumper.add(starRing);
    [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((ang) => {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.105, 0.014), chromeMat);
      spoke.position.set(Math.sin(ang) * 0.048, 0.99 + Math.cos(ang) * 0.048, 0.056);
      spoke.rotation.z = -ang;
      frontBumper.add(spoke);
    });

    // Lower black center mesh intake
    const lowerGrid = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.18, 0.06), matteBlackMat);
    lowerGrid.position.set(0, 0.56, 0.008);
    frontBumper.add(lowerGrid);

    // Iconic BLACK tubular wrap-around G 63 bull bar / brush guard!
    const bullBar = new THREE.Group();
    bullBar.position.set(0, 0.72, 0.14);
    const bTop = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.82, 12), glossBlackMat);
    bTop.rotation.z = Math.PI / 2;
    bTop.position.y = 0.08;
    bullBar.add(bTop);
    const bBot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.72, 12), glossBlackMat);
    bBot.rotation.z = Math.PI / 2;
    bBot.position.y = -0.22;
    bullBar.add(bBot);
    [-0.46, 0.46].forEach((bx) => {
      const bVert = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 0.08), glossBlackMat);
      bVert.position.set(bx, -0.06, -0.02);
      bullBar.add(bVert);
    });
    [-0.9, 0.9].forEach((wx) => {
      const wrapSide = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 10), glossBlackMat);
      wrapSide.position.set(wx, -0.07, -0.04);
      bullBar.add(wrapSide);
    });
    frontBumper.add(bullBar);

    [-1, 1].forEach((side) => {
      // Round iconic G-Wagon LED halo headlamps inside body-colored square bezels
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.065), paintMat);
      bezel.position.set(side * 0.74, 0.99, -0.002);
      frontBumper.add(bezel);
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 20), glossBlackMat);
      bucket.rotation.x = Math.PI / 2;
      bucket.position.set(side * 0.74, 0.99, 0.025);
      frontBumper.add(bucket);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.014, 8, 24), drlMat);
      halo.position.set(side * 0.74, 0.99, 0.05);
      frontBumper.add(halo);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.055, 16), hlMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(side * 0.74, 0.99, 0.032);
      frontBumper.add(lens);
      headlights.push(lens);

      // Lower corner intake ducts behind bull bar
      const cornerDuct = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.065), matteBlackMat);
      cornerDuct.position.set(side * 0.68, 0.56, 0.006);
      frontBumper.add(cornerDuct);

      // Iconic top-of-hood protruding turn-signal pods (black base + clear upper lens)!
      const podBase = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.048, 0.16), matteBlackMat);
      podBase.position.set(side * 0.85, m.beltY + 0.035, m.hoodZ + 0.44);
      bodyGroup.add(podBase);
      const podLens = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.042, 0.13), drlMat);
      podLens.position.set(side * 0.85, m.beltY + 0.072, m.hoodZ + 0.43);
      bodyGroup.add(podLens);

      // Horizontal amber front fender marker strip
      const fMarker = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, 0.26), amberMat);
      fMarker.position.set(side * (halfW - 0.015), 1.12, m.wheelBaseZ + 0.42);
      bodyGroup.add(fMarker);

      // Exposed twin chrome SIDE-EXIT AMG exhaust pipes!
      [-0.14, 0.08].forEach((oz) => {
        const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 12), chromeMat);
        sidePipe.rotation.z = Math.PI / 2;
        sidePipe.position.set(side * (halfW + 0.08), 0.34, -0.58 + oz);
        bodyGroup.add(sidePipe);
      });

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.07), tlMat);
      tl.position.set(side * 0.78, 0.74, -0.02);
      rearBumper.add(tl);
      taillights.push(tl);
    });

    // Full-size painted tailgate spare wheel with chrome outer ring
    const spare = new THREE.Group();
    spare.position.set(0, 1.24, -0.17);
    const spareDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 26), paintMat);
    spareDrum.rotation.x = Math.PI / 2;
    spare.add(spareDrum);
    const spareRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 10, 26), chromeMat);
    spareRim.position.z = -0.12;
    spare.add(spareRim);
    rearBumper.add(spare);

    // Black expedition roof rack with side basket rails & cross-slats
    const rackGroup = new THREE.Group();
    rackGroup.position.set(0, m.roofY + 0.055, m.roofZ);
    [-0.82, 0.82].forEach((rx) => {
      const rSide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 2.52), matteBlackMat);
      rSide.position.set(rx, 0.04, 0);
      rackGroup.add(rSide);
    });
    for (let rz = -1.2; rz <= 1.2; rz += 0.48) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.04, 0.08), matteBlackMat);
      slat.position.set(0, 0.02, rz);
      rackGroup.add(slat);
    }
    bodyGroup.add(rackGroup);

    fPlate.position.set(0, 0.56, 0.05);
    frontBumper.add(fPlate);
    rPlate.position.set(0, 0.58, -0.03);
    rearBumper.add(rPlate);
  } else if (type === 'artera') {
    // Astera FLA-27 Hypercar: Carbon hood nostril ducts + razor blade LEDs + sculpted splitter w/ ASTERA text + bronze aero accents!
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb08044, metalness: 0.82, roughness: 0.24 });

    // Massive sculpted carbon front splitter with ASTERA lettering
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.04, 0.54), carbonMat);
    splitter.position.set(0, 0.14, -0.04);
    frontBumper.add(splitter);
    const lipText = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.09),
      new THREE.MeshBasicMaterial({ map: makeArteraLipTex() }),
    );
    lipText.rotation.x = -Math.PI / 2 + 0.12;
    lipText.position.set(0, 0.168, 0.14);
    frontBumper.add(lipText);

    // Tiny centered crest badge on sculpted nose
    const noseCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.015, 6), bronzeMat);
    noseCrest.position.set(0, 0.42, -0.14);
    noseCrest.rotation.x = 0.22;
    frontBumper.add(noseCrest);

    // Deep twin exposed carbon hood air-extractor nostril ducts!
    [-0.2, 0.2].forEach((hx) => {
      const nostril = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.72), carbonMat);
      nostril.position.set(hx, m.beltY - 0.125, m.hoodZ - 0.08);
      nostril.rotation.x = m.hoodRotX + 0.03;
      bodyGroup.add(nostril);
      const ventSlot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.072, 0.32), matteBlackMat);
      ventSlot.position.set(hx, m.beltY - 0.115, m.hoodZ - 0.02);
      ventSlot.rotation.x = m.hoodRotX + 0.03;
      bodyGroup.add(ventSlot);
    });

    [-1, 1].forEach((side) => {
      // Wide recessed carbon front aero intake tunnel
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.16), matteBlackMat);
      intake.position.set(side * 0.56, 0.25, -0.12);
      intake.rotation.y = side * -0.18;
      frontBumper.add(intake);

      // Upturned carbon dive-plane side canards
      const canard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.32), carbonMat);
      canard.position.set(side * 0.96, 0.22, -0.16);
      canard.rotation.z = side * -0.18;
      frontBumper.add(canard);

      // Razor-thin sweeping curved LED blade headlights along outer front fenders
      const hlBlade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.026, 0.1), drlMat);
      hlBlade.position.set(side * 0.64, 0.45, -0.26);
      hlBlade.rotation.y = side * -0.34;
      hlBlade.rotation.x = 0.26;
      hlBlade.rotation.z = side * 0.2;
      frontBumper.add(hlBlade);
      const hlProj = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.052, 0.12), hlMat);
      hlProj.position.set(side * 0.72, 0.51, -0.34);
      hlProj.rotation.y = side * -0.32;
      frontBumper.add(hlProj);
      headlights.push(hlProj);

      // Front fender carbon wheel-arch louver vents
      for (let g = 0; g < 3; g++) {
        const gill = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.04), carbonMat);
        gill.position.set(side * 0.76, 0.75 - g * 0.012, m.wheelBaseZ + 0.06 - g * 0.09);
        gill.rotation.x = 0.12;
        bodyGroup.add(gill);
      }

      // Sculpted carbon side skirt + bronze FLA-27 aero fin
      const skirtBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.88), carbonMat);
      skirtBlade.position.set(side * (halfW - 0.06), 0.44, -0.36);
      skirtBlade.rotation.y = side * 0.1;
      bodyGroup.add(skirtBlade);
      const bronzeFin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.06, 0.24), bronzeMat);
      bronzeFin.position.set(side * (halfW - 0.01), 0.3, 0.72);
      bodyGroup.add(bronzeFin);
    });

    // Continuous full-width hypercar rear laser LED lightbar
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.055, 0.07), tlMat);
    tailBar.position.set(0, 0.68, -0.02);
    rearBumper.add(tailBar);
    taillights.push(tailBar);

    // Massive multi-strake F1 rear carbon diffuser + center rain light
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 0.34), carbonMat);
    diffuser.position.set(0, 0.26, -0.02);
    rearBumper.add(diffuser);
    for (let s = -3; s <= 3; s++) {
      const strake = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.26, 0.38), carbonMat);
      strake.position.set(s * 0.22, 0.26, -0.04);
      rearBumper.add(strake);
    }
    // Quad high-mounted center titanium exhausts
    [-0.18, -0.06, 0.06, 0.18].forEach((ex) => {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.16, 12), chromeMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(ex, 0.52, -0.06);
      rearBumper.add(tip);
    });
    fPlate.position.set(0, 0.27, 0.18);
    frontBumper.add(fPlate);
    rPlate.position.set(0, 0.44, -0.05);
    rearBumper.add(rPlate);
  } else {
    // =========================================================================
    // 6 COMPLETELY UNIQUE REAL-LIFE FRONT & REAR FASCIAS FOR RAHMAH AUTO
    // =========================================================================
    if (type === 'saga') {
      // PROTON SAGA — Wide gloss-black vertical-tooth grille + sweeping silver Ethereal Bow + flush smoked LED headlamps + clean horizontal lower slats
      const sagaGrille = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, 0.22),
        new THREE.MeshBasicMaterial({ map: makeSagaGrilleTex() }),
      );
      sagaGrille.position.set(0, 0.635, 0.052);
      frontBumper.add(sagaGrille);
      const sagaFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, 0.065), glossBlackMat);
      sagaFrame.position.set(0, 0.635, 0.015);
      frontBumper.add(sagaFrame);
      // Lower horizontal black intake + outer fog-intake slats
      const lowerAir = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.125, 0.065), matteBlackMat);
      lowerAir.position.set(0, 0.39, 0.012);
      frontBumper.add(lowerAir);
      [-0.03, 0.025].forEach((ly) => {
        const lBar = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.014, 0.072), trimMat);
        lBar.position.set(0, 0.39 + ly, 0.018);
        frontBumper.add(lBar);
      });
      // Thin dark lower chin spoiler edge
      const sagaChin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.032, 0.12), matteBlackMat);
      sagaChin.position.set(0, 0.265, 0.025);
      frontBumper.add(sagaChin);
      [-1, 1].forEach((side) => {
        // Flush sharp smoked horizontal LED headlamps integrated cleanly with grille edge
        const hlHouse = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.105, 0.075), glossBlackMat);
        hlHouse.position.set(side * 0.65, 0.67, -0.02);
        hlHouse.rotation.y = side * -0.18;
        hlHouse.rotation.z = side * -0.05;
        frontBumper.add(hlHouse);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.065, 0.08), hlMat);
        hl.position.set(side * 0.64, 0.67, -0.012);
        hl.rotation.y = side * -0.18;
        hl.rotation.z = side * -0.05;
        frontBumper.add(hl);
        headlights.push(hl);
        const drl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.018, 0.084), drlMat);
        drl.position.set(side * 0.64, 0.632, -0.01);
        drl.rotation.y = side * -0.18;
        frontBumper.add(drl);
        // Clean dark outer corner intake louver
        const fogPocket = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.115, 0.065), matteBlackMat);
        fogPocket.position.set(side * 0.67, 0.39, 0.004);
        frontBumper.add(fogPocket);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.075), tlMat);
        tl.position.set(side * 0.56, 0.78, -0.018);
        rearBumper.add(tl);
        taillights.push(tl);
      });
      const garn = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.036, 0.075), chromeMat);
      garn.position.set(0, 0.79, -0.02);
      rearBumper.add(garn);
    } else if (type === 'axia') {
      // PERODUA AXIA — Angular dark upper grille w/ straight silver cross-bar + Perodua emblem + bold triangular 3-dot LED fog pockets!
      const axiaGrilleBack = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.19, 0.065), glossBlackMat);
      axiaGrilleBack.position.set(0, 0.61, 0.015);
      frontBumper.add(axiaGrilleBack);
      const axiaGrilleFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.02, 0.17),
        new THREE.MeshBasicMaterial({ map: makeAxiaGrilleTex() }),
      );
      axiaGrilleFace.position.set(0, 0.61, 0.052);
      frontBumper.add(axiaGrilleFace);
      // Lower smiling radiator slot & sculpted black front splitter lip
      const lowerMouth = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.125, 0.065), matteBlackMat);
      lowerMouth.position.set(0, 0.365, 0.012);
      frontBumper.add(lowerMouth);
      const axiaLip = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.038, 0.15), glossBlackMat);
      axiaLip.position.set(0, 0.255, 0.032);
      frontBumper.add(axiaLip);
      // Short roof whip antenna
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.22, 6), matteBlackMat);
      ant.position.set(0, m.roofY + 0.1, m.roofZ - m.roofLen * 0.38);
      ant.rotation.x = -0.35;
      bodyGroup.add(ant);
      [-1, 1].forEach((side) => {
        // Bold matte-black triangular outer fog pockets with 3-dot horizontal white LED strips!
        const fogHouse = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.068), matteBlackMat);
        fogHouse.position.set(side * 0.69, 0.44, -0.008);
        fogHouse.rotation.z = side * -0.18;
        frontBumper.add(fogHouse);
        for (let d = -1; d <= 1; d++) {
          const ledDot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.08), drlMat);
          ledDot.position.set(side * 0.69 + d * 0.044, 0.445, 0.0);
          frontBumper.add(ledDot);
        }
        // Swept smoked headlamps with crisp bottom white DRL bar
        const hlBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.115, 0.075), glossBlackMat);
        hlBack.position.set(side * 0.59, 0.665, -0.018);
        hlBack.rotation.y = side * -0.22;
        hlBack.rotation.z = side * 0.08;
        frontBumper.add(hlBack);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.082), hlMat);
        hl.position.set(side * 0.59, 0.675, -0.01);
        hl.rotation.y = side * -0.22;
        hl.rotation.z = side * 0.08;
        frontBumper.add(hl);
        headlights.push(hl);
        const botDrl = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.02, 0.086), drlMat);
        botDrl.position.set(side * 0.59, 0.625, -0.008);
        botDrl.rotation.y = side * -0.22;
        botDrl.rotation.z = side * 0.08;
        frontBumper.add(botDrl);
        // Black side skirts matching reference photo
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 1.98), glossBlackMat);
        skirt.position.set(side * (halfW + 0.01), m.groundClearance + 0.025, 0.0);
        bodyGroup.add(skirt);
        // Tall upright Axia hatch corner taillights
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.075), tlMat);
        tl.position.set(side * 0.64, 0.86, -0.018);
        rearBumper.add(tl);
        taillights.push(tl);
      });
      const rWing = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.05, 0.16), paintMat);
      rWing.position.set(0, m.roofY + 0.01, m.roofZ - m.roofLen * 0.48 - 0.05);
      rWing.rotation.x = -0.14;
      bodyGroup.add(rWing);
    } else if (type === 'myvi_rs') {
      // PERODUA MYVI — Sculpted dark trapezoidal grille w/ chrome bars + Perodua emblem + vertical LED fang DRLs + black lip w/ SILVER center chin bar!
      const myviBack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 0.07), glossBlackMat);
      myviBack.position.set(0, 0.6, 0.014);
      frontBumper.add(myviBack);
      const myviFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.12, 0.2),
        new THREE.MeshBasicMaterial({ map: makeMyviGrilleTex() }),
      );
      myviFace.position.set(0, 0.6, 0.052);
      frontBumper.add(myviFace);
      // Lower black intake grille
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 0.068), matteBlackMat);
      mouth.position.set(0, 0.39, 0.012);
      frontBumper.add(mouth);
      // Gloss-black lower front lip + iconic SILVER center chin bar from reference photo!
      const myviLip = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.045, 0.15), glossBlackMat);
      myviLip.position.set(0, 0.255, 0.032);
      frontBumper.add(myviLip);
      const silverChin = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.03, 0.16), chromeMat);
      silverChin.position.set(0, 0.252, 0.04);
      frontBumper.add(silverChin);
      [-1, 1].forEach((side) => {
        // Signature vertical LED FANG DRL blades recessed into bumper cheeks
        const fangHousing = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.072), glossBlackMat);
        fangHousing.position.set(side * 0.72, 0.43, -0.008);
        fangHousing.rotation.z = side * 0.12;
        frontBumper.add(fangHousing);
        const fangLed = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.22, 0.082), drlMat);
        fangLed.position.set(side * 0.72, 0.43, 0.004);
        fangLed.rotation.z = side * 0.12;
        frontBumper.add(fangLed);
        // Swept smoked sharp headlamps flanking upper grille edge
        const hlBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.095, 0.076), glossBlackMat);
        hlBack.position.set(side * 0.63, 0.655, -0.018);
        hlBack.rotation.y = side * -0.18;
        hlBack.rotation.z = side * -0.12;
        frontBumper.add(hlBack);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.056, 0.082), hlMat);
        hl.position.set(side * 0.63, 0.66, -0.01);
        hl.rotation.y = side * -0.18;
        hl.rotation.z = side * -0.12;
        frontBumper.add(hl);
        headlights.push(hl);
        // Black side skirts
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 2.08), glossBlackMat);
        skirt.position.set(side * (halfW + 0.015), m.groundClearance + 0.025, 0.0);
        bodyGroup.add(skirt);
        // Wide L-wrap rear taillights
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.075), tlMat);
        tl.position.set(side * 0.62, 0.85, -0.018);
        rearBumper.add(tl);
        taillights.push(tl);
      });
      // Subtle gloss-black roof edge spoiler
      const rWing = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.055, 0.24), glossBlackMat);
      rWing.position.set(0, m.roofY + 0.01, m.roofZ - m.roofLen * 0.48 - 0.06);
      rWing.rotation.x = -0.16;
      bodyGroup.add(rWing);
    } else if (type === 's70') {
      // PROTON S70 — Wide chrome-framed studded diamond grille + angular chrome-framed triangular side vents + gloss-black front aero lip + sunroof!
      const s70Back = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.28, 0.068), chromeMat);
      s70Back.position.set(0, 0.56, 0.01);
      frontBumper.add(s70Back);
      const s70Face = new THREE.Mesh(
        new THREE.PlaneGeometry(1.2, 0.25),
        new THREE.MeshBasicMaterial({ map: makeS70GrilleTex() }),
      );
      s70Face.position.set(0, 0.56, 0.048);
      frontBumper.add(s70Face);
      // Aggressive gloss-black front aero splitter lip
      const aeroLip = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.05, 0.19), glossBlackMat);
      aeroLip.position.set(0, 0.245, 0.04);
      frontBumper.add(aeroLip);
      // Lower horizontal intake beneath license plate
      const lowSlot = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.11, 0.064), matteBlackMat);
      lowSlot.position.set(0, 0.34, 0.012);
      frontBumper.add(lowSlot);
      // Tinted panoramic sunroof glass panel
      const sunroof = new THREE.Mesh(
        new THREE.BoxGeometry(1.06, 0.025, 0.66),
        glossBlackMat,
      );
      sunroof.position.set(0, m.roofY + 0.014, m.roofZ + 0.28);
      bodyGroup.add(sunroof);
      [-1, 1].forEach((side) => {
        // Bold angular triangular CHROME-FRAMED black side intake vents!
        const triFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.068), chromeMat);
        triFrame.position.set(side * 0.74, 0.43, -0.008);
        triFrame.rotation.z = side * -0.26;
        frontBumper.add(triFrame);
        const triCore = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.19, 0.076), glossBlackMat);
        triCore.position.set(side * 0.75, 0.425, -0.002);
        triCore.rotation.z = side * -0.26;
        frontBumper.add(triCore);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.088), glossBlackMat);
        blade.position.set(side * 0.7, 0.44, 0.008);
        frontBumper.add(blade);
        // Ultra-slim segmented LED headlamps with crisp brow DRL
        const hlBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.085, 0.075), glossBlackMat);
        hlBack.position.set(side * 0.66, 0.675, -0.018);
        hlBack.rotation.y = side * -0.14;
        frontBumper.add(hlBack);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.048, 0.082), hlMat);
        hl.position.set(side * 0.66, 0.67, -0.01);
        hl.rotation.y = side * -0.14;
        frontBumper.add(hl);
        headlights.push(hl);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.018, 0.086), drlMat);
        brow.position.set(side * 0.66, 0.71, -0.008);
        brow.rotation.y = side * -0.14;
        frontBumper.add(brow);
        // Gloss-black side skirts
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.06, 2.38), glossBlackMat);
        skirt.position.set(side * (halfW + 0.015), m.groundClearance + 0.025, 0.0);
        bodyGroup.add(skirt);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.085, 0.075), tlMat);
        tl.position.set(side * 0.6, 0.8, -0.018);
        rearBumper.add(tl);
        taillights.push(tl);
      });
      // Iconic connected full-width S70 LED rear lightbar!
      const lightbar = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.8, 0.042, 0.078), tlMat);
      lightbar.position.set(0, 0.8, -0.02);
      rearBumper.add(lightbar);
      taillights.push(lightbar);
    } else if (type === 'vios') {
      // TOYOTA VIOS — Massive tall trapezoidal SLATTED lower mouth + ultra-slim dark nose bridge + oval Toyota emblem + sharp L-DRLs!
      const mouthBack = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.35, 0.07), glossBlackMat);
      mouthBack.position.set(0, 0.43, 0.012);
      frontBumper.add(mouthBack);
      const mouthTex = new THREE.Mesh(
        new THREE.PlaneGeometry(1.26, 0.33),
        new THREE.MeshBasicMaterial({ map: makeViosGrilleTex() }),
      );
      mouthTex.position.set(0, 0.43, 0.05);
      frontBumper.add(mouthTex);
      // Ultra-slim dark nose bridge connecting headlights
      const noseSlit = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.044, 0.078), glossBlackMat);
      noseSlit.position.set(0, 0.67, 0.018);
      frontBumper.add(noseSlit);
      const ovalBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.036, 18), chromeMat);
      ovalBadge.scale.set(1.32, 0.82, 1);
      ovalBadge.rotation.x = Math.PI / 2;
      ovalBadge.position.set(0, 0.668, 0.052);
      frontBumper.add(ovalBadge);
      [-1, 1].forEach((side) => {
        // Dark vertical outer bumper corner vents
        const cornerVent = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.19, 0.068), matteBlackMat);
        cornerVent.position.set(side * 0.74, 0.41, -0.012);
        cornerVent.rotation.z = side * -0.14;
        frontBumper.add(cornerVent);
        // Slim angular headlights with crisp L-shaped glowing DRL
        const hlBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.078, 0.076), glossBlackMat);
        hlBack.position.set(side * 0.63, 0.675, -0.02);
        hlBack.rotation.y = side * -0.22;
        frontBumper.add(hlBack);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.048, 0.082), hlMat);
        hl.position.set(side * 0.63, 0.68, -0.012);
        hl.rotation.y = side * -0.22;
        frontBumper.add(hl);
        headlights.push(hl);
        const lDrl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.086), drlMat);
        lDrl.position.set(side * 0.61, 0.638, -0.008);
        lDrl.rotation.y = side * -0.22;
        frontBumper.add(lDrl);
        // Clean slim horizontal rear lamps + dark trunk bar
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.082, 0.075), tlMat);
        tl.position.set(side * 0.58, 0.78, -0.018);
        rearBumper.add(tl);
        taillights.push(tl);
      });
      const vGarn = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.04, 0.075), glossBlackMat);
      vGarn.position.set(0, 0.78, -0.02);
      rearBumper.add(vGarn);
    } else if (type === 'city') {
      // HONDA CITY RS / MODULO — Gloss-black honeycomb upper grille w/ red RS badge + full-width bright LED eyebrow bar + H emblem + vertical triangular black corner ducts!
      const isRs = options?.versionId !== 'v';
      const upperBack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.145, 0.075), glossBlackMat);
      upperBack.position.set(0, 0.615, 0.016);
      frontBumper.add(upperBack);
      const upperFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.14, 0.13),
        new THREE.MeshBasicMaterial({ map: makeCityGrilleTex(isRs) }),
      );
      upperFace.position.set(0, 0.615, 0.056);
      frontBumper.add(upperFace);
      // Thin full-width bright LED / chrome eyebrow bar above the honeycomb grille
      const eyebrowBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.026, 0.086),
        isRs ? drlMat : chromeMat,
      );
      eyebrowBar.position.set(0, 0.695, 0.026);
      frontBumper.add(eyebrowBar);
      // Centered dark-chrome Honda H emblem directly above the eyebrow bar
      const hOuter = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.084, 0.042),
        isRs ? trimMat : chromeMat,
      );
      hOuter.position.set(0, 0.735, 0.052);
      frontBumper.add(hOuter);
      // Trapezoidal honeycomb lower intake
      const lowBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.19, 0.066), glossBlackMat);
      lowBack.position.set(0, 0.39, 0.012);
      frontBumper.add(lowBack);
      const lowFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.08, 0.175),
        new THREE.MeshBasicMaterial({ map: makeCityGrilleTex(false) }),
      );
      lowFace.position.set(0, 0.39, 0.048);
      frontBumper.add(lowFace);
      [-1, 1].forEach((side) => {
        // Sharp vertical triangular black corner air ducts flanking the lower bumper!
        const triDuct = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.072), glossBlackMat);
        triDuct.position.set(side * 0.72, 0.42, -0.008);
        triDuct.rotation.z = side * 0.18;
        frontBumper.add(triDuct);
        // Razor-slim smoked LED headlamps inline with the eyebrow bar
        const hlBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.072, 0.074), glossBlackMat);
        hlBack.position.set(side * 0.64, 0.665, -0.018);
        hlBack.rotation.y = side * -0.14;
        frontBumper.add(hlBack);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.036, 0.082), hlMat);
        hl.position.set(side * 0.64, 0.675, -0.01);
        hl.rotation.y = side * -0.14;
        frontBumper.add(hl);
        headlights.push(hl);
        // Signature 3D Z-ribbon rear LED taillights
        const tlOuter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.095, 0.076), tlMat);
        tlOuter.position.set(side * 0.58, 0.79, -0.018);
        rearBumper.add(tlOuter);
        taillights.push(tlOuter);
        const tlHook = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.076), tlMat);
        tlHook.position.set(side * 0.74, 0.75, -0.018);
        rearBumper.add(tlHook);
      });
    }

    // Crisp customizable front & rear Malaysian plates on every Rahmah car
    fPlate.position.set(0, 0.34, 0.052);
    frontBumper.add(fPlate);
    rPlate.position.set(0, 0.54, -0.025);
    rearBumper.add(rPlate);

    // Lower rear diffuser & chrome exhaust tips
    const diff = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.7, 0.14, 0.1), glossBlackMat);
    diff.position.set(0, 0.36, -0.015);
    rearBumper.add(diff);
    const tips = type === 's70' || type === 'city' ? [-0.48, 0.48] : [0.46];
    tips.forEach((tx) => {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 12), chromeMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(tx, 0.34, -0.055);
      rearBumper.add(tip);
    });
  }

  // Turn signal indicator strips
  [-1, 1].forEach((side) => {
    const sMat = side === -1 ? leftSigMat : rightSigMat;
    const fSig = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.08), sMat);
    fSig.position.set(side * (halfW * 0.76), m.isHyper ? 0.46 : 0.68, -0.01);
    frontBumper.add(fSig);
    const rSig = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.08), sMat);
    rSig.position.set(side * (halfW * 0.76), m.isHyper ? 0.66 : 0.76, -0.025);
    rearBumper.add(rSig);
  });

  // ---- 7. TUNABLE FRONT/REAR BUMPER BODY-KIT OPTIONS (stock / sport / aggressive / offroad) ----
  const activeBumper: BumperStyle = options?.bumper ?? 'stock';
  const bumperAccentMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const bumperSportGroup = new THREE.Group();
  const sFrontLip = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.96, 0.048, 0.28), carbonMat);
  sFrontLip.position.set(0, m.groundClearance - 0.02, 0.08);
  frontBumper.add(bumperSportGroup);
  bumperSportGroup.add(sFrontLip);
  [-1, 1].forEach((side) => {
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.26), carbonMat);
    winglet.position.set(side * (halfW * 0.96), m.groundClearance + 0.05, 0.06);
    bumperSportGroup.add(winglet);
  });
  const sRearDiff = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.84, 0.14, 0.22), carbonMat);
  sRearDiff.position.set(0, m.groundClearance + 0.08, m.rearOverhangZ - m.frontOverhangZ - 0.06);
  bumperSportGroup.add(sRearDiff);
  bumperSportGroup.visible = activeBumper === 'sport';

  const bumperAggressiveGroup = new THREE.Group();
  const aSplitter = new THREE.Mesh(new THREE.BoxGeometry(m.width * 1.06, 0.05, 0.44), carbonMat);
  aSplitter.position.set(0, m.groundClearance - 0.03, 0.14);
  bumperAggressiveGroup.add(aSplitter);
  const aRedStrip = new THREE.Mesh(new THREE.BoxGeometry(m.width * 1.06, 0.018, 0.04), bumperAccentMat);
  aRedStrip.position.set(0, m.groundClearance - 0.025, 0.35);
  bumperAggressiveGroup.add(aRedStrip);
  [-1, 1].forEach((side) => {
    // Support rods connecting splitter to bumper
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), chromeMat);
    rod.position.set(side * 0.42, m.groundClearance + 0.06, 0.22);
    rod.rotation.x = 0.2;
    bumperAggressiveGroup.add(rod);
    // Double dive-plane aero canards
    [0.18, 0.3].forEach((cy) => {
      const canard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.26), carbonMat);
      canard.position.set(side * (halfW * 0.96), m.groundClearance + cy, 0.04);
      canard.rotation.z = side * 0.32;
      bumperAggressiveGroup.add(canard);
    });
  });
  const aRearZ = m.rearOverhangZ - m.frontOverhangZ - 0.1;
  const aRearDiff = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.94, 0.22, 0.3), carbonMat);
  aRearDiff.position.set(0, m.groundClearance + 0.1, aRearZ);
  bumperAggressiveGroup.add(aRearDiff);
  for (let s = -3; s <= 3; s++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.24, 0.34), carbonMat);
    fin.position.set(s * (m.width * 0.11), m.groundClearance + 0.1, aRearZ - 0.02);
    bumperAggressiveGroup.add(fin);
  }
  const aRearRed = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.94, 0.02, 0.04), bumperAccentMat);
  aRearRed.position.set(0, m.groundClearance + 0.2, aRearZ - 0.14);
  bumperAggressiveGroup.add(aRearRed);
  bumperAggressiveGroup.visible = activeBumper === 'aggressive';
  frontBumper.add(bumperAggressiveGroup);

  const bumperOffroadGroup = new THREE.Group();
  const barW = m.width * 0.86;
  const bashBar = new THREE.Mesh(new THREE.BoxGeometry(barW, 0.18, 0.24), matteBlackMat);
  bashBar.position.set(0, m.groundClearance + 0.14, 0.14);
  bumperOffroadGroup.add(bashBar);
  const bullTop = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, barW * 0.84, 12), matteBlackMat);
  bullTop.rotation.z = Math.PI / 2;
  bullTop.position.set(0, m.groundClearance + 0.44, 0.18);
  bumperOffroadGroup.add(bullTop);
  [-0.36, 0.36].forEach((bx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 10), matteBlackMat);
    leg.position.set(bx, m.groundClearance + 0.28, 0.18);
    bumperOffroadGroup.add(leg);
    // Rally amber auxiliary LED pods!
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 14), matteBlackMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(bx * 0.72, m.groundClearance + 0.3, 0.22);
    bumperOffroadGroup.add(pod);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 12), amberMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(bx * 0.72, m.groundClearance + 0.3, 0.26);
    bumperOffroadGroup.add(lens);
  });
  const oSkid = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.62, 0.16, 0.26), chromeMat);
  oSkid.position.set(0, m.groundClearance + 0.03, 0.04);
  oSkid.rotation.x = -0.38;
  bumperOffroadGroup.add(oSkid);
  const oRearStep = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.94, 0.18, 0.26), matteBlackMat);
  oRearStep.position.set(0, m.groundClearance + 0.14, m.rearOverhangZ - m.frontOverhangZ - 0.12);
  bumperOffroadGroup.add(oRearStep);
  [-0.5, 0.5].forEach((hx) => {
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 12), bumperAccentMat);
    hook.position.set(hx, m.groundClearance + 0.08, m.rearOverhangZ - m.frontOverhangZ - 0.24);
    bumperOffroadGroup.add(hook);
  });
  bumperOffroadGroup.visible = activeBumper === 'offroad';
  frontBumper.add(bumperOffroadGroup);

  // ---- 7A. VERSION-SPECIFIC SPECIAL BODY KIT PACKAGES (OPRUS SHOWROOM!) ----
  const vid = options?.versionId;
  if (vid && type === 'escalade') {
    if (vid === 'esv') {
      // Sport Platinum: Blackout Sport Kit — dark front brow, gloss-black side blades & smoked lower trim
      const blkBrow = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.055, 0.09), glossBlackMat);
      blkBrow.position.set(0, 1.13, 0.01);
      frontBumper.add(blkBrow);
      [-1, 1].forEach((side) => {
        const sportBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 2.3), glossBlackMat);
        sportBlade.position.set(side * (halfW + 0.01), 0.44, -0.05);
        bodyGroup.add(sportBlade);
        const cornerFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.12), glossBlackMat);
        cornerFin.position.set(side * 0.94, 0.42, 0.02);
        frontBumper.add(cornerFin);
      });
    } else if (vid === 'v_series') {
      // V-Apex Supercharged: V-Apex Wide Track — cyan/red accent splitter, hood heat vents & quad rear strakes
      const vGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const vRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.026, 0.06), vGlowMat);
      vBar.position.set(0, 0.3, 0.32);
      frontBumper.add(vBar);
      [-0.45, 0.45].forEach((vx) => {
        const hVent = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.46), carbonMat);
        hVent.position.set(vx, m.beltY + 0.052, m.hoodZ + 0.02);
        hVent.rotation.x = m.hoodRotX;
        bodyGroup.add(hVent);
      });
      [-1, 1].forEach((side) => {
        const badge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.22), vRedMat);
        badge.position.set(side * (halfW + 0.015), 0.96, m.wheelBaseZ - 0.56);
        bodyGroup.add(badge);
        const vSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 2.7), carbonMat);
        vSkirt.position.set(side * (halfW + 0.08), m.groundClearance + 0.02, 0);
        bodyGroup.add(vSkirt);
      });
    }
  } else if (vid && type === 'hellcat') {
    if (vid === 'redeye') {
      // Redeye Widebody: Crimson glowing grille accents + red stripe highlights + side aero blades
      const redAccentMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const redGrilleBar = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.024, 0.085), redAccentMat);
      redGrilleBar.position.set(0, 0.54, 0.02);
      frontBumper.add(redGrilleBar);
      [-0.175, 0.175].forEach((sx) => {
        const redPin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.024, m.hoodLen + 0.15), redAccentMat);
        redPin.position.set(sx, m.beltY + 0.065, m.hoodZ + 0.02);
        redPin.rotation.x = m.hoodRotX;
        bodyGroup.add(redPin);
      });
      [-1, 1].forEach((side) => {
        const redEye = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.055, 0.2), redAccentMat);
        redEye.position.set(side * (halfW + 0.025), 0.72, m.wheelBaseZ - 0.52);
        bodyGroup.add(redEye);
        const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 2.35), carbonMat);
        sideSkirt.position.set(side * (halfW + 0.02), m.groundClearance + 0.02, 0);
        bodyGroup.add(sideSkirt);
      });
    } else if (vid === 'demon') {
      // Last Call 1025: Drag-Spec Demon GT — raised massive carbon blower cowl scoop + amber splitter trim!
      const dragAmberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.13, 0.88), carbonMat);
      cowl.position.set(0, m.beltY + 0.095, m.hoodZ - 0.08);
      cowl.rotation.x = m.hoodRotX;
      bodyGroup.add(cowl);
      const cowlMouth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.075, 0.08), matteBlackMat);
      cowlMouth.position.set(0, m.beltY + 0.1, m.hoodZ + 0.34);
      bodyGroup.add(cowlMouth);
      const dragLip = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.028, 0.08), dragAmberMat);
      dragLip.position.set(0, 0.24, 0.26);
      frontBumper.add(dragLip);
      [-0.55, 0.55].forEach((rx) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 8), chromeMat);
        strut.position.set(rx, 0.35, 0.22);
        strut.rotation.x = 0.24;
        frontBumper.add(strut);
      });
    }
  } else if (vid && type === 'tacoma') {
    if (vid === 'trd_offroad') {
      // Overland Expedition: Roof rack tray + bed sport rollbar + amber hood ditch pods!
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.07, 1.38), matteBlackMat);
      rack.position.set(0, m.roofY + 0.06, m.roofZ);
      bodyGroup.add(rack);
      [-0.78, 0.78].forEach((bx) => {
        const leg = makeBeamBetween(
          new THREE.Vector3(bx, 1.28, -0.98),
          new THREE.Vector3(bx * 0.96, 1.82, -1.04),
          0.065,
          0.065,
          matteBlackMat,
        );
        bodyGroup.add(leg);
        const brace = makeBeamBetween(
          new THREE.Vector3(bx, 1.26, -1.82),
          new THREE.Vector3(bx * 0.96, 1.78, -1.06),
          0.05,
          0.05,
          matteBlackMat,
        );
        bodyGroup.add(brace);
        // Ditch light pod at base of A-pillar
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.09), matteBlackMat);
        pod.position.set(bx, m.beltY + 0.09, m.cabinFrontZ + 0.06);
        bodyGroup.add(pod);
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.03), amberMat);
        lens.position.set(bx, m.beltY + 0.09, m.cabinFrontZ + 0.11);
        bodyGroup.add(lens);
      });
      const rollTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.075, 0.08), matteBlackMat);
      rollTop.position.set(0, 1.82, -1.04);
      bodyGroup.add(rollTop);
    } else if (vid === 'trd_pro') {
      // Baja Desert Trophy: Roof LED lightbar + angled chase cage + orange recovery boards!
      const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4, metalness: 0.2 });
      const barHousing = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.085, 0.12), matteBlackMat);
      barHousing.position.set(0, m.roofY + 0.09, m.cabinFrontZ - 0.36);
      bodyGroup.add(barHousing);
      const barLed = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.045, 0.04), drlMat);
      barLed.position.set(0, m.roofY + 0.09, m.cabinFrontZ - 0.29);
      bodyGroup.add(barLed);
      [-0.76, 0.76].forEach((bx) => {
        const chaseBar = makeBeamBetween(
          new THREE.Vector3(bx * 0.96, 1.84, -0.98),
          new THREE.Vector3(bx, 1.28, -2.42),
          0.06,
          0.06,
          matteBlackMat,
        );
        bodyGroup.add(chaseBar);
        // Orange recovery traction boards mounted on bed sides
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 1.05), orangeMat);
        board.position.set(bx * 1.18, 1.28, -1.78);
        bodyGroup.add(board);
      });
    }
  } else if (vid && type === 'gklass') {
    if (vid === 'g63') {
      // Night Package V8: Gold/bronze lower aero accents & side pinstripe bars
      const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.22 });
      const fGold = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.036, 0.12), goldTrimMat);
      fGold.position.set(0, 0.39, 0.16);
      frontBumper.add(fGold);
      [-1, 1].forEach((side) => {
        const gLine = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.038, 2.75), goldTrimMat);
        gLine.position.set(side * (halfW + 0.01), 0.96, -0.18);
        bodyGroup.add(gLine);
      });
    } else if (vid === 'g63_apex') {
      // Mansory Wide Carbon: Exposed carbon hood dome + LED roof visor + gold aero blades!
      const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.22 });
      const mScoop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.11, 0.86), carbonMat);
      mScoop.position.set(0, m.beltY + 0.075, m.hoodZ + 0.02);
      mScoop.rotation.x = m.hoodRotX;
      bodyGroup.add(mScoop);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.12, 0.24), carbonMat);
      visor.position.set(0, m.roofY + 0.11, m.cabinFrontZ - 0.16);
      bodyGroup.add(visor);
      const visorLed = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.04, 0.04), drlMat);
      visorLed.position.set(0, m.roofY + 0.11, m.cabinFrontZ - 0.03);
      bodyGroup.add(visorLed);
      [-1, 1].forEach((side) => {
        const flareBlade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 2.55), goldTrimMat);
        flareBlade.position.set(side * (halfW + 0.09), 0.44, -0.02);
        bodyGroup.add(flareBlade);
      });
    }
  } else if (vid && type === 'artera') {
    if (vid === 'corsa') {
      // Corsa Endurance Aero: LMP carbon dorsal shark-fin spine + gold side aero blades!
      const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.82, roughness: 0.22 });
      const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 1.48), carbonMat);
      dorsal.position.set(0, m.roofY - 0.04, -1.24);
      dorsal.rotation.x = -0.14;
      bodyGroup.add(dorsal);
      const dorsalLip = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.032, 1.48), goldTrimMat);
      dorsalLip.position.set(0, m.roofY + 0.13, -1.24);
      dorsalLip.rotation.x = -0.14;
      bodyGroup.add(dorsalLip);
      [-1, 1].forEach((side) => {
        const aeroBlade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 1.65), goldTrimMat);
        aeroBlade.position.set(side * (halfW + 0.03), 0.22, -0.1);
        bodyGroup.add(aeroBlade);
      });
    } else if (vid === 'xx') {
      // Apex XX Unlimited: Rose-crimson glowing aero trim + tall roof snorkel + double-deck XX rear wing!
      const xxMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
      const fTrim = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.025, 0.05), xxMat);
      fTrim.position.set(0, 0.155, 0.24);
      frontBumper.add(fTrim);
      const snorkel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.62), carbonMat);
      snorkel.position.set(0, m.roofY + 0.12, -0.12);
      bodyGroup.add(snorkel);
      const topFlap = new THREE.Mesh(new THREE.BoxGeometry(m.width * 1.1, 0.038, 0.22), xxMat);
      topFlap.position.set(0, m.beltY + 0.62, m.rearOverhangZ + 0.12);
      topFlap.rotation.x = 0.2;
      bodyGroup.add(topFlap);
      [-1, 1].forEach((side) => {
        const sideGlow = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 1.85), xxMat);
        sideGlow.position.set(side * (halfW + 0.04), 0.2, 0);
        bodyGroup.add(sideGlow);
      });
    }
  } else if (vid && type === 'saga') {
    if (vid === 'standard') {
      // Classic Fleet Trim: subtle silver door molding strips + whip antenna
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.01, 0.22, 6), matteBlackMat);
      ant.position.set(0, m.roofY + 0.1, m.roofZ - m.roofLen * 0.36);
      ant.rotation.x = -0.3;
      bodyGroup.add(ant);
      [-1, 1].forEach((side) => {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.026, 2.0), chromeMat);
        strip.position.set(side * (halfW + 0.008), 0.52, -0.06);
        bodyGroup.add(strip);
      });
    } else if (vid === 'premium') {
      // R3 Street Aero: gloss-black front splitter w/ red stripe + black side skirts + black mirror caps + black rear valance
      const r3Red = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const redEdge = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.022, 0.06), r3Red);
      redEdge.position.set(0, 0.255, 0.16);
      frontBumper.add(redEdge);
      const r3RearBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.082), glossBlackMat);
      r3RearBar.position.set(0, 0.79, -0.02);
      rearBumper.add(r3RearBar);
      [-1, 1].forEach((side) => {
        const r3Skirt = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.062, 2.15), glossBlackMat);
        r3Skirt.position.set(side * (halfW + 0.018), m.groundClearance + 0.022, 0.0);
        bodyGroup.add(r3Skirt);
        const r3Pin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 2.12), r3Red);
        r3Pin.position.set(side * (halfW + 0.06), m.groundClearance + 0.022, 0.0);
        bodyGroup.add(r3Pin);
        const blkCap = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.1, 0.14), glossBlackMat);
        blkCap.position.set(side * (halfW + 0.045), m.beltY + 0.1, m.cabinFrontZ - 0.32);
        bodyGroup.add(blkCap);
      });
    }
  } else if (vid && type === 'axia') {
    if (vid === 'av') {
      // AV GearUp Active: contrast gloss-black roof, black mirror caps & teal-accent side skirt winglets!
      const tealAccent = new THREE.MeshBasicMaterial({ color: 0x14b8a6 });
      const blkRoof = new THREE.Mesh(new THREE.BoxGeometry(m.roofW * 0.98, 0.04, m.roofLen * 0.96), glossBlackMat);
      blkRoof.position.set(0, m.roofY + 0.008, m.roofZ);
      bodyGroup.add(blkRoof);
      const frontPin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.022, 0.06), tealAccent);
      frontPin.position.set(0, 0.255, 0.11);
      frontBumper.add(frontPin);
      [-1, 1].forEach((side) => {
        const blkCap = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.1, 0.14), glossBlackMat);
        blkCap.position.set(side * (halfW + 0.045), m.beltY + 0.1, m.cabinFrontZ - 0.32);
        bodyGroup.add(blkCap);
        const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.34), glossBlackMat);
        winglet.position.set(side * (halfW + 0.045), m.groundClearance + 0.04, -0.78);
        bodyGroup.add(winglet);
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 1.98), tealAccent);
        pin.position.set(side * (halfW + 0.05), m.groundClearance + 0.022, 0.0);
        bodyGroup.add(pin);
      });
    }
  } else if (vid && type === 'myvi_rs') {
    if (vid === 'av_gearup') {
      // GearUp Sport Aero: crimson lip accents, silver side-skirt blade & extended gloss-black roof fin
      const redGear = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const frontRed = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.024, 0.06), redGear);
      frontRed.position.set(0, 0.275, 0.12);
      frontBumper.add(frontRed);
      [-1, 1].forEach((side) => {
        const silverBlade = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.024, 2.04), chromeMat);
        silverBlade.position.set(side * (halfW + 0.06), m.groundClearance + 0.032, 0.0);
        bodyGroup.add(silverBlade);
        const spat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.24), glossBlackMat);
        spat.position.set(side * (halfW + 0.02), m.groundClearance + 0.05, m.wheelBaseZ - 0.56);
        bodyGroup.add(spat);
      });
    } else if (vid === 'king_edition') {
      // King Touge Widebody: vented carbon hood scoop, gold lip stripe, yellow fogs & wide side flares!
      const goldAccent = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.085, 0.68), carbonMat);
      scoop.position.set(0, m.beltY + 0.055, m.hoodZ + 0.02);
      scoop.rotation.x = m.hoodRotX;
      bodyGroup.add(scoop);
      const goldLip = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.026, 0.07), goldAccent);
      goldLip.position.set(0, 0.255, 0.18);
      frontBumper.add(goldLip);
      [-1, 1].forEach((side) => {
        const yFog = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.088), goldAccent);
        yFog.position.set(side * 0.72, 0.43, 0.01);
        yFog.rotation.z = side * 0.12;
        frontBumper.add(yFog);
        const wideSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.065, 2.15), carbonMat);
        wideSkirt.position.set(side * (halfW + 0.05), m.groundClearance + 0.02, 0.0);
        bodyGroup.add(wideSkirt);
        const gStripe = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.022, 2.15), goldAccent);
        gStripe.position.set(side * (halfW + 0.11), m.groundClearance + 0.02, 0.0);
        bodyGroup.add(gStripe);
      });
    }
  } else if (vid && type === 's70') {
    if (vid === 'executive') {
      // Executive Touring: clean chrome side sill trim accent bars
      [-1, 1].forEach((side) => {
        const chrSill = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.028, 2.34), chromeMat);
        chrSill.position.set(side * (halfW + 0.056), m.groundClearance + 0.03, 0.0);
        bodyGroup.add(chrSill);
      });
    } else if (vid === 'flagship') {
      // Flagship X Aero: sleek black front lip winglets + subtle trunk ducktail edge
      const duckEdge = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.72, 0.042, 0.14), glossBlackMat);
      duckEdge.position.set(0, m.beltY + 0.055, m.rearOverhangZ + 0.14);
      duckEdge.rotation.x = -0.35;
      bodyGroup.add(duckEdge);
      [-1, 1].forEach((side) => {
        const cornerWing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.22), glossBlackMat);
        cornerWing.position.set(side * (halfW + 0.015), 0.285, 0.04);
        frontBumper.add(cornerWing);
      });
    } else if (vid === 'contikiller_r') {
      // ContiKiller R Track: black contrast roof + carbon hood vents + red splitter stripe + side aero blades!
      const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const blkRoof = new THREE.Mesh(new THREE.BoxGeometry(m.roofW * 0.98, 0.04, m.roofLen * 0.96), carbonMat);
      blkRoof.position.set(0, m.roofY + 0.012, m.roofZ);
      bodyGroup.add(blkRoof);
      [-0.42, 0.42].forEach((vx) => {
        const hVent = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.44), carbonMat);
        hVent.position.set(vx, m.beltY + 0.05, m.hoodZ + 0.02);
        hVent.rotation.x = m.hoodRotX;
        bodyGroup.add(hVent);
      });
      const rEdge = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.024, 0.07), redMat);
      rEdge.position.set(0, 0.245, 0.16);
      frontBumper.add(rEdge);
      [-1, 1].forEach((side) => {
        const rSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 2.42), carbonMat);
        rSkirt.position.set(side * (halfW + 0.05), m.groundClearance + 0.02, 0.0);
        bodyGroup.add(rSkirt);
        const rLine = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 2.4), redMat);
        rLine.position.set(side * (halfW + 0.1), m.groundClearance + 0.02, 0.0);
        bodyGroup.add(rLine);
      });
    }
  } else if (vid && type === 'vios') {
    if (vid === 'g_grs') {
      // GR-S Dynamic Aero: contrast black roof, black mirror caps, red GR splitter line & black side skirts
      const grRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const blkRoof = new THREE.Mesh(new THREE.BoxGeometry(m.roofW * 0.98, 0.04, m.roofLen * 0.96), glossBlackMat);
      blkRoof.position.set(0, m.roofY + 0.01, m.roofZ);
      bodyGroup.add(blkRoof);
      const grLip = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.024, 0.065), grRed);
      grLip.position.set(0, 0.255, 0.14);
      frontBumper.add(grLip);
      const grBadge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.04), grRed);
      grBadge.position.set(0.46, 0.54, 0.056);
      frontBumper.add(grBadge);
      [-1, 1].forEach((side) => {
        const blkCap = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.1, 0.14), glossBlackMat);
        blkCap.position.set(side * (halfW + 0.045), m.beltY + 0.1, m.cabinFrontZ - 0.32);
        bodyGroup.add(blkCap);
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 2.24), glossBlackMat);
        skirt.position.set(side * (halfW + 0.02), m.groundClearance + 0.025, 0.0);
        bodyGroup.add(skirt);
        const redPin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 2.2), grRed);
        redPin.position.set(side * (halfW + 0.066), m.groundClearance + 0.025, 0.0);
        bodyGroup.add(redPin);
      });
    }
  } else if (vid && type === 'city') {
    if (vid === 'rs_ehev') {
      // Modulo RS Aero (matches reference photo!): sculpted BODY-COLORED Modulo front corner spats, deep side skirts, rear skirt & dark window rain visors!
      const frontSpat = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.065, 0.16), paintMat);
      frontSpat.position.set(0, 0.245, 0.045);
      frontBumper.add(frontSpat);
      const blackCenterLip = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.04, 0.175), glossBlackMat);
      blackCenterLip.position.set(0, 0.238, 0.05);
      frontBumper.add(blackCenterLip);
      const rearSkirt = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.94, 0.08, 0.14), paintMat);
      rearSkirt.position.set(0, 0.295, -0.025);
      rearBumper.add(rearSkirt);
      [-1, 1].forEach((side) => {
        // Deep sculpted body-color Modulo side skirts
        const modSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.095, 2.28), paintMat);
        modSkirt.position.set(side * (halfW + 0.03), m.groundClearance + 0.028, 0.0);
        bodyGroup.add(modSkirt);
        // Rear corner Modulo winglet fin
        const modSpat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.24), paintMat);
        modSpat.position.set(side * (halfW + 0.028), m.groundClearance + 0.075, -0.96);
        bodyGroup.add(modSpat);
        // Dark smoked window rain visors along upper doorframe
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 1.48), glossBlackMat);
        visor.position.set(side * (m.roofW * 0.51), m.roofY - 0.05, m.roofZ + 0.02);
        visor.rotation.z = side * 0.2;
        bodyGroup.add(visor);
        // Subtle front fender chrome 'CITY' garnish blade
        const fBadge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.22), chromeMat);
        fBadge.position.set(side * (halfW + 0.015), m.beltY + 0.01, m.cabinFrontZ - 0.18);
        bodyGroup.add(fBadge);
      });
    }
  }

  // ---- 7B. TUNABLE REAR SPOILER OPTIONS (stock / lip / ducktail / gt / roof_wing) ----
  const activeSpoiler: SpoilerStyle = options?.spoiler ?? 'stock';

  const lipSpoiler = new THREE.Group();
  lipSpoiler.position.set(0, m.beltY + (m.isHatch ? 0.0 : 0.04), m.rearOverhangZ + 0.16);
  lipSpoiler.add(new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.78, 0.05, 0.18), carbonMat));
  lipSpoiler.visible = activeSpoiler === 'lip';
  bodyGroup.add(lipSpoiler);

  const ducktailSpoiler = new THREE.Group();
  ducktailSpoiler.position.set(0, m.beltY + 0.06, m.rearOverhangZ + 0.12);
  const dtBlade = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.86, 0.16, 0.28), paintMat);
  dtBlade.rotation.x = -0.58;
  dtBlade.position.set(0, 0.07, -0.05);
  ducktailSpoiler.add(dtBlade);
  const dtLip = new THREE.Mesh(new THREE.BoxGeometry(m.width * 0.87, 0.04, 0.08), carbonMat);
  dtLip.position.set(0, 0.145, -0.145);
  ducktailSpoiler.add(dtLip);
  ducktailSpoiler.visible = activeSpoiler === 'ducktail';
  bodyGroup.add(ducktailSpoiler);

  const gtSpoiler = new THREE.Group();
  gtSpoiler.position.set(0, m.beltY + (m.isHyper ? 0.08 : 0.04), m.rearOverhangZ + 0.22);
  const wingW = m.width * (m.isHyper ? 1.06 : 0.96);
  const wingH = m.isHyper ? 0.38 : 0.34;
  const wingEndplateMat =
    type === 'artera'
      ? new THREE.MeshStandardMaterial({ color: 0xb08044, metalness: 0.82, roughness: 0.24 })
      : carbonMat;
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.046, 0.32), carbonMat);
  wingBlade.position.y = wingH;
  wingBlade.rotation.x = 0.14;
  gtSpoiler.add(wingBlade);
  [-0.44, 0.44].forEach((px) => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.045, wingH + 0.06, 0.18), wingEndplateMat);
    pylon.position.set(px, wingH * 0.5, 0.04);
    if (type === 'artera') pylon.rotation.x = -0.22;
    gtSpoiler.add(pylon);
  });
  [-wingW * 0.5, wingW * 0.5].forEach((ex) => {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.22, 0.44), wingEndplateMat);
    endplate.position.set(ex, wingH - 0.02, 0.0);
    gtSpoiler.add(endplate);
  });
  gtSpoiler.visible = activeSpoiler === 'gt';
  bodyGroup.add(gtSpoiler);

  const roofWingSpoiler = new THREE.Group();
  roofWingSpoiler.position.set(0, m.roofY + 0.04, m.roofZ - m.roofLen * 0.46 - 0.14);
  const rwBlade = new THREE.Mesh(new THREE.BoxGeometry(m.roofW * 1.04, 0.055, 0.34), carbonMat);
  rwBlade.position.y = 0.14;
  rwBlade.rotation.x = -0.18;
  roofWingSpoiler.add(rwBlade);
  [-m.roofW * 0.38, m.roofW * 0.38].forEach((rx) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.28), paintMat);
    fin.position.set(rx, 0.07, 0.04);
    roofWingSpoiler.add(fin);
  });
  roofWingSpoiler.visible = activeSpoiler === 'roof_wing';
  bodyGroup.add(roofWingSpoiler);

  const underglowMat = new THREE.MeshBasicMaterial({
    color: options?.underglowHex ?? 0x38bdf8,
    transparent: true,
    opacity: options?.underglowHex ? 0.42 : 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const underglowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(m.width * 1.14, m.length * 0.92),
    underglowMat,
  );
  underglowMesh.rotation.x = -Math.PI / 2;
  underglowMesh.position.y = 0.05;
  underglowMesh.visible = Boolean(options?.underglowHex);
  group.add(underglowMesh);

  // ---- 8. DETAILED 4 WHEELS (grounded cleanly at y = 0, rims 100% open & distinct!) ----
  const wheels: THREE.Object3D[] = [];
  const offroad = type === 'tacoma' || type === 'gklass';
  [
    [-m.wheelOffsetX, m.wheelBaseZ, false, m.tireWidth],
    [m.wheelOffsetX, m.wheelBaseZ, true, m.tireWidth],
    [-m.wheelOffsetX, -m.wheelBaseZ, false, m.rearTireWidth ?? m.tireWidth],
    [m.wheelOffsetX, -m.wheelBaseZ, true, m.rearTireWidth ?? m.tireWidth],
  ].forEach(([wx, wz, right, tw]) => {
    const wg = buildDetailedWheel(
      m.wheelRadius,
      tw as number,
      m.wheelRimRatio,
      tireMat,
      rimMat,
      rotorMat,
      caliperMat,
      darkMetalMat,
      rimStyle,
      right as boolean,
      offroad,
    );
    wg.position.set(wx as number, m.wheelRadius, wz as number);
    group.add(wg);
    wheels.push(wg);
  });

  return {
    group,
    bodyGroup,
    wheels,
    headlights,
    taillights,
    paintMat,
    glassMat,
    rimMat,
    leftSigMat,
    rightSigMat,
    underglowMat,
    underglowMesh,
    lipSpoiler,
    gtSpoiler,
    ducktailSpoiler,
    roofWingSpoiler,
    bumperSportGroup,
    bumperAggressiveGroup,
    bumperOffroadGroup,
    plateMat,
    steeringWheel,
    driverEyeLocal,
    hoodPanel,
    hoodRestY: m.beltY - (m.isHyper ? 0.12 : 0.015),
    hoodRestRotX: m.hoodRotX,
    frontBumper,
    frontBumperRestZ: m.frontOverhangZ,
    rearBumper,
    rearBumperRestZ: m.rearOverhangZ,
    defaultPaintHex: paintHex,
    deformMeshes,
    width: m.width,
    length: m.length,
  };
}

/** Modern architectural glass-curtain Dealership Exterior Building */
export function buildDealershipExterior(dealershipId: DealershipId): THREE.Group {
  const g = new THREE.Group();
  const isOprus = dealershipId === 'oprus';
  const accentHex = isOprus ? 0xd4af37 : 0x10b981;
  const frameHex = isOprus ? 0x14171f : 0xf1f5f9;
  const floorHex = isOprus ? 0x1c1f26 : 0xe2e8f0;

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.24, 34),
    new THREE.MeshStandardMaterial({ color: floorHex, roughness: 0.45, metalness: 0.25 }),
  );
  pad.position.set(0, 0.12, 2);
  pad.receiveShadow = true;
  g.add(pad);

  const backCore = new THREE.Mesh(
    new THREE.BoxGeometry(28, 9.6, 20),
    new THREE.MeshStandardMaterial({ color: frameHex, roughness: 0.55, metalness: isOprus ? 0.45 : 0.15 }),
  );
  backCore.position.set(0, 4.9, -3);
  backCore.castShadow = true;
  backCore.receiveShadow = true;
  g.add(backCore);

  const glassFacade = new THREE.Mesh(
    new THREE.BoxGeometry(26.6, 7.6, 0.35),
    new THREE.MeshPhysicalMaterial({
      color: isOprus ? 0x2b2416 : 0x12382c,
      emissive: isOprus ? 0x574318 : 0x064e3b,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.35,
      transparent: true,
      opacity: 0.72,
    }),
  );
  glassFacade.position.set(0, 4.1, 7.08);
  g.add(glassFacade);

  const mullionMat = new THREE.MeshStandardMaterial({ color: isOprus ? 0x262933 : 0x334155, metalness: 0.6, roughness: 0.35 });
  for (let x = -12; x <= 12; x += 4) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.24, 7.8, 0.48), mullionMat);
    mullion.position.set(x, 4.1, 7.12);
    g.add(mullion);
  }

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(31, 0.9, 9.5),
    new THREE.MeshStandardMaterial({ color: isOprus ? 0x111318 : 0x0f172a, roughness: 0.38, metalness: 0.5 }),
  );
  canopy.position.set(0, 8.6, 8.2);
  canopy.castShadow = true;
  g.add(canopy);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(31.2, 0.24, 0.22),
    new THREE.MeshBasicMaterial({ color: accentHex }),
  );
  trim.position.set(0, 8.2, 12.95);
  g.add(trim);

  [-13.8, 13.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 8.4, 12), mullionMat);
    pillar.position.set(px, 4.2, 11.4);
    g.add(pillar);
  });

  const signTex = makeTextCanvasTex(
    isOprus ? 'OPRUS SHOWROOM' : 'RAHMAH AUTO',
    isOprus ? 'EXOTIC · LUXURY SUV · OFF-ROAD' : 'AFFORDABLE DAILY CARS · FREE CLAIM',
    isOprus ? '#0f1116' : '#064e3b',
    isOprus ? '#fef3c7' : '#ffffff',
    isOprus ? '#d4af37' : '#10b981',
  );
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 4.2),
    new THREE.MeshBasicMaterial({ map: signTex }),
  );
  signMesh.position.set(0, 11.3, 12.1);
  g.add(signMesh);

  const signBack = new THREE.Mesh(
    new THREE.BoxGeometry(18.6, 4.7, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 }),
  );
  signBack.position.set(0, 11.3, 11.7);
  g.add(signBack);

  const pod = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.8, 0.36, 24),
    new THREE.MeshStandardMaterial({ color: isOprus ? 0x161920 : 0x334155, roughness: 0.3, metalness: 0.5 }),
  );
  pod.position.set(-7.5, 0.32, 12.5);
  g.add(pod);
  const podRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.55, 0.08, 8, 32),
    new THREE.MeshBasicMaterial({ color: accentHex }),
  );
  podRing.rotation.x = Math.PI / 2;
  podRing.position.set(-7.5, 0.5, 12.5);
  g.add(podRing);

  const heroPreview = buildDealershipVehicleModel(
    isOprus ? 'artera' : 'city',
    isOprus ? 0x686e75 : 0xf1f5f9,
    {
      spoiler: isOprus ? 'gt' : 'lip',
      bumper: isOprus ? 'stock' : 'sport',
      versionId: isOprus ? 'stradale' : 'rs_ehev',
      rimStyle: isOprus ? 'multi10' : 'multi10',
      rimHex: isOprus ? 0x252830 : 0x1c2026,
    },
  );
  heroPreview.group.position.set(-7.5, 0.5, 12.5);
  heroPreview.group.rotation.y = 0.55;
  g.add(heroPreview.group);

  const sidePreview = buildDealershipVehicleModel(
    isOprus ? 'gklass' : 's70',
    isOprus ? 0xc8bca8 : 0x8f1d24,
    {
      finish: 'metallic',
      bumper: isOprus ? 'stock' : 'sport',
      versionId: isOprus ? 'g550' : 'flagship',
      rimStyle: isOprus ? 'split5' : 'split5',
      rimHex: isOprus ? 0x1e2128 : 0x1f242c,
    },
  );
  sidePreview.group.position.set(8.2, 0.24, 12.2);
  sidePreview.group.rotation.y = -0.52;
  g.add(sidePreview.group);

  return g;
}

/** Dedicated luxury / bright automotive showroom interior with rotating turntable stage & wheel lighting */
export function buildShowroomInterior(
  dealershipId: DealershipId,
  _textures: ProceduralTexturePack,
): { rig: InteriorRoomRig; turntable: THREE.Group } {
  const isOprus = dealershipId === 'oprus';
  const group = new THREE.Group();
  const baseY = -120;
  const centerX = isOprus ? 360 : -360;
  const centerZ = isOprus ? -360 : 360;
  group.position.set(centerX, baseY, centerZ);
  group.visible = false;

  const accentHex = isOprus ? 0xd4af37 : 0x10b981;
  const wallHex = isOprus ? 0x12151c : 0xeef2f6;
  const floorHex = isOprus ? 0x161922 : 0xf1f5f9;

  const fCanvas = document.createElement('canvas');
  fCanvas.width = 512;
  fCanvas.height = 512;
  const fctx = fCanvas.getContext('2d')!;
  fctx.fillStyle = isOprus ? '#161922' : '#eef2f6';
  fctx.fillRect(0, 0, 512, 512);
  fctx.strokeStyle = isOprus ? 'rgba(212,175,55,0.12)' : 'rgba(15,23,42,0.08)';
  fctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    fctx.beginPath();
    fctx.moveTo(i, 0);
    fctx.lineTo(i, 512);
    fctx.stroke();
    fctx.beginPath();
    fctx.moveTo(0, i);
    fctx.lineTo(512, i);
    fctx.stroke();
  }
  const fTex = new THREE.CanvasTexture(fCanvas);
  fTex.wrapS = THREE.RepeatWrapping;
  fTex.wrapT = THREE.RepeatWrapping;
  fTex.repeat.set(6, 6);
  fTex.colorSpace = THREE.SRGBColorSpace;

  const floorMat = new THREE.MeshStandardMaterial({
    color: floorHex,
    roughness: isOprus ? 0.16 : 0.24,
    metalness: isOprus ? 0.42 : 0.12,
    map: fTex,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(46, 42), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    color: wallHex,
    roughness: isOprus ? 0.65 : 0.55,
    side: THREE.DoubleSide,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(46, 13), wallMat);
  backWall.position.set(0, 6.5, -18);
  group.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(42, 13), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-22, 6.5, 0);
  group.add(leftWall);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(42, 13), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(22, 6.5, 0);
  group.add(rightWall);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 42),
    new THREE.MeshBasicMaterial({ color: isOprus ? 0x0b0d12 : 0xcbd5e1 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 12.2;
  group.add(ceiling);

  const softboxMat = new THREE.MeshBasicMaterial({ color: isOprus ? 0xfff8e7 : 0xffffff });
  [-6.5, 0, 6.5].forEach((ox) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 14), softboxMat);
    strip.position.set(ox, 11.4, -1);
    group.add(strip);
  });

  const brandTex = makeTextCanvasTex(
    isOprus ? 'OPRUS SHOWROOM' : 'RAHMAH AUTO',
    isOprus ? 'KUALA LUMPUR · BESPOKE GALLERY' : 'MALAYSIA · AFFORDABLE MOTORS',
    isOprus ? '#0f1218' : '#065f46',
    isOprus ? '#fde68a' : '#ffffff',
    isOprus ? '#d4af37' : '#34d399',
  );
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 4.6),
    new THREE.MeshBasicMaterial({ map: brandTex }),
  );
  banner.position.set(0, 6.2, -17.6);
  group.add(banner);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(6.6, 0.08, 8, 64),
    new THREE.MeshBasicMaterial({ color: accentHex }),
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.set(0, 0.06, 0);
  group.add(outerRing);

  const turntable = new THREE.Group();
  turntable.position.set(0, 0, 0);
  group.add(turntable);

  const stage = new THREE.Mesh(
    new THREE.CylinderGeometry(4.6, 4.9, 0.28, 48),
    new THREE.MeshStandardMaterial({
      color: isOprus ? 0x0e1116 : 0xffffff,
      roughness: 0.14,
      metalness: isOprus ? 0.55 : 0.18,
    }),
  );
  stage.position.y = 0.14;
  stage.receiveShadow = true;
  turntable.add(stage);

  const stageGlow = new THREE.Mesh(
    new THREE.TorusGeometry(4.66, 0.055, 8, 64),
    new THREE.MeshBasicMaterial({ color: accentHex }),
  );
  stageGlow.rotation.x = Math.PI / 2;
  stageGlow.position.y = 0.26;
  turntable.add(stageGlow);

  // Overhead softbox halo ring framing the turntable car
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(5.2, 0.14, 8, 48),
    new THREE.MeshBasicMaterial({ color: isOprus ? 0xfff3d1 : 0xffffff }),
  );
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.set(0, 10.6, 0);
  group.add(haloRing);

  // Bright studio key, rim, fill, AND low wheel-highlight lights (decay=0 so cars never go dark!)
  const mainLight = new THREE.PointLight(isOprus ? 0xfff7e6 : 0xffffff, isOprus ? 2.4 : 2.2, 65, 0);
  mainLight.position.set(6.5, 9.2, 8.5);
  mainLight.visible = true;
  group.add(mainLight);

  const fillLight = new THREE.PointLight(isOprus ? 0xf5d77f : 0x6ee7b7, 1.15, 50, 0);
  fillLight.position.set(-10, 4.8, -6);
  group.add(fillLight);

  const frontFill = new THREE.PointLight(0xffffff, 1.65, 50, 0);
  frontFill.position.set(-7.5, 5.2, 9.5);
  group.add(frontFill);

  // Low wheel/body-side rim highlight light
  const wheelLight = new THREE.PointLight(0xffffff, 1.35, 34, 0);
  wheelLight.position.set(5.6, 1.8, 4.2);
  group.add(wheelLight);

  return {
    turntable,
    rig: {
      group,
      light: mainLight,
      floorY: baseY,
      centerX,
      centerZ,
      halfW: 20,
      halfD: 18,
      spawnX: centerX,
      spawnZ: centerZ + 11,
      exitX: centerX,
      exitZ: centerZ + 16,
    },
  };
}
