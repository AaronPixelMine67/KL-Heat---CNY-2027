import * as THREE from 'three';
import type { ProceduralTexturePack } from './textures';

function makeSchoolSignCanvas(
  cnTitle: string,
  enTitle: string,
  sub: string,
  bg: string,
  accent: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, 502, 134);
  // Blue-white-red Kuen Cheng identity stripe
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(10, 10, 492, 10);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(10, 124, 492, 10);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px "Noto Sans SC", system-ui, sans-serif';
  ctx.fillText(cnTitle, 256, 52);
  ctx.fillStyle = accent;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(enTitle, 256, 88);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(sub, 256, 111);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCrestTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  // Blue outer shield (clear sky / 青天)
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  // White inner ring (purity / 纯洁)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(64, 64, 46, 0, Math.PI * 2);
  ctx.fill();
  // Red orchid petals at center (passion / 热情)
  ctx.fillStyle = '#dc2626';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(64 + Math.cos(a) * 19, 64 + Math.sin(a) * 19, 10, 16, a + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(64, 64, 8, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFacadeWindowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, 256, 256);
  // Clean 6-storey classroom window band pattern
  const rows = 6;
  const cols = 6;
  const rowH = 256 / rows;
  const colW = 256 / cols;
  for (let r = 0; r < rows; r++) {
    // Concrete corridor spandrel band
    ctx.fillStyle = r % 2 === 0 ? '#dbe4ee' : '#e2e8f0';
    ctx.fillRect(0, r * rowH + rowH * 0.62, 256, rowH * 0.38);
    // Horizontal overhang line
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, r * rowH + rowH * 0.56, 256, 3);
    for (let col = 0; col < cols; col++) {
      // Classroom sliding glass window
      ctx.fillStyle = (r + col) % 3 === 0 ? '#334e68' : '#1e3a5f';
      ctx.fillRect(col * colW + 4, r * rowH + 6, colW - 8, rowH * 0.48);
      // Warm interior daylight hint
      ctx.fillStyle = (r + col) % 5 === 0 ? 'rgba(253,230,138,0.45)' : 'rgba(186,230,253,0.18)';
      ctx.fillRect(col * colW + 6, r * rowH + 8, colW - 12, rowH * 0.42);
      // Window mullion
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(col * colW + colW * 0.5 - 1, r * rowH + 6, 2, rowH * 0.48);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeMalaysiaFlagTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#ffffff';
    ctx.fillRect(0, (i * 64) / 14, 128, 64 / 14 + 0.5);
  }
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 64, 36.6);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(24, 18, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.arc(28, 18, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(44, 18, 6, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeKuenChengFlagTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  // Official Kuen Cheng school colors: Blue, White, Red
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 128, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 22, 128, 20);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 42, 128, 22);
  // Central red orchid dot
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(64, 32, 7, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an authentic multi-storey Kuala Lumpur urban campus modeled after
 * Kuen Cheng High School (吉隆坡坤成中学), Jalan Syed Putra:
 * - White/light-grey vertical academic Block A & Block B/C with signature blue/red vertical fins
 * - Lee Shin Cheng Hall (李深静礼堂) curved-roof auditorium & indoor sports wing
 * - Elevated skybridges connecting the dense urban blocks
 * - Bilingual main entrance arch with the Blue-White-Red Red Orchid school crest
 * - Central assembly courtyard, sports court, Jalan Syed Putra security guardhouse, Malaysian & Kuen Cheng flags
 */
export function buildKuenChengHighSchool(textures: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  g.name = 'kuen_cheng_high_school';

  const facadeTex = makeFacadeWindowTex();
  const crestTex = makeCrestTexture();
  const mainSignTex = makeSchoolSignCanvas(
    '吉隆坡 坤成中学',
    'KUEN CHENG HIGH SCHOOL',
    'JALAN SYED PUTRA · EST. 1908 · ZON SEKOLAH',
    '#1e3a8a',
    '#fde047',
  );
  const hallSignTex = makeSchoolSignCanvas(
    '李深静礼堂',
    'LEE SHIN CHENG HALL',
    'AUDITORIUM & PERFORMING ARTS',
    '#7f1d1d',
    '#fef3c7',
  );
  const myFlagTex = makeMalaysiaFlagTex();
  const kcFlagTex = makeKuenChengFlagTex();

  const whiteWall = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.62 });
  const lightGrey = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.68 });
  const academicMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.45,
    metalness: 0.08,
    emissive: 0xfde68a,
    emissiveIntensity: 0.08,
  });
  const kcBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.15 });
  const kcRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.12 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.15,
    metalness: 0.65,
    transparent: true,
    opacity: 0.78,
  });
  const courtMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.86 });
  const lawnMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 });
  const paveMat = new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0xcbd2d9, roughness: 0.8 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.3 });

  // 1. Campus base pad (48m × 48m full KL block, front entrance faces +X east toward Jalan Syed Putra)
  const pad = new THREE.Mesh(new THREE.BoxGeometry(47.2, 0.16, 47.2), paveMat);
  pad.position.y = 0.06;
  pad.receiveShadow = true;
  g.add(pad);

  // Subtle green planter strips around campus perimeter
  for (const sz of [-22.1, 22.1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(44, 0.22, 2.2), lawnMat);
    strip.position.set(0, 0.12, sz);
    g.add(strip);
  }

  // 2. Perimeter institutional wall with blue/red coping + iron fence bars (open +X entrance)
  const addFence = (fx: number, fz: number, fw: number, fd: number) => {
    const low = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.35, fd), whiteWall);
    low.position.set(fx, 0.74, fz);
    g.add(low);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.08, 0.22, fd + 0.08), kcBlue);
    cap.position.set(fx, 1.48, fz);
    g.add(cap);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.9, fd * 0.35), metalMat);
    rail.position.set(fx, 2.0, fz);
    g.add(rail);
  };
  addFence(-23.2, 0, 0.55, 46.8); // back (west)
  addFence(0, -23.2, 46.8, 0.55); // north
  addFence(0, 23.2, 46.8, 0.55); // south
  addFence(23.2, -15.4, 0.55, 16.0); // front north segment
  addFence(23.2, 15.4, 0.55, 16.0); // front south segment

  // 3. BLOCK A — Iconic 7-storey Modern White & Glass Academic Tower (west/back spine)
  const blockA = new THREE.Mesh(new THREE.BoxGeometry(11.5, 22.0, 32.0), academicMat);
  blockA.position.set(-14.2, 11.1, -4.5);
  blockA.castShadow = true;
  blockA.receiveShadow = true;
  g.add(blockA);

  // Rooftop mechanical crown & Kuen Cheng signature blue-red-white accent fascia
  const crownA = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.4, 32.8), kcBlue);
  crownA.position.set(-14.2, 22.6, -4.5);
  g.add(crownA);
  const redTrimA = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.55, 33.0), kcRed);
  redTrimA.position.set(-14.2, 21.65, -4.5);
  g.add(redTrimA);

  // Vertical architectural sun-shading fins along Block A front facade (actual KL vertical school style!)
  for (let fz = -18.5; fz <= 9.5; fz += 4.0) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 21.2, 0.42),
      Math.round(fz) % 8 === 0 ? kcBlue : whiteWall,
    );
    fin.position.set(-8.15, 10.8, fz);
    g.add(fin);
  }
  // Vertical glowing red staircase glazed atrium core
  const stairGlass = new THREE.Mesh(new THREE.BoxGeometry(1.0, 19.5, 4.4), glassMat);
  stairGlass.position.set(-8.2, 10.2, -4.5);
  g.add(stairGlass);
  // Circular school crest medallion mounted prominently high on Block A!
  const crestDisc = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 24),
    new THREE.MeshBasicMaterial({ map: crestTex, side: THREE.DoubleSide }),
  );
  crestDisc.position.set(-7.95, 18.2, -4.5);
  crestDisc.rotation.y = Math.PI / 2;
  g.add(crestDisc);

  // 4. BLOCK B/C — North Science, Library & Co-curricular Wing (6 storeys)
  const blockB = new THREE.Mesh(new THREE.BoxGeometry(22.5, 18.2, 9.2), academicMat);
  blockB.position.set(2.5, 9.2, -16.8);
  blockB.castShadow = true;
  g.add(blockB);
  const roofB = new THREE.Mesh(new THREE.BoxGeometry(23.2, 1.1, 9.8), kcBlue);
  roofB.position.set(2.5, 18.7, -16.8);
  g.add(roofB);
  const stripB = new THREE.Mesh(new THREE.BoxGeometry(23.4, 0.45, 10.0), kcRed);
  stripB.position.set(2.5, 17.9, -16.8);
  g.add(stripB);

  // 5. Lee Shin Cheng Hall (李深静礼堂) — Grand curved-roof Auditorium & Indoor Sports Wing (south side)
  const hallBody = new THREE.Mesh(new THREE.BoxGeometry(21.5, 12.6, 11.4), whiteWall);
  hallBody.position.set(3.2, 6.4, 15.8);
  hallBody.castShadow = true;
  g.add(hallBody);
  // Curved metallic auditorium vault roof
  const hallRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(6.4, 6.4, 22.4, 18, 1, false, 0, Math.PI),
    roofMat,
  );
  hallRoof.rotation.z = Math.PI / 2;
  hallRoof.scale.set(0.45, 1, 1);
  hallRoof.position.set(3.2, 12.6, 15.8);
  g.add(hallRoof);
  // Glazed foyer front
  const hallGlass = new THREE.Mesh(new THREE.BoxGeometry(16.0, 5.4, 0.3), glassMat);
  hallGlass.position.set(3.2, 3.6, 10.0);
  g.add(hallGlass);
  const hallSign = new THREE.Mesh(
    new THREE.PlaneGeometry(13.0, 3.4),
    new THREE.MeshBasicMaterial({ map: hallSignTex }),
  );
  hallSign.position.set(3.2, 9.4, 10.02);
  hallSign.rotation.y = Math.PI;
  g.add(hallSign);

  // 6. Elevated Covered Skybridges linking Block A ↔ Block B & Block A ↔ Hall (signature tight urban campus!)
  const bridge1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.0, 3.6), lightGrey);
  bridge1.position.set(-7.2, 9.6, -15.2);
  g.add(bridge1);
  const bridge1Glass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, 3.72), glassMat);
  bridge1Glass.position.set(-7.2, 9.8, -15.2);
  g.add(bridge1Glass);

  const bridge2 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.8, 3.2), lightGrey);
  bridge2.position.set(-10.2, 8.2, 11.4);
  bridge2.rotation.y = 0.25;
  g.add(bridge2);

  // 7. Central Assembly Courtyard & Multi-Purpose Basketball Court
  const court = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.08, 13.8), courtMat);
  court.position.set(4.2, 0.17, -1.2);
  g.add(court);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const midLine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 13.5), lineMat);
  midLine.position.set(4.2, 0.17, -1.2);
  g.add(midLine);
  const courtRing = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.02, 22), lineMat);
  courtRing.rotation.x = -Math.PI / 2;
  courtRing.position.set(4.2, 0.22, -1.2);
  g.add(courtRing);
  // Twin basketball hoops
  for (const hx of [-5.2, 13.6]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 3.6, 6), metalMat);
    post.position.set(hx, 1.85, -1.2);
    g.add(post);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 1.8), whiteWall);
    board.position.set(hx + (hx < 4 ? 0.35 : -0.35), 3.3, -1.2);
    g.add(board);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 12), kcRed);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(hx + (hx < 4 ? 0.62 : -0.62), 2.95, -1.2);
    g.add(rim);
  }

  // Flagpoles inside main courtyard (Jalur Gemilang + Kuen Cheng Flag)
  const addFlag = (fx: number, fz: number, tex: THREE.CanvasTexture) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 9.2, 8), whiteWall);
    pole.position.set(fx, 4.6, fz);
    g.add(pole);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.3),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
    );
    flag.position.set(fx + 1.32, 8.35, fz);
    g.add(flag);
  };
  addFlag(16.8, -8.8, myFlagTex);
  addFlag(16.8, -5.6, kcFlagTex);

  // 8. Iconic Covered Walkway & Jalan Syed Putra Main Entrance Archway (+X east gate)
  const guardHouse = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.1, 3.2), whiteWall);
  guardHouse.position.set(20.6, 1.65, 6.2);
  g.add(guardHouse);
  const gRoof = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.45, 3.8), kcBlue);
  gRoof.position.set(20.6, 3.4, 6.2);
  g.add(gRoof);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.28, 3.6), kcBlue);
  canopy.position.set(18.5, 3.2, 0);
  g.add(canopy);
  for (const px of [15.4, 21.6]) {
    for (const pz of [-1.5, 1.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.2, 8), metalMat);
      col.position.set(px, 1.6, pz);
      g.add(col);
    }
  }

  // Grand entrance archway pillars & bilingual school signboard facing east road
  for (const pz of [-7.0, 7.0]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.6, 1.1), whiteWall);
    p.position.set(23.1, 3.3, pz);
    g.add(p);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.85, 1.22), kcRed);
    band.position.set(23.1, 5.6, pz);
    g.add(band);
  }
  const archBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 3.4, 15.2),
    new THREE.MeshBasicMaterial({ map: mainSignTex }),
  );
  archBoard.position.set(23.1, 6.2, 0);
  g.add(archBoard);

  // Decorative school crest mounted above arch center
  const archCrest = new THREE.Mesh(
    new THREE.CircleGeometry(1.3, 20),
    new THREE.MeshBasicMaterial({ map: crestTex, side: THREE.DoubleSide }),
  );
  archCrest.position.set(23.45, 8.85, 0);
  archCrest.rotation.y = Math.PI / 2;
  g.add(archCrest);

  // Shaded tropical courtyard trees
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.82 });
  for (const [tx, tz] of [
    [-6.2, -10.4],
    [16.8, 7.8],
    [16.8, -12.0],
    [-19.5, 15.2],
  ] as const) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 4.0, 7), trunkMat);
    tr.position.set(tx, 2.0, tz);
    g.add(tr);
    const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 1), leafMat);
    foliage.position.set(tx, 4.8, tz);
    g.add(foliage);
  }

  return g;
}
