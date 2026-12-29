import * as THREE from 'three';

export interface ProceduralTexturePack {
  asphalt: THREE.CanvasTexture;
  asphaltRough: THREE.CanvasTexture;
  roadStripeH: THREE.CanvasTexture;
  roadStripeV: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  petronasFacade: THREE.CanvasTexture;
  petronasEmissive: THREE.CanvasTexture;
  glassTeal: THREE.CanvasTexture;
  glassTealEmissive: THREE.CanvasTexture;
  glassBronze: THREE.CanvasTexture;
  glassBronzeEmissive: THREE.CanvasTexture;
  glassBlue: THREE.CanvasTexture;
  glassBlueEmissive: THREE.CanvasTexture;
  mallFacade: THREE.CanvasTexture;
  shophouseFacade: THREE.CanvasTexture;
  rubble: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeNoiseOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, count: number, alpha: number, dark = true): void {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const s = 1 + Math.random() * 2.4;
    const v = dark ? Math.floor(Math.random() * 60) : 180 + Math.floor(Math.random() * 75);
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * (0.4 + Math.random() * 0.6)})`;
    ctx.fillRect(x, y, s, s);
  }
}

function buildGlassCurtain(
  baseTop: string,
  baseBottom: string,
  mullionColor: string,
  litColor: string,
  cols: number,
  rows: number,
  litChance: number,
  anisotropy: number,
  withSteelBands = false,
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [ec, ectx] = makeCanvas(size, size);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, baseTop);
  grad.addColorStop(1, baseBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const px = col * cw;
      const py = r * rh;

      // Subtle window pane reflection variance
      const shade = Math.random() * 0.14 - 0.06;
      if (shade > 0) {
        ctx.fillStyle = `rgba(215, 238, 255, ${shade})`;
      } else {
        ctx.fillStyle = `rgba(5, 12, 22, ${-shade})`;
      }
      ctx.fillRect(px + 2, py + 2, cw - 4, rh - 4);

      // Diagonal sky specular sheen across panes
      if (Math.random() < 0.35) {
        const sg = ctx.createLinearGradient(px, py, px + cw, py + rh);
        sg.addColorStop(0, 'rgba(255,255,255,0.12)');
        sg.addColorStop(0.5, 'rgba(255,255,255,0.0)');
        sg.addColorStop(1, 'rgba(255,255,255,0.06)');
        ctx.fillStyle = sg;
        ctx.fillRect(px + 2, py + 2, cw - 4, rh - 4);
      }

      // Interior blinds or warm lights
      if (Math.random() < litChance) {
        const intensity = 0.45 + Math.random() * 0.55;
        ectx.fillStyle = litColor;
        ectx.globalAlpha = intensity;
        ectx.fillRect(px + 3, py + 4, cw - 6, rh - 8);
        ectx.globalAlpha = 1;

        ctx.fillStyle = `rgba(255, 230, 175, ${0.14 * intensity})`;
        ctx.fillRect(px + 3, py + 4, cw - 6, rh - 8);
      } else if (Math.random() < 0.25) {
        ctx.fillStyle = 'rgba(20, 32, 42, 0.28)';
        ctx.fillRect(px + 2, py + 2, cw - 4, rh * 0.4);
      }
    }

    // Horizontal slab band / steel louver
    ctx.fillStyle = mullionColor;
    ctx.fillRect(0, r * rh, size, withSteelBands ? 7 : 4);
    if (withSteelBands) {
      ctx.fillStyle = 'rgba(230, 240, 248, 0.45)';
      ctx.fillRect(0, r * rh + 1, size, 2);
    }
  }

  for (let col = 0; col < cols; col++) {
    ctx.fillStyle = mullionColor;
    ctx.fillRect(col * cw, 0, withSteelBands ? 3 : 2, size);
  }

  return {
    map: finalizeTexture(c, anisotropy, true),
    emissiveMap: finalizeTexture(ec, anisotropy, true),
  };
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTexturePack {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const all: THREE.CanvasTexture[] = [];
  const track = <T extends THREE.CanvasTexture>(t: T): T => {
    all.push(t);
    return t;
  };

  // Asphalt base
  const [ac, actx] = makeCanvas(512, 512);
  actx.fillStyle = '#2d3138';
  actx.fillRect(0, 0, 512, 512);
  makeNoiseOverlay(actx, 512, 512, 9500, 0.28, true);
  makeNoiseOverlay(actx, 512, 512, 5500, 0.12, false);
  const asphalt = track(finalizeTexture(ac, anisotropy, true, 16, 16));

  // Asphalt roughness map
  const [arc, arctx] = makeCanvas(256, 256);
  arctx.fillStyle = '#b4b4b4';
  arctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const v = 135 + Math.floor(Math.random() * 90);
    arctx.fillStyle = `rgb(${v},${v},${v})`;
    arctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const asphaltRough = track(finalizeTexture(arc, anisotropy, false, 16, 16));

  // Road lane strip horizontal
  const [rhc, rhctx] = makeCanvas(512, 512);
  rhctx.fillStyle = '#2f343c';
  rhctx.fillRect(0, 0, 512, 512);
  makeNoiseOverlay(rhctx, 512, 512, 8500, 0.24, true);
  makeNoiseOverlay(rhctx, 512, 512, 4200, 0.1, false);
  // Tire track wear bands
  rhctx.fillStyle = 'rgba(18, 20, 24, 0.28)';
  rhctx.fillRect(0, 95, 512, 42);
  rhctx.fillRect(0, 165, 512, 42);
  rhctx.fillRect(0, 305, 512, 42);
  rhctx.fillRect(0, 375, 512, 42);
  // Double yellow center line (Malaysian arterial style)
  rhctx.fillStyle = '#e0b030';
  rhctx.fillRect(0, 246, 512, 7);
  rhctx.fillRect(0, 259, 512, 7);
  // Dashed white lane dividers
  rhctx.fillStyle = 'rgba(236, 239, 242, 0.82)';
  for (let x = 20; x < 512; x += 96) {
    rhctx.fillRect(x, 125, 52, 5);
    rhctx.fillRect(x, 382, 52, 5);
  }
  // White road shoulder lines
  rhctx.fillRect(0, 16, 512, 6);
  rhctx.fillRect(0, 490, 512, 6);
  const roadStripeH = track(finalizeTexture(rhc, anisotropy, true, 1, 1));

  // Road lane strip vertical
  const [rvc, rvctx] = makeCanvas(512, 512);
  rvctx.save();
  rvctx.translate(256, 256);
  rvctx.rotate(Math.PI / 2);
  rvctx.drawImage(rhc, -256, -256);
  rvctx.restore();
  const roadStripeV = track(finalizeTexture(rvc, anisotropy, true, 1, 1));

  // Sidewalk terrazzo paving
  const [sc, sctx] = makeCanvas(512, 512);
  sctx.fillStyle = '#9ca1a6';
  sctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const shade = 148 + Math.floor((Math.random() - 0.5) * 18);
      sctx.fillStyle = `rgb(${shade + 3},${shade + 1},${shade - 2})`;
      sctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    }
  }
  makeNoiseOverlay(sctx, 512, 512, 3500, 0.14, true);
  sctx.strokeStyle = 'rgba(62, 66, 72, 0.45)';
  sctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    sctx.beginPath();
    sctx.moveTo(i * 64, 0);
    sctx.lineTo(i * 64, 512);
    sctx.stroke();
    sctx.beginPath();
    sctx.moveTo(0, i * 64);
    sctx.lineTo(512, i * 64);
    sctx.stroke();
  }
  const sidewalk = track(finalizeTexture(sc, anisotropy, true, 20, 20));

  // Tropical KLCC grass
  const [gc, gctx] = makeCanvas(512, 512);
  gctx.fillStyle = '#3f6c37';
  gctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const g = 88 + Math.floor(Math.random() * 58);
    gctx.fillStyle = `rgba(${Math.floor(g * 0.52)},${g},${Math.floor(g * 0.42)},0.42)`;
    gctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 6);
  }
  const grass = track(finalizeTexture(gc, anisotropy, true, 10, 10));

  // Petronas stainless-steel + aqua-tinted glass facade
  const petronas = buildGlassCurtain('#91b3bd', '#557b88', '#cfd9de', '#e9f6ff', 16, 20, 0.34, anisotropy, true);
  track(petronas.map);
  track(petronas.emissiveMap);

  const teal = buildGlassCurtain('#2b5863', '#16353e', '#1c2b30', '#ffe4b3', 10, 16, 0.38, anisotropy, false);
  track(teal.map);
  track(teal.emissiveMap);

  const bronze = buildGlassCurtain('#564a3e', '#2a241f', '#2e261f', '#ffd69a', 10, 14, 0.4, anisotropy, false);
  track(bronze.map);
  track(bronze.emissiveMap);

  const blue = buildGlassCurtain('#2c496b', '#17293f', '#1d2d40', '#d8eeff', 12, 16, 0.36, anisotropy, true);
  track(blue.map);
  track(blue.emissiveMap);

  // Bukit Bintang Mall Facade (layered horizontal warm panels + retail glass)
  const [mc, mctx] = makeCanvas(512, 512);
  mctx.fillStyle = '#c8c3b8';
  mctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 4; row++) {
    const y = row * 128;
    // Retail glass band
    const rg = mctx.createLinearGradient(0, y + 20, 0, y + 104);
    rg.addColorStop(0, '#2a414c');
    rg.addColorStop(1, '#122129');
    mctx.fillStyle = rg;
    mctx.fillRect(0, y + 20, 512, 84);
    // Illuminated warm shop interior strips
    for (let x = 16; x < 496; x += 64) {
      mctx.fillStyle = row === 3 ? 'rgba(255, 224, 150, 0.55)' : 'rgba(255, 240, 200, 0.25)';
      mctx.fillRect(x, y + 36, 48, 52);
      mctx.fillStyle = '#404850';
      mctx.fillRect(x - 6, y + 20, 6, 84);
    }
    // Concrete cornice
    mctx.fillStyle = '#b4aea1';
    mctx.fillRect(0, y, 512, 22);
    mctx.fillStyle = '#8b8578';
    mctx.fillRect(0, y + 104, 512, 24);
  }
  makeNoiseOverlay(mctx, 512, 512, 3200, 0.1, true);
  const mallFacade = track(finalizeTexture(mc, anisotropy, true));

  // Malaysian shophouse facade (cream plaster + teal/wooden louvered shutters)
  const [shc, shctx] = makeCanvas(512, 512);
  shctx.fillStyle = '#d7ccb5';
  shctx.fillRect(0, 0, 512, 512);
  makeNoiseOverlay(shctx, 512, 512, 4000, 0.12, true);
  for (let row = 0; row < 4; row++) {
    const y = row * 128;
    // Moulding trim
    shctx.fillStyle = '#b9ab90';
    shctx.fillRect(0, y + 6, 512, 12);
    if (row < 3) {
      // Louvered colonial windows
      for (let col = 0; col < 4; col++) {
        const x = 32 + col * 122;
        shctx.fillStyle = '#2d4e4b';
        shctx.fillRect(x, y + 30, 62, 74);
        shctx.fillStyle = '#182423';
        shctx.fillRect(x + 12, y + 36, 38, 60);
        // Horizontal louver slats
        shctx.fillStyle = '#456f6b';
        for (let sy = y + 38; sy < y + 98; sy += 6) {
          shctx.fillRect(x + 2, sy, 10, 2);
          shctx.fillRect(x + 50, sy, 10, 2);
        }
        // Window sill
        shctx.fillStyle = '#9e8f76';
        shctx.fillRect(x - 6, y + 104, 74, 8);
      }
    } else {
      // Ground floor colonnade / shopfront
      for (let col = 0; col < 3; col++) {
        const x = 24 + col * 162;
        shctx.fillStyle = '#2a2826';
        shctx.fillRect(x, y + 26, 128, 102);
        shctx.fillStyle = 'rgba(255, 214, 145, 0.25)';
        shctx.fillRect(x + 12, y + 40, 104, 68);
        shctx.fillStyle = '#9e4733';
        shctx.fillRect(x - 6, y + 14, 140, 14);
      }
    }
  }
  const shophouseFacade = track(finalizeTexture(shc, anisotropy, true));

  // Rubble / charred concrete
  const [rbc, rbctx] = makeCanvas(256, 256);
  rbctx.fillStyle = '#484542';
  rbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 35 + Math.floor(Math.random() * 90);
    rbctx.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
    rbctx.fillRect(x, y, 4 + Math.random() * 14, 4 + Math.random() * 14);
  }
  const rubble = track(finalizeTexture(rbc, anisotropy, true, 2, 2));

  // Clean architectural concrete
  const [cc, cctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#b7b9bc';
  cctx.fillRect(0, 0, 256, 256);
  makeNoiseOverlay(cctx, 256, 256, 4200, 0.14, true);
  cctx.strokeStyle = 'rgba(85,88,92,0.22)';
  for (let i = 0; i < 256; i += 64) {
    cctx.beginPath();
    cctx.moveTo(0, i);
    cctx.lineTo(256, i);
    cctx.stroke();
  }
  const concrete = track(finalizeTexture(cc, anisotropy, true, 2, 2));

  // Water ripple texture
  const [wc, wctx] = makeCanvas(256, 256);
  wctx.fillStyle = '#185e6a';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    wctx.strokeStyle = `rgba(170, 232, 240, ${0.06 + Math.random() * 0.12})`;
    wctx.lineWidth = 1.5;
    wctx.beginPath();
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    wctx.arc(x, y, 6 + Math.random() * 18, 0, Math.PI * 1.1);
    wctx.stroke();
  }
  const water = track(finalizeTexture(wc, anisotropy, true, 4, 4));

  return {
    asphalt,
    asphaltRough,
    roadStripeH,
    roadStripeV,
    sidewalk,
    grass,
    petronasFacade: petronas.map,
    petronasEmissive: petronas.emissiveMap,
    glassTeal: teal.map,
    glassTealEmissive: teal.emissiveMap,
    glassBronze: bronze.map,
    glassBronzeEmissive: bronze.emissiveMap,
    glassBlue: blue.map,
    glassBlueEmissive: blue.emissiveMap,
    mallFacade,
    shophouseFacade,
    rubble,
    concrete,
    water,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
