import * as THREE from 'three';
import {
  BERJAYA_TS_POS,
  LOT_10_POS,
  PAVILION_KL_POS,
  PETRONAS_POS,
  TRX_MALL_POS,
} from './cityLayout';

export interface MallBazaarSite {
  id: string;
  name: string;
  /** World center of the outdoor plaza strip */
  x: number;
  z: number;
  /** Orientation angle around Y (0 = stalls line up along X facing +Z street) */
  rotY: number;
  /** Number of food/craft/workshop stalls in this plaza */
  stallCount: number;
  /** Primary awning accent color */
  accentHex: number;
  /** Banner text for the featured outdoor workshop */
  workshopLabel: string;
}

/** Major Kuala Lumpur shopping malls hosting outdoor stalls, workshops & dense shopper crowds */
export const MAJOR_MALL_BAZAARS: MallBazaarSite[] = [
  { id: 'pavilion', name: 'Pavilion KL', x: PAVILION_KL_POS.x, z: PAVILION_KL_POS.z + 18.5, rotY: 0, stallCount: 5, accentHex: 0xb91c1c, workshopLabel: 'LANTERN WORKSHOP' },
  { id: 'suria_klcc', name: 'Suria KLCC', x: PETRONAS_POS.x, z: PETRONAS_POS.z + 24.5, rotY: 0, stallCount: 6, accentHex: 0x0f766e, workshopLabel: 'CNY ART STUDIO' },
  { id: 'trx', name: 'The Exchange TRX', x: TRX_MALL_POS.x, z: TRX_MALL_POS.z + 19.0, rotY: 0, stallCount: 5, accentHex: 0x1d4ed8, workshopLabel: 'CRAFT WORKSHOP' },
  { id: 'lot10', name: 'Lot 10', x: LOT_10_POS.x, z: LOT_10_POS.z + 16.5, rotY: 0, stallCount: 4, accentHex: 0x15803d, workshopLabel: 'CALLIGRAPHY BOOTH' },
  { id: 'berjaya_ts', name: 'Berjaya Times Square', x: BERJAYA_TS_POS.x, z: BERJAYA_TS_POS.z + 18.8, rotY: 0, stallCount: 5, accentHex: 0xc2410c, workshopLabel: 'FOOD & DIY FAIR' },
  { id: 'sungei_wang', name: 'Sungei Wang Plaza', x: -82, z: 105.5, rotY: 0, stallCount: 4, accentHex: 0xbe123c, workshopLabel: 'BAZAAR WORKSHOP' },
  { id: 'low_yat', name: 'Plaza Low Yat', x: -30, z: 165.0, rotY: 0, stallCount: 4, accentHex: 0x1e40af, workshopLabel: 'TECH REPAIR LAB' },
  { id: 'mid_valley', name: 'Mid Valley Megamall', x: -330, z: 107.0, rotY: 0, stallCount: 5, accentHex: 0x0e7490, workshopLabel: 'FAMILY WORKSHOP' },
  { id: 'nu_sentral', name: 'Nu Sentral Mall', x: -270, z: 105.5, rotY: 0, stallCount: 4, accentHex: 0x6d28d9, workshopLabel: 'POP-UP MARKET' },
  { id: 'velocity', name: 'Sunway Velocity', x: 270, z: 163.5, rotY: 0, stallCount: 5, accentHex: 0xb45309, workshopLabel: 'MAKER WORKSHOP' },
];

/** Packs all mall workshop banners into ONE single shared CanvasTexture atlas (1 draw call for all signs!) */
function makeWorkshopBannerAtlas(sites: MallBazaarSite[]): THREE.CanvasTexture {
  const rowW = 512;
  const rowH = 96;
  const c = document.createElement('canvas');
  c.width = rowW;
  c.height = rowH * sites.length;
  const ctx = c.getContext('2d');
  if (ctx) {
    sites.forEach((site, idx) => {
      const y0 = idx * rowH;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, y0, rowW, rowH);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.strokeRect(5, y0 + 5, rowW - 10, rowH - 10);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(site.workshopLabel, rowW * 0.5, y0 + 36);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('OUTDOOR STALL & WORKSHOP · OPEN', rowW * 0.5, y0 + 70);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface MallBazaarHandle {
  group: THREE.Group;
  lanternCoords: Array<[number, number, number, number]>;
  crowdBodyInst: THREE.InstancedMesh;
  crowdHeadInst: THREE.InstancedMesh;
  crowdBase: Array<{ x: number; z: number; phase: number; speed: number; isVendor: boolean }>;
  update: (timeSec: number, playerX?: number, playerZ?: number) => void;
}

/**
 * Builds bustling outdoor bazaar stalls, hands-on festival workshops, dining tables,
 * and crowded swaying shoppers outside every major KL shopping mall in minimal draw calls (~12 total)!
 */
export function buildMallOutdoorEvents(): MallBazaarHandle {
  const group = new THREE.Group();
  group.name = 'major_mall_outdoor_events';
  const lanternCoords: Array<[number, number, number, number]> = [];

  // Use MeshLambertMaterial (much faster than PBR StandardMaterial with identical vibrant outdoor shading)
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x6b3f22 });
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const awningWhiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const tableMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const benchMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const crateMat = new THREE.MeshLambertMaterial({ color: 0xfbbf24 });
  const tentRoofMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

  let stallCountTotal = 0;
  let tableCountTotal = 0;
  let wsCountTotal = 0;
  for (const s of MAJOR_MALL_BAZAARS) {
    stallCountTotal += s.stallCount;
    wsCountTotal += 1;
    tableCountTotal += Math.max(2, Math.floor(s.stallCount / 2) + 1);
  }

  // Fold ALL stall poles (4/stall) + workshop canopy legs (4/mall) into ONE single InstancedMesh!
  const counterInst = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, 1.0, 1.9), woodMat, stallCountTotal);
  const awningInst = new THREE.InstancedMesh(new THREE.BoxGeometry(4.9, 0.22, 2.7), awningWhiteMat, stallCountTotal);
  const poleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.065, 0.065, 3.15, 5),
    poleMat,
    stallCountTotal * 4 + wsCountTotal * 4,
  );
  const goodsInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.42, 0.65), crateMat, stallCountTotal * 3);

  const wsRoofInst = new THREE.InstancedMesh(new THREE.ConeGeometry(4.2, 1.6, 4), tentRoofMat, wsCountTotal);
  const wsTableInst = new THREE.InstancedMesh(new THREE.BoxGeometry(4.6, 0.92, 1.6), woodMat, wsCountTotal);

  const tblInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.86, 0.86, 0.1, 8), tableMat, tableCountTotal);
  const tblLegInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.18, 0.78, 6), poleMat, tableCountTotal);
  const stoolInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.48, 0.45), benchMat, tableCountTotal * 4);

  // Merge all 10 workshop banner quads into ONE single BufferGeometry backed by ONE shared atlas!
  const bannerPositions = new Float32Array(wsCountTotal * 6 * 3);
  const bannerUvs = new Float32Array(wsCountTotal * 6 * 2);
  const atlasRowStep = 1 / MAJOR_MALL_BAZAARS.length;
  let bVert = 0;

  const crowdBase: Array<{ x: number; z: number; phase: number; speed: number; isVendor: boolean }> = [];
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  const stallColors = [0xdc2626, 0xd97706, 0x0f766e, 0x1d4ed8, 0xbe123c, 0x15803d, 0x7c3aed];
  const goodsColors = [0xef4444, 0xfbbf24, 0x22c55e, 0x38bdf8, 0xf472b6, 0xf97316];

  let sIdx = 0;
  let pIdx = 0;
  let gIdx = 0;
  let wsIdx = 0;
  let tIdx = 0;
  let stIdx = 0;

  let seed = 202701;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  MAJOR_MALL_BAZAARS.forEach((site, siteNum) => {
    const cosR = Math.cos(site.rotY);
    const sinR = Math.sin(site.rotY);
    const toWorld = (lx: number, lz: number): [number, number] => [
      site.x + lx * cosR + lz * sinR,
      site.z - lx * sinR + lz * cosR,
    ];

    const span = (site.stallCount - 1) * 5.2;
    const startX = -span * 0.5;

    for (let i = 0; i < site.stallCount; i++) {
      let lx = startX + i * 5.2;
      if (Math.abs(lx) < 2.2) lx += lx >= 0 ? 2.4 : -2.4;
      const lz = 0;
      const [wx, wz] = toWorld(lx, lz);

      d.position.set(wx, 0.5, wz);
      d.rotation.set(0, site.rotY, 0);
      d.scale.setScalar(1);
      d.updateMatrix();
      counterInst.setMatrixAt(sIdx, d.matrix);

      d.position.set(wx, 3.08, wz + 0.12);
      d.rotation.set(0.18, site.rotY, 0);
      d.updateMatrix();
      awningInst.setMatrixAt(sIdx, d.matrix);
      c.setHex(i % 2 === 0 ? site.accentHex : stallColors[(siteNum + i) % stallColors.length]);
      awningInst.setColorAt(sIdx, c);

      for (const px of [-2.05, 2.05]) {
        for (const pz of [-0.95, 1.05]) {
          const [pwx, pwz] = toWorld(lx + px, lz + pz);
          d.position.set(pwx, 1.56, pwz);
          d.rotation.set(0, 0, 0);
          d.scale.setScalar(1);
          d.updateMatrix();
          poleInst.setMatrixAt(pIdx++, d.matrix);
        }
      }

      for (let gi = -1; gi <= 1; gi++) {
        const [gwx, gwz] = toWorld(lx + gi * 1.15, lz + 0.1);
        d.position.set(gwx, 1.21, gwz);
        d.rotation.set(0, site.rotY + (rand() - 0.5) * 0.25, 0);
        d.scale.setScalar(1);
        d.updateMatrix();
        goodsInst.setMatrixAt(gIdx, d.matrix);
        c.setHex(goodsColors[(sIdx + gi + 3) % goodsColors.length]);
        goodsInst.setColorAt(gIdx, c);
        gIdx++;
      }

      const [ln1x, ln1z] = toWorld(lx - 1.9, lz + 1.2);
      const [ln2x, ln2z] = toWorld(lx + 1.9, lz + 1.2);
      lanternCoords.push([ln1x, 2.85, ln1z, 0.78], [ln2x, 2.85, ln2z, 0.78]);

      const [vx, vz] = toWorld(lx, lz - 1.25);
      crowdBase.push({ x: vx, z: vz, phase: rand() * Math.PI * 2, speed: 1.6, isVendor: true });

      const queueCount = 3 + (i % 2);
      for (let qi = 0; qi < queueCount; qi++) {
        const qx = lx + (qi - (queueCount - 1) * 0.5) * 1.05 + (rand() - 0.5) * 0.35;
        const qz = lz + 1.65 + (qi % 2) * 0.75 + rand() * 0.35;
        const [sx, sz] = toWorld(qx, qz);
        crowdBase.push({ x: sx, z: sz, phase: rand() * Math.PI * 2, speed: 1.8 + rand() * 1.1, isVendor: false });
      }

      sIdx++;
    }

    // Featured Workshop Tent on right wing of each major mall
    const wsLocalX = span * 0.5 + 5.8;
    const wsLocalZ = 1.4;
    const [wsX, wsZ] = toWorld(wsLocalX, wsLocalZ);
    d.position.set(wsX, 4.05, wsZ);
    d.rotation.set(0, site.rotY + Math.PI / 4, 0);
    d.scale.setScalar(1);
    d.updateMatrix();
    wsRoofInst.setMatrixAt(wsIdx, d.matrix);
    c.setHex(site.accentHex);
    wsRoofInst.setColorAt(wsIdx, c);

    d.position.set(wsX, 0.46, wsZ);
    d.rotation.set(0, site.rotY, 0);
    d.updateMatrix();
    wsTableInst.setMatrixAt(wsIdx, d.matrix);
    wsIdx++;

    // Fold 4 workshop canopy legs straight into poleInst (saves 40 draw calls!)
    for (const wx of [-2.4, 2.4]) {
      for (const wz of [-2.4, 2.4]) {
        d.position.set(wsX + wx, 1.7, wsZ + wz);
        d.rotation.set(0, 0, 0);
        d.scale.set(1.22, 1.08, 1.22);
        d.updateMatrix();
        poleInst.setMatrixAt(pIdx++, d.matrix);
      }
    }

    // Append front-facing workshop banner quad into single atlas mesh (saves 9 draw calls!)
    const hw = 2.45;
    const hh = 0.58;
    const by = 3.32;
    const bz = wsZ + 2.65;
    const vTop = 1 - siteNum * atlasRowStep;
    const vBot = 1 - (siteNum + 1) * atlasRowStep;
    const quadVerts = [
      wsX - hw, by - hh, bz,
      wsX + hw, by - hh, bz,
      wsX + hw, by + hh, bz,
      wsX - hw, by - hh, bz,
      wsX + hw, by + hh, bz,
      wsX - hw, by + hh, bz,
    ];
    const quadUvs = [
      0, vBot,
      1, vBot,
      1, vTop,
      0, vBot,
      1, vTop,
      0, vTop,
    ];
    bannerPositions.set(quadVerts, bVert * 3);
    bannerUvs.set(quadUvs, bVert * 2);
    bVert += 6;

    for (let wi = 0; wi < 6; wi++) {
      const ang = (wi / 6) * Math.PI * 2;
      crowdBase.push({
        x: wsX + Math.cos(ang) * 2.35,
        z: wsZ + Math.sin(ang) * 1.95,
        phase: rand() * Math.PI * 2,
        speed: 1.4 + rand() * 0.8,
        isVendor: wi === 0,
      });
    }

    const tCount = Math.max(2, Math.floor(site.stallCount / 2) + 1);
    const tSpan = (tCount - 1) * 4.4;
    for (let ti = 0; ti < tCount; ti++) {
      const tlx = -tSpan * 0.5 + ti * 4.4 - 1.5;
      const tlz = 4.2;
      const [twx, twz] = toWorld(tlx, tlz);

      d.position.set(twx, 0.78, twz);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(1);
      d.updateMatrix();
      tblInst.setMatrixAt(tIdx, d.matrix);

      d.position.set(twx, 0.39, twz);
      d.updateMatrix();
      tblLegInst.setMatrixAt(tIdx, d.matrix);
      tIdx++;

      for (let di = 0; di < 4; di++) {
        const ang = (di * Math.PI) / 2 + 0.35;
        const dx = twx + Math.cos(ang) * 1.15;
        const dz = twz + Math.sin(ang) * 1.15;
        d.position.set(dx, 0.24, dz);
        d.updateMatrix();
        stoolInst.setMatrixAt(stIdx++, d.matrix);
        crowdBase.push({ x: dx, z: dz, phase: rand() * Math.PI * 2, speed: 1.2 + rand() * 0.6, isVendor: false });
      }
    }
  });

  counterInst.instanceMatrix.needsUpdate = true;
  awningInst.instanceMatrix.needsUpdate = true;
  if (awningInst.instanceColor) awningInst.instanceColor.needsUpdate = true;
  poleInst.instanceMatrix.needsUpdate = true;
  goodsInst.instanceMatrix.needsUpdate = true;
  if (goodsInst.instanceColor) goodsInst.instanceColor.needsUpdate = true;
  wsRoofInst.instanceMatrix.needsUpdate = true;
  if (wsRoofInst.instanceColor) wsRoofInst.instanceColor.needsUpdate = true;
  wsTableInst.instanceMatrix.needsUpdate = true;
  tblInst.instanceMatrix.needsUpdate = true;
  tblLegInst.instanceMatrix.needsUpdate = true;
  stoolInst.instanceMatrix.needsUpdate = true;

  // Single merged Workshop Banner Atlas mesh (ALL 10 signs in 1 draw call!)
  const bannerGeo = new THREE.BufferGeometry();
  bannerGeo.setAttribute('position', new THREE.BufferAttribute(bannerPositions, 3));
  bannerGeo.setAttribute('uv', new THREE.BufferAttribute(bannerUvs, 2));
  const bannerAtlasMesh = new THREE.Mesh(
    bannerGeo,
    new THREE.MeshBasicMaterial({ map: makeWorkshopBannerAtlas(MAJOR_MALL_BAZAARS), side: THREE.DoubleSide }),
  );
  bannerAtlasMesh.frustumCulled = false;

  // Instanced shopper & diner crowd (single body mesh + single head mesh for ALL 10 malls!)
  const bodyGeo = new THREE.CylinderGeometry(0.22, 0.26, 1.12, 5);
  const headGeo = new THREE.SphereGeometry(0.17, 5, 4);
  const crowdBodyInst = new THREE.InstancedMesh(bodyGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), crowdBase.length);
  const crowdHeadInst = new THREE.InstancedMesh(headGeo, new THREE.MeshBasicMaterial({ color: 0xe0ae86 }), crowdBase.length);
  const outfitPalette = [0xdc2626, 0x2563eb, 0x0f766e, 0xf59e0b, 0x7c3aed, 0xec4899, 0x16a34a, 0xe2e8f0, 0xf97316, 0x0ea5e9];
  const vendorColor = new THREE.Color(0xb91c1c);

  crowdBase.forEach((p, idx) => {
    d.position.set(p.x, 0.56, p.z);
    d.rotation.set(0, 0, 0);
    d.scale.setScalar(1);
    d.updateMatrix();
    crowdBodyInst.setMatrixAt(idx, d.matrix);
    crowdBodyInst.setColorAt(idx, p.isVendor ? vendorColor : c.setHex(outfitPalette[idx % outfitPalette.length]));
    d.position.set(p.x, 1.3, p.z);
    d.updateMatrix();
    crowdHeadInst.setMatrixAt(idx, d.matrix);
  });
  crowdBodyInst.instanceMatrix.needsUpdate = true;
  if (crowdBodyInst.instanceColor) crowdBodyInst.instanceColor.needsUpdate = true;
  crowdHeadInst.instanceMatrix.needsUpdate = true;

  // Disable frustum-cull glitches only where needed; static instanced bounds are computed once
  [
    counterInst,
    awningInst,
    poleInst,
    goodsInst,
    wsRoofInst,
    wsTableInst,
    tblInst,
    tblLegInst,
    stoolInst,
    crowdBodyInst,
    crowdHeadInst,
  ].forEach((m) => {
    m.computeBoundingSphere();
    m.castShadow = false;
    m.receiveShadow = false;
  });

  group.add(
    counterInst,
    awningInst,
    poleInst,
    goodsInst,
    wsRoofInst,
    wsTableInst,
    tblInst,
    tblLegInst,
    stoolInst,
    bannerAtlasMesh,
    crowdBodyInst,
    crowdHeadInst,
  );

  // Ultra-fast direct Float32Array Y-translation update, throttled to ~10 Hz and culled when far from all malls!
  const bodyArr = crowdBodyInst.instanceMatrix.array as Float32Array;
  const headArr = crowdHeadInst.instanceMatrix.array as Float32Array;
  let lastUpdateSec = -1;
  const update = (timeSec: number, playerX?: number, playerZ?: number) => {
    if (lastUpdateSec >= 0 && timeSec - lastUpdateSec < 0.095) return;
    if (playerX !== undefined && playerZ !== undefined) {
      let nearAny = false;
      for (let m = 0; m < MAJOR_MALL_BAZAARS.length; m++) {
        const s = MAJOR_MALL_BAZAARS[m];
        if (Math.abs(playerX - s.x) < 175 && Math.abs(playerZ - s.z) < 175) {
          nearAny = true;
          break;
        }
      }
      if (!nearAny) return;
    }
    lastUpdateSec = timeSec;
    for (let i = 0; i < crowdBase.length; i++) {
      const p = crowdBase[i];
      const bob = Math.abs(Math.sin(timeSec * p.speed + p.phase)) * 0.065;
      const idxY = i * 16 + 13;
      bodyArr[idxY] = 0.56 + bob;
      headArr[idxY] = 1.3 + bob;
    }
    crowdBodyInst.instanceMatrix.needsUpdate = true;
    crowdHeadInst.instanceMatrix.needsUpdate = true;
  };

  return { group, lanternCoords, crowdBodyInst, crowdHeadInst, crowdBase, update };
}
