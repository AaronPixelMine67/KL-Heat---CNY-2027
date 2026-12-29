import * as THREE from 'three';
import type { PrototypeVehicleType, RimStyle } from './types';
import { buildHollowTireGeometry, buildRimSpokesGroup } from './rims';
import {
  PROTOTYPE_CAR_MAP,
  RACE_TRACK_CENTER,
  RACE_TRACK_WIDTH,
  getRaceTrackPoint,
  getRaceTrackSamples,
} from './raceTrack';

export interface PrototypeRig {
  group: THREE.Group;
  bodyMaterials: THREE.MeshPhysicalMaterial[];
  rimMaterials: THREE.MeshStandardMaterial[];
  windowMaterials: THREE.MeshPhysicalMaterial[];
  underglowLight: THREE.PointLight | null;
  underglowMesh: THREE.Mesh | null;
  spoilerGroup: THREE.Group | null;
  wheels: THREE.Group[];
  headlights: THREE.Mesh[];
  taillights: THREE.Mesh[];
  leftIndicators: THREE.Mesh[];
  rightIndicators: THREE.Mesh[];
}

function makeCanvasBanner(
  text: string,
  subText: string,
  bgColor: string,
  borderColor: string,
  textColor: string,
  width = 512,
  height = 128,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, width - 16, height - 16);
  ctx.fillStyle = textColor;
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, subText ? height * 0.42 : height * 0.5);
  if (subText) {
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(subText, width / 2, height * 0.74);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * High-detail Malaysian national LMP / Hypercar prototype race car:
 * - Praton SerTrak 2029 (crimson-gold endurance prototype)
 * - Perotiga DaBest 2029 (electric cyan active-aero EV prototype)
 * - Bafovi Genetik 2030 (pearl-emerald hydrogen hyper GT)
 */
export function buildPrototypeRaceCar(
  type: PrototypeVehicleType,
  paintOverride?: number,
  rimOverride?: number,
  rimStyleOverride?: RimStyle,
): PrototypeRig {
  const spec = PROTOTYPE_CAR_MAP[type];
  const group = new THREE.Group();
  const bodyMaterials: THREE.MeshPhysicalMaterial[] = [];
  const rimMaterials: THREE.MeshStandardMaterial[] = [];
  const windowMaterials: THREE.MeshPhysicalMaterial[] = [];
  const wheels: THREE.Group[] = [];
  const headlights: THREE.Mesh[] = [];
  const taillights: THREE.Mesh[] = [];
  const leftIndicators: THREE.Mesh[] = [];
  const rightIndicators: THREE.Mesh[] = [];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: paintOverride ?? spec.defaultPaintHex,
    metalness: type === 'dabest29' ? 0.65 : 0.48,
    roughness: type === 'genetik30' ? 0.16 : 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  bodyMaterials.push(bodyMat);

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: spec.accentHex,
    metalness: 0.72,
    roughness: 0.22,
    clearcoat: 0.9,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    metalness: 0.35,
    roughness: 0.42,
  });

  const stripeMat = new THREE.MeshStandardMaterial({
    color: spec.liveryStripeHex,
    metalness: 0.3,
    roughness: 0.34,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1622,
    metalness: 0.15,
    roughness: 0.05,
    transparent: true,
    opacity: 0.86,
    clearcoat: 1.0,
  });
  windowMaterials.push(glassMat);

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x17181c,
    roughness: 0.92,
    metalness: 0.04,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: rimOverride ?? spec.rimHex,
    metalness: 0.88,
    roughness: 0.2,
  });
  rimMaterials.push(rimMat);

  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    metalness: 0.82,
    roughness: 0.38,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: type === 'sertrak29' ? 0xf5c542 : type === 'dabest29' ? 0x06b6d4 : 0xe11d48,
    metalness: 0.45,
    roughness: 0.32,
  });

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xff1e2d,
    emissiveIntensity: 2.1,
    roughness: 0.2,
  });

  const indMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });

  // Ground-hugging carbon flat-floor & front splitter
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.12, 4.9), carbonMat);
  floor.position.set(0, 0.2, 0);
  floor.castShadow = true;
  group.add(floor);

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.82), carbonMat);
  splitter.position.set(0, 0.16, 2.28);
  group.add(splitter);

  // Splitter edge accent stripe
  const splitterLip = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.03, 0.12), accentMat);
  splitterLip.position.set(0, 0.18, 2.66);
  group.add(splitterLip);

  // Sculpted low-slung main tub
  const noseLength = type === 'genetik30' ? 1.8 : 1.65;
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 4.55), bodyMat);
  tub.position.set(0, 0.44, -0.04);
  tub.castShadow = true;
  group.add(tub);

  // Tapered nose cone
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.3, noseLength), bodyMat);
  nose.position.set(0, 0.36, 1.82);
  nose.rotation.x = 0.16;
  nose.castShadow = true;
  group.add(nose);

  // Center livery racing stripe
  const centerStripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 4.1), stripeMat);
  centerStripe.position.set(0, 0.675, 0.12);
  group.add(centerStripe);

  // Sculpted front & rear fender arches
  [-0.86, 0.86].forEach((side) => {
    const fFender = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 1.48), bodyMat);
    fFender.position.set(side, 0.51, 1.5);
    fFender.castShadow = true;
    group.add(fFender);

    // Fender louver vent
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.48), carbonMat);
    louver.position.set(side, 0.77, 1.42);
    group.add(louver);

    // Deep sculpted sidepod with intake scoop
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 2.05), bodyMat);
    pod.position.set(side * 0.99, 0.42, -0.15);
    pod.castShadow = true;
    group.add(pod);

    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.18), carbonMat);
    intake.position.set(side * 0.98, 0.44, 0.84);
    group.add(intake);

    const podAccent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 1.86), accentMat);
    podAccent.position.set(side * 1.22, 0.34, -0.12);
    group.add(podAccent);

    // Front dive planes / canards
    const canard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.44), carbonMat);
    canard.position.set(side * 1.24, 0.32, 2.08);
    canard.rotation.z = side > 0 ? -0.25 : 0.25;
    group.add(canard);

    // Muscular rear haunches
    const rFender = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 1.55), bodyMat);
    rFender.position.set(side * 1.02, 0.54, -1.52);
    rFender.castShadow = true;
    group.add(rFender);
  });

  // Teardrop LMP fighter-jet bubble canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.72, 18, 12), glassMat);
  canopy.scale.set(0.95, 0.62, 1.72);
  canopy.position.set(0, 0.84, 0.16);
  group.add(canopy);

  // Roof scoop / airbox intake
  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.66), bodyMat);
  airbox.position.set(0, 1.18, -0.45);
  group.add(airbox);
  const airboxLip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), carbonMat);
  airboxLip.position.set(0, 1.18, -0.11);
  group.add(airboxLip);

  // Iconic LMP dorsal shark fin connecting roof to rear wing
  const finHeight = type === 'dabest29' ? 0.42 : 0.52;
  const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, finHeight, 1.92), accentMat);
  sharkFin.position.set(0, 0.96, -1.32);
  sharkFin.rotation.x = -0.1;
  group.add(sharkFin);

  // Engine cover spine
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 1.6), bodyMat);
  spine.position.set(0, 0.78, -1.28);
  group.add(spine);

  // Massive swan-neck rear GT wing
  const spoilerGroup = new THREE.Group();
  [-0.46, 0.46].forEach((sx) => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.3), carbonMat);
    pylon.position.set(sx, 1.0, -2.14);
    pylon.rotation.x = -0.22;
    spoilerGroup.add(pylon);
  });
  const wingMain = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.06, 0.44), carbonMat);
  wingMain.position.set(0, 1.24, -2.32);
  wingMain.rotation.x = 0.14;
  wingMain.castShadow = true;
  spoilerGroup.add(wingMain);

  const wingFlap = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.04, 0.2), accentMat);
  wingFlap.position.set(0, 1.32, -2.44);
  wingFlap.rotation.x = 0.28;
  spoilerGroup.add(wingFlap);

  [-1.12, 1.12].forEach((ex) => {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.62), bodyMat);
    endplate.position.set(ex, 1.2, -2.3);
    spoilerGroup.add(endplate);
  });
  group.add(spoilerGroup);

  // Rear diffuser + twin center exhausts
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 0.42), carbonMat);
  diffuser.position.set(0, 0.26, -2.4);
  group.add(diffuser);
  for (let i = -3; i <= 3; i++) {
    const strake = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.46), accentMat);
    strake.position.set(i * 0.24, 0.25, -2.41);
    group.add(strake);
  }
  if (type !== 'dabest29') {
    [-0.22, 0.22].forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.24, 12), rotorMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, 0.56, -2.46);
      group.add(pipe);
    });
  }

  // Sharp signature LED headlights (unique shape per model)
  [-0.78, 0.78].forEach((sx) => {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(type === 'genetik30' ? 0.34 : 0.26, 0.08, 0.22),
      headMat,
    );
    hl.position.set(sx, 0.64, 2.18);
    hl.rotation.y = sx > 0 ? -0.18 : 0.18;
    group.add(hl);
    headlights.push(hl);

    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.08), indMat.clone());
    ind.position.set(sx * 1.06, 0.58, 2.24);
    group.add(ind);
    if (sx < 0) leftIndicators.push(ind);
    else rightIndicators.push(ind);
  });

  // Full-width cyberpunk/endurance LED taillight blade
  const tailBlade = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.08), tailMat);
  tailBlade.position.set(0, 0.68, -2.35);
  group.add(tailBlade);
  taillights.push(tailBlade);

  // Number plate roundel on hood
  const numTex = makeCanvasBanner(
    type === 'sertrak29' ? '29' : type === 'dabest29' ? '09' : '30',
    '',
    '#ffffff',
    '#111827',
    '#111827',
    128,
    128,
  );
  const numDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.42),
    new THREE.MeshBasicMaterial({ map: numTex }),
  );
  numDecal.rotation.x = -Math.PI / 2 + 0.16;
  numDecal.position.set(0, 0.56, 1.72);
  group.add(numDecal);

  // Wide racing slicks with distinct 3D rim shapes
  const rimStyle = rimStyleOverride ?? spec.rimStyle;
  const wheelCoords: Array<[number, number, number, number]> = [
    [-0.98, 0.37, 1.5, 0.34],
    [0.98, 0.37, 1.5, 0.34],
    [-1.02, 0.39, -1.52, 0.39],
    [1.02, 0.39, -1.52, 0.39],
  ];

  for (const [wx, wy, wz, width] of wheelCoords) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const outSign: 1 | -1 = wx > 0 ? 1 : -1;
    const radius = wy;
    const rRim = radius * 0.68;
    const hw = width * 0.5;

    const tire = new THREE.Mesh(
      buildHollowTireGeometry(radius, width, rRim, 26),
      tireMat,
    );
    tire.castShadow = true;
    wg.add(tire);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(rRim, rRim, width * 0.86, 20, 1, true),
      carbonMat,
    );
    barrel.rotation.z = Math.PI / 2;
    wg.add(barrel);

    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(rRim * 0.72, rRim * 0.72, 0.05, 16),
      rotorMat,
    );
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = outSign * (hw * 0.36);
    wg.add(rotor);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.22), caliperMat);
    caliper.position.set(outSign * (hw * 0.44), rRim * 0.44, 0);
    wg.add(caliper);

    const rimSpokes = buildRimSpokesGroup(
      rimStyle,
      rRim,
      hw,
      outSign,
      rimMat,
      rotorMat,
      caliperMat,
    );
    wg.add(rimSpokes);

    group.add(wg);
    wheels.push(wg);
  }

  return {
    group,
    bodyMaterials,
    rimMaterials,
    windowMaterials,
    underglowLight: null,
    underglowMesh: null,
    spoilerGroup,
    wheels,
    headlights,
    taillights,
    leftIndicators,
    rightIndicators,
  };
}

function makeAsphaltTrackTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  // Dark racing tarmac base
  ctx.fillStyle = '#252830';
  ctx.fillRect(0, 0, w, h);

  // Deterministic subtle asphalt aggregate speckles
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4800; i++) {
    const x = Math.floor(rand() * w);
    const y = Math.floor(rand() * h);
    const v = 26 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Darker worn rubber racing groove down the middle lanes
  const g1 = ctx.createLinearGradient(w * 0.16, 0, w * 0.5, 0);
  g1.addColorStop(0, 'rgba(10,12,16,0)');
  g1.addColorStop(0.5, 'rgba(10,12,16,0.34)');
  g1.addColorStop(1, 'rgba(10,12,16,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(w * 0.16, 0, w * 0.34, h);

  const g2 = ctx.createLinearGradient(w * 0.5, 0, w * 0.84, 0);
  g2.addColorStop(0, 'rgba(10,12,16,0)');
  g2.addColorStop(0.5, 'rgba(10,12,16,0.34)');
  g2.addColorStop(1, 'rgba(10,12,16,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(w * 0.5, 0, w * 0.34, h);

  // Crisp subtle white outer edge lines painted directly onto tarmac edges
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(8, 0, 7, h);
  ctx.fillRect(w - 15, 0, 7, h);

  // Subtle dashed center divider line
  ctx.fillStyle = 'rgba(248,250,252,0.22)';
  for (let y = 0; y < h; y += 64) {
    ctx.fillRect(w * 0.5 - 2, y, 4, 28);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeGravelTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b49a74';
  ctx.fillRect(0, 0, s, s);
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1800; i++) {
    const x = Math.floor(rand() * s);
    const y = Math.floor(rand() * s);
    const shade = rand();
    ctx.fillStyle = shade > 0.6 ? '#cbb591' : shade > 0.3 ? '#9f8560' : '#856e4d';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeCircuitGrassTexture(): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#255233';
  ctx.fillRect(0, 0, s, s);
  // Subtle mowed stadium turf stripes
  ctx.fillStyle = '#2c5f3b';
  for (let y = 0; y < s; y += 32) {
    ctx.fillRect(0, y, s, 16);
  }
  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1200; i++) {
    const x = Math.floor(rand() * s);
    const y = Math.floor(rand() * s);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(84,148,96,0.18)' : 'rgba(18,44,26,0.18)';
    ctx.fillRect(x, y, 3, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 12);
  return tex;
}

/**
 * Builds the festive KL CNY Circuit at RACE_TRACK_CENTER (y = 0):
 * - Upward-facing UV-mapped asphalt spline ribbon + rubber racing groove + edge lines
 * - Gravel runoff shoulder strips on both edges + raised 3D red/white apex curbs
 * - Painted F1/GP starting grid boxes (P1-P3) & checkered start/finish line + gantry
 * - Paved pit lane, pit wall, pit garage complex, Race Control Tower, & CNY grandstand
 * - Dual-side safety barriers + catch-fence posts + floodlight towers + brake boards
 * - Instanced cherry blossom trees & festive hanging CNY lanterns + infield pagoda
 */
export function buildKLCNYRaceTrack(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'kl_cny_circuit';

  const samples = getRaceTrackSamples();
  const n = samples.length;
  const halfW = RACE_TRACK_WIDTH * 0.5;

  // Vast manicured stadium-striped turf apron beneath the circuit (never floating)
  const grassTex = makeCircuitGrassTexture();
  const apronMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.94,
    metalness: 0.02,
  });
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(540, 400), apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(RACE_TRACK_CENTER.x, 0.02, RACE_TRACK_CENTER.z);
  apron.receiveShadow = true;
  root.add(apron);

  // Build outward gravel runoff apron + UV-mapped tarmac + raised 3D curbs
  const gravelPos: number[] = [];
  const gravelNorm: number[] = [];
  const gravelUV: number[] = [];
  const asphaltPos: number[] = [];
  const asphaltNorm: number[] = [];
  const asphaltUV: number[] = [];
  const curbLeftPos: number[] = [];
  const curbRightPos: number[] = [];
  const curbColorsL: number[] = [];
  const curbColorsR: number[] = [];
  const ribbonIdx: number[] = [];

  let accumDist = 0;
  for (let i = 0; i <= n; i++) {
    const s = samples[i % n];
    if (i > 0) {
      const prev = samples[(i - 1) % n];
      accumDist += Math.hypot(s.x - prev.x, s.z - prev.z);
    }
    const vCoord = accumDist / 16;

    // Gravel runoff shoulders extending 4.8m beyond asphalt edge on both sides
    const gw = halfW + 5.2;
    gravelPos.push(
      s.x - s.nx * gw, 0.055, s.z - s.nz * gw,
      s.x + s.nx * gw, 0.055, s.z + s.nz * gw,
    );
    gravelNorm.push(0, 1, 0, 0, 1, 0);
    gravelUV.push(0, vCoord, 3, vCoord);

    // Main asphalt racing surface
    asphaltPos.push(
      s.x - s.nx * halfW, 0.11, s.z - s.nz * halfW,
      s.x + s.nx * halfW, 0.11, s.z + s.nz * halfW,
    );
    asphaltNorm.push(0, 1, 0, 0, 1, 0);
    asphaltUV.push(0, vCoord, 1, vCoord);

    // Red/white/gold CNY apex curbs along both edges (slightly raised above tarmac)
    const isRed = Math.floor(i / 2) % 2 === 0;
    const cr = isRed ? 0.86 : 0.96;
    const cg = isRed ? 0.12 : 0.94;
    const cb = isRed ? 0.14 : 0.88;
    curbLeftPos.push(
      s.x - s.nx * (halfW + 1.55), 0.145, s.z - s.nz * (halfW + 1.55),
      s.x - s.nx * (halfW - 0.1), 0.155, s.z - s.nz * (halfW - 0.1),
    );
    curbRightPos.push(
      s.x + s.nx * (halfW - 0.1), 0.155, s.z + s.nz * (halfW - 0.1),
      s.x + s.nx * (halfW + 1.55), 0.145, s.z + s.nz * (halfW + 1.55),
    );
    curbColorsL.push(cr, cg, cb, cr, cg, cb);
    curbColorsR.push(cr, cg, cb, cr, cg, cb);

    if (i < n) {
      const base = i * 2;
      // Upward-facing CCW winding: cross((base+1)-base, (base+2)-base) points +Y!
      ribbonIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const gravelTex = makeGravelTexture();
  const gravelGeo = new THREE.BufferGeometry();
  gravelGeo.setAttribute('position', new THREE.Float32BufferAttribute(gravelPos, 3));
  gravelGeo.setAttribute('normal', new THREE.Float32BufferAttribute(gravelNorm, 3));
  gravelGeo.setAttribute('uv', new THREE.Float32BufferAttribute(gravelUV, 2));
  gravelGeo.setIndex(ribbonIdx);
  const gravelMesh = new THREE.Mesh(
    gravelGeo,
    new THREE.MeshStandardMaterial({
      map: gravelTex,
      roughness: 0.96,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  gravelMesh.receiveShadow = true;
  root.add(gravelMesh);

  const asphaltTex = makeAsphaltTrackTexture();
  const asphaltGeo = new THREE.BufferGeometry();
  asphaltGeo.setAttribute('position', new THREE.Float32BufferAttribute(asphaltPos, 3));
  asphaltGeo.setAttribute('normal', new THREE.Float32BufferAttribute(asphaltNorm, 3));
  asphaltGeo.setAttribute('uv', new THREE.Float32BufferAttribute(asphaltUV, 2));
  asphaltGeo.setIndex(ribbonIdx);
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.84,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const asphaltMesh = new THREE.Mesh(asphaltGeo, asphaltMat);
  asphaltMesh.receiveShadow = true;
  root.add(asphaltMesh);

  const curbMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const lcGeo = new THREE.BufferGeometry();
  lcGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbLeftPos, 3));
  lcGeo.setAttribute('color', new THREE.Float32BufferAttribute(curbColorsL, 3));
  lcGeo.setIndex(ribbonIdx);
  lcGeo.computeVertexNormals();
  const lcMesh = new THREE.Mesh(lcGeo, curbMat);
  lcMesh.receiveShadow = true;
  root.add(lcMesh);

  const rcGeo = new THREE.BufferGeometry();
  rcGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbRightPos, 3));
  rcGeo.setAttribute('color', new THREE.Float32BufferAttribute(curbColorsR, 3));
  rcGeo.setIndex(ribbonIdx);
  rcGeo.computeVertexNormals();
  const rcMesh = new THREE.Mesh(rcGeo, curbMat);
  rcMesh.receiveShadow = true;
  root.add(rcMesh);

  // Shared festive architectural materials
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.36, metalness: 0.32 });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.24, metalness: 0.85 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.08 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.72 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x102235,
    roughness: 0.08,
    metalness: 0.3,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.85,
  });

  // Checkered Start / Finish Line & Starting Grid Boxes along the South Straight
  const sf = getRaceTrackPoint(0.07);
  const sfGroup = new THREE.Group();
  sfGroup.position.set(sf.x, 0.14, sf.z);
  sfGroup.rotation.y = sf.yaw;

  const chkCanvas = document.createElement('canvas');
  chkCanvas.width = 256;
  chkCanvas.height = 64;
  const cctx = chkCanvas.getContext('2d')!;
  const sq = 16;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 16; x++) {
      cctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#111827';
      cctx.fillRect(x * sq, y * sq, sq, sq);
    }
  }
  const chkTex = new THREE.CanvasTexture(chkCanvas);
  chkTex.colorSpace = THREE.SRGBColorSpace;
  const chkMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(RACE_TRACK_WIDTH, 4.4),
    new THREE.MeshBasicMaterial({ map: chkTex, polygonOffset: true, polygonOffsetFactor: -4 }),
  );
  chkMesh.rotation.x = -Math.PI / 2;
  sfGroup.add(chkMesh);

  // Starting Grid U-Boxes (P1, P2, P3) painted behind the finish line
  const gridMarkMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const gridOffsets: Array<[number, number]> = [
    [3.6, -11],
    [-3.4, -15],
    [0, -23],
  ];
  gridOffsets.forEach(([gx, gz]) => {
    const front = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.35), gridMarkMat);
    front.rotation.x = -Math.PI / 2;
    front.position.set(gx, 0.01, gz + 2.6);
    sfGroup.add(front);
    [-1.6, 1.6].forEach((side) => {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 3.6), gridMarkMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(gx + side, 0.01, gz + 0.9);
      sfGroup.add(bar);
    });
  });

  // Festive Red & Gold Start/Finish Gantry Arch
  [-halfW - 2.6, halfW + 2.6].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 2.8), darkSlateMat);
    base.position.set(px, 0.6, 0);
    sfGroup.add(base);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 12.2, 1.9), redMat);
    pillar.position.set(px, 6.2, 0);
    pillar.castShadow = true;
    sfGroup.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 2.4), goldMat);
    cap.position.set(px, 12.4, 0);
    sfGroup.add(cap);
  });
  const gantryTex = makeCanvasBanner(
    'KL CNY CIRCUIT 2029',
    '恭喜发财 · MALAYSIA PROTOTYPE GP',
    '#7f1d1d',
    '#f5c542',
    '#fde68a',
  );
  const gantryBeam = new THREE.Mesh(
    new THREE.BoxGeometry(RACE_TRACK_WIDTH + 7.4, 3.2, 1.8),
    [
      redMat,
      redMat,
      goldMat,
      goldMat,
      new THREE.MeshBasicMaterial({ map: gantryTex }),
      new THREE.MeshBasicMaterial({ map: gantryTex }),
    ],
  );
  gantryBeam.position.set(0, 10.8, 0);
  sfGroup.add(gantryBeam);

  // Starting light pods beneath gantry
  for (let i = -2; i <= 2; i++) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.55), darkSlateMat);
    pod.position.set(i * 2.2, 8.2, 0.65);
    sfGroup.add(pod);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.6 }),
    );
    bulb.position.set(i * 2.2, 8.2, 0.96);
    sfGroup.add(bulb);
  }
  root.add(sfGroup);

  // Paved Pit Lane running parallel along north side of the main straight
  const pitLane = new THREE.Mesh(
    new THREE.PlaneGeometry(148, 13),
    new THREE.MeshStandardMaterial({ color: 0x2a2e37, roughness: 0.85, metalness: 0.08 }),
  );
  pitLane.rotation.x = -Math.PI / 2;
  pitLane.position.set(sf.x + 8, 0.075, sf.z - 20.5);
  pitLane.receiveShadow = true;
  root.add(pitLane);

  // Concrete Pit Wall separating main straight from pit lane
  const pitWall = new THREE.Mesh(new THREE.BoxGeometry(108, 1.15, 0.9), whiteMat);
  pitWall.position.set(sf.x + 8, 0.57, sf.z - 13.8);
  pitWall.castShadow = true;
  root.add(pitWall);
  const pitWallStripe = new THREE.Mesh(new THREE.BoxGeometry(108.4, 0.25, 0.96), redMat);
  pitWallStripe.position.set(sf.x + 8, 1.05, sf.z - 13.8);
  root.add(pitWallStripe);

  // Main Grandstand & CNY Canopy along South edge (pushed back cleanly to sf.z + 32)
  const standTex = makeCanvasBanner(
    '迎春接福 · KUALA LUMPUR GRANDSTAND',
    'PRATON · PEROTIGA · BAFOVI',
    '#991b1b',
    '#eab308',
    '#fef08a',
  );
  const stand = new THREE.Group();
  stand.position.set(sf.x + 2, 0, sf.z + 31);
  // Concrete concourse apron under grandstand
  const standApron = new THREE.Mesh(
    new THREE.BoxGeometry(96, 0.16, 26),
    new THREE.MeshStandardMaterial({ color: 0x3f4652, roughness: 0.88 }),
  );
  standApron.position.set(0, 0.08, -2);
  stand.add(standApron);
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(86, 10.5, 16), darkSlateMat);
  standBase.position.y = 5.25;
  standBase.castShadow = true;
  stand.add(standBase);
  const standRoof = new THREE.Mesh(new THREE.BoxGeometry(92, 1.2, 22), redMat);
  standRoof.position.set(0, 15.2, -2.5);
  standRoof.castShadow = true;
  stand.add(standRoof);
  const standRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(93, 0.45, 22.8), goldMat);
  standRoofTrim.position.set(0, 15.9, -2.5);
  stand.add(standRoofTrim);
  for (let c = -3; c <= 3; c++) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 14.8, 0.65), steelMat);
    col.position.set(c * 13.5, 7.4, -10.5);
    stand.add(col);
  }
  const standFascia = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 3.0),
    new THREE.MeshBasicMaterial({ map: standTex }),
  );
  standFascia.position.set(0, 13.8, -13.6);
  standFascia.rotation.y = Math.PI;
  stand.add(standFascia);
  // Tiered seating rows (gold / red alternating)
  for (let r = 0; r < 6; r++) {
    const row = new THREE.Mesh(
      new THREE.BoxGeometry(82, 0.9, 2.2),
      new THREE.MeshStandardMaterial({
        color: r % 2 === 0 ? 0xb91c1c : 0xeab308,
        roughness: 0.6,
      }),
    );
    row.position.set(0, 2.0 + r * 1.45, -5.8 + r * 2.15);
    stand.add(row);
  }
  root.add(stand);

  // Opposite Pit Garage Complex & VIP Paddock Club (pushed back to sf.z - 32)
  const garage = new THREE.Group();
  garage.position.set(sf.x + 8, 0, sf.z - 32);
  const gBody = new THREE.Mesh(new THREE.BoxGeometry(78, 7.4, 13), whiteMat);
  gBody.position.y = 3.7;
  gBody.castShadow = true;
  garage.add(gBody);
  const gUpperGlass = new THREE.Mesh(new THREE.BoxGeometry(76, 3.2, 12.2), glassMat);
  gUpperGlass.position.y = 9.0;
  garage.add(gUpperGlass);
  const gRoof = new THREE.Mesh(new THREE.BoxGeometry(81, 0.85, 14.5), redMat);
  gRoof.position.y = 11.0;
  garage.add(gRoof);
  const gRoofGold = new THREE.Mesh(new THREE.BoxGeometry(81.6, 0.28, 15.0), goldMat);
  gRoofGold.position.y = 11.5;
  garage.add(gRoofGold);
  const pitSignTex = makeCanvasBanner(
    'PRATON · PEROTIGA · BAFOVI GARAGES',
    'MALAYSIA NATIONAL PROTOTYPE PADDOCK',
    '#111827',
    '#eab308',
    '#fef08a',
  );
  const pitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 2.2),
    new THREE.MeshBasicMaterial({ map: pitSignTex }),
  );
  pitSign.position.set(0, 6.2, 6.62);
  garage.add(pitSign);
  for (let b = -3; b <= 3; b++) {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.4, 0.45), darkSlateMat);
    bay.position.set(b * 10.2, 2.2, 6.42);
    garage.add(bay);
  }
  root.add(garage);

  // Race Control & Timing Tower beside the Pit Garage
  const tower = new THREE.Group();
  tower.position.set(sf.x + 56, 0, sf.z - 32);
  const tShaft = new THREE.Mesh(new THREE.BoxGeometry(7.2, 19, 7.2), whiteMat);
  tShaft.position.y = 9.5;
  tShaft.castShadow = true;
  tower.add(tShaft);
  const tStripe = new THREE.Mesh(new THREE.BoxGeometry(7.5, 18.6, 1.4), redMat);
  tStripe.position.set(0, 9.5, 3.0);
  tower.add(tStripe);
  const tPod = new THREE.Mesh(new THREE.BoxGeometry(14, 4.2, 10), glassMat);
  tPod.position.set(0, 17.5, 1.2);
  tower.add(tPod);
  const tCap = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.9, 11.2), goldMat);
  tCap.position.set(0, 19.9, 1.2);
  tower.add(tCap);
  const tFin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 7.5, 8), goldMat);
  tFin.position.set(0, 23.8, 1.2);
  tower.add(tFin);
  root.add(tower);

  // 6 Stadium Floodlight Towers framing the circuit night skyline
  const floodMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  const floodCoords: Array<[number, number, number]> = [
    [-110, 134, -0.4], [85, 134, 0.3], [198, 25, -1.6],
    [120, -120, 2.7], [-80, -124, -2.8], [-200, -10, 1.5],
  ];
  floodCoords.forEach(([ox, oz, ry]) => {
    const fg = new THREE.Group();
    fg.position.set(RACE_TRACK_CENTER.x + ox, 0, RACE_TRACK_CENTER.z + oz);
    fg.rotation.y = ry;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 22, 8), steelMat);
    mast.position.y = 11;
    fg.add(mast);
    const head = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.4, 1.0), darkSlateMat);
    head.position.set(0, 22.4, 0.4);
    head.rotation.x = 0.28;
    fg.add(head);
    const lamps = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 1.8), floodMat);
    lamps.position.set(0, 22.25, 0.94);
    lamps.rotation.x = 0.28;
    fg.add(lamps);
    root.add(fg);
  });

  // Festive Chinese New Year Arches at 2 key corners
  for (const archU of [0.35, 0.72]) {
    const sp = getRaceTrackPoint(archU);
    const ag = new THREE.Group();
    ag.position.set(sp.x, 0, sp.z);
    ag.rotation.y = sp.yaw;
    [-halfW - 2.6, halfW + 2.6].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.58, 9.6, 10), redMat);
      p.position.set(px, 4.8, 0);
      ag.add(p);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(RACE_TRACK_WIDTH + 7.2, 1.5, 1.0), goldMat);
    beam.position.set(0, 9.6, 0);
    ag.add(beam);
    const archTex = makeCanvasBanner(
      archU < 0.5 ? '龙腾虎跃 · DRAGON BEND' : '新年快乐 · LANTERN HAIRPIN',
      'KL CNY CIRCUIT',
      '#7f1d1d',
      '#f5c542',
      '#fde68a',
    );
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(RACE_TRACK_WIDTH + 2.4, 2.0),
      new THREE.MeshBasicMaterial({ map: archTex, side: THREE.DoubleSide }),
    );
    board.position.set(0, 11.2, 0);
    ag.add(board);
    root.add(ag);
  }

  // Braking marker boards approaching Turn 1 & Lantern Hairpin
  for (const [baseU, labelSet] of [
    [0.145, ['150', '100', '50']],
    [0.645, ['150', '100', '50']],
  ] as const) {
    labelSet.forEach((lbl, idx) => {
      const sp = getRaceTrackPoint(baseU + idx * 0.015);
      const tex = makeCanvasBanner(lbl, 'M', '#111827', '#f59e0b', '#f8fafc', 128, 96);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.2, 0.16),
        new THREE.MeshBasicMaterial({ map: tex }),
      );
      board.position.set(sp.x - sp.nx * (halfW + 3.4), 1.35, sp.z - sp.nz * (halfW + 3.4));
      board.rotation.y = sp.yaw;
      root.add(board);
    });
  }

  // Dual-side Instanced Safety Barriers & CNY Lantern Poles (fast rendering!)
  const barrierPositions: Array<{ x: number; z: number; yaw: number; red: boolean }> = [];
  const lanternPositions: Array<{ x: number; z: number }> = [];
  const fencePosts: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < n; i += 2) {
    const s = samples[i];
    // Leave gap on the north (-nx) side along the pit lane entry/garage straight
    const inPitWindow = s.z > sf.z - 14 && s.z < sf.z + 14 && s.x > sf.x - 66 && s.x < sf.x + 82;
    const isRed = Math.floor(i / 2) % 2 === 0;
    // Outer (+nx) safety barrier
    barrierPositions.push({
      x: s.x + s.nx * (halfW + 4.4),
      z: s.z + s.nz * (halfW + 4.4),
      yaw: s.yaw,
      red: isRed,
    });
    // Inner (-nx) safety barrier (skip right at pit lane opening)
    if (!inPitWindow) {
      barrierPositions.push({
        x: s.x - s.nx * (halfW + 4.4),
        z: s.z - s.nz * (halfW + 4.4),
        yaw: s.yaw,
        red: !isRed,
      });
    }
    if (i % 6 === 0) {
      fencePosts.push({ x: s.x + s.nx * (halfW + 4.9), z: s.z + s.nz * (halfW + 4.9) });
    }
    if (i % 10 === 0) {
      lanternPositions.push({
        x: s.x + s.nx * (halfW + 5.6),
        z: s.z + s.nz * (halfW + 5.6),
      });
      if (!inPitWindow) {
        lanternPositions.push({
          x: s.x - s.nx * (halfW + 5.6),
          z: s.z - s.nz * (halfW + 5.6),
        });
      }
    }
  }

  const barrierGeo = new THREE.BoxGeometry(0.95, 1.15, 4.1);
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.52 });
  const barrierInst = new THREE.InstancedMesh(barrierGeo, barrierMat, barrierPositions.length);
  const dummy = new THREE.Object3D();
  const cWhite = new THREE.Color(0xf1f5f9);
  const cRed = new THREE.Color(0xdc2626);
  barrierPositions.forEach((bp, idx) => {
    dummy.position.set(bp.x, 0.58, bp.z);
    dummy.rotation.set(0, bp.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    barrierInst.setMatrixAt(idx, dummy.matrix);
    barrierInst.setColorAt(idx, bp.red ? cRed : cWhite);
  });
  barrierInst.instanceMatrix.needsUpdate = true;
  if (barrierInst.instanceColor) barrierInst.instanceColor.needsUpdate = true;
  barrierInst.computeBoundingSphere();
  root.add(barrierInst);

  // Catch-fence steel posts
  const fenceGeo = new THREE.BoxGeometry(0.18, 3.6, 0.18);
  const fenceInst = new THREE.InstancedMesh(fenceGeo, steelMat, fencePosts.length);
  fencePosts.forEach((fp, idx) => {
    dummy.position.set(fp.x, 1.8, fp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    fenceInst.setMatrixAt(idx, dummy.matrix);
  });
  fenceInst.computeBoundingSphere();
  root.add(fenceInst);

  // Trackside CNY glowing lantern poles (instanced poles + globes)
  const poleGeo = new THREE.CylinderGeometry(0.14, 0.18, 6.2, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 });
  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lanternPositions.length);
  const globeGeo = new THREE.SphereGeometry(0.62, 10, 8);
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xff3b30,
    emissiveIntensity: 1.5,
    roughness: 0.35,
  });
  const globeInst = new THREE.InstancedMesh(globeGeo, globeMat, lanternPositions.length);
  lanternPositions.forEach((lp, idx) => {
    dummy.position.set(lp.x, 3.1, lp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(lp.x, 6.5, lp.z);
    dummy.scale.set(1.0, 1.25, 1.0);
    dummy.updateMatrix();
    globeInst.setMatrixAt(idx, dummy.matrix);
  });
  poleInst.computeBoundingSphere();
  globeInst.computeBoundingSphere();
  root.add(poleInst);
  root.add(globeInst);

  // Instanced Cherry Blossom Trees around the infield & outer circuit (all clear of tarmac!)
  const treeCoords: Array<[number, number, number]> = [
    [-82, -16, 1.2], [-45, 22, 1.05], [22, -26, 1.25], [64, 16, 1.1],
    [104, -22, 1.15], [-125, 18, 1.05], [-222, -88, 1.35], [-222, 24, 1.25],
    [222, -45, 1.25], [222, 55, 1.2], [0, -148, 1.3], [-95, -148, 1.2],
    [95, -148, 1.2], [-168, 146, 1.15], [168, 146, 1.25], [90, 152, 1.1],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 4.4, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  const canopyGeo = new THREE.DodecahedronGeometry(3.4, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.85 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
  treeCoords.forEach(([ox, oz, sc], idx) => {
    const wx = RACE_TRACK_CENTER.x + ox;
    const wz = RACE_TRACK_CENTER.z + oz;
    dummy.position.set(wx, 2.2 * sc, wz);
    dummy.rotation.set(0, idx * 0.9, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(wx, 5.5 * sc, wz);
    dummy.scale.set(sc * 1.1, sc * 0.85, sc * 1.1);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(idx, dummy.matrix);
  });
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  root.add(trunkInst);
  root.add(canopyInst);

  // Centerpiece golden CNY Pagoda monument in the infield
  const pagoda = new THREE.Group();
  pagoda.position.set(RACE_TRACK_CENTER.x - 10, 0, RACE_TRACK_CENTER.z - 22);
  const pagPlinth = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.6, 0.9, 8), darkSlateMat);
  pagPlinth.position.y = 0.45;
  pagoda.add(pagPlinth);
  for (let tier = 0; tier < 3; tier++) {
    const s = 1 - tier * 0.24;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(8 * s, 4.2, 8 * s),
      tier % 2 === 0 ? redMat : new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }),
    );
    wall.position.y = 3.0 + tier * 4.5;
    pagoda.add(wall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.4 * s, 2.3, 4), goldMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.9 + tier * 4.5;
    pagoda.add(roof);
  }
  root.add(pagoda);

  return root;
}

export interface RaceShowcaseSlot {
  id: PrototypeVehicleType;
  turntable: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  spotTargetY: number;
  baseX: number;
}

export interface RaceShowcaseStage {
  group: THREE.Group;
  slots: RaceShowcaseSlot[];
}

/**
 * Elevated glossy black-and-gold CNY paddock turntable stage showing all 3 Malaysian
 * national prototype race cars spinning simultaneously in 3D when the player opens Racing.
 */
export function buildRaceShowcaseStage(): RaceShowcaseStage {
  const group = new THREE.Group();
  group.name = 'race_showcase_stage';

  // Position cleanly east of the Start/Finish gantry (u=0.096) facing east (+X)
  // so the hero camera looks west across all 3 rotating cars with the gantry behind them!
  const sf = getRaceTrackPoint(0.096);
  group.position.set(sf.x, 0.14, sf.z);
  group.rotation.y = sf.yaw;

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x0f141e,
    roughness: 0.28,
    metalness: 0.65,
  });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.22,
    metalness: 0.88,
  });
  const trimRedMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.35,
    metalness: 0.4,
  });

  // Low stepped showcase plinth spanning all 3 cars cleanly inside the 18m main straight
  const base = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.24, 7.0), deckMat);
  base.position.set(0, 0.12, 0);
  base.receiveShadow = true;
  group.add(base);

  const edgeTrim = new THREE.Mesh(new THREE.BoxGeometry(17.65, 0.08, 7.25), trimGoldMat);
  edgeTrim.position.set(0, 0.24, 0);
  group.add(edgeTrim);

  // Subtle celebratory arch strip behind the cars
  const backStrip = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.34, 0.32), trimRedMat);
  backStrip.position.set(0, 0.4, -3.25);
  group.add(backStrip);

  const carDefs: Array<{ id: PrototypeVehicleType; x: number; z: number; initYaw: number }> = [
    { id: 'sertrak29', x: -5.3, z: -0.25, initYaw: 0.55 },
    { id: 'dabest29', x: 0.0, z: 0.65, initYaw: 0.35 },
    { id: 'genetik30', x: 5.3, z: -0.25, initYaw: -0.55 },
  ];

  const slots: RaceShowcaseSlot[] = [];
  for (const cd of carDefs) {
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(2.55, 2.7, 0.2, 32),
      deckMat,
    );
    pedestal.position.set(cd.x, 0.34, cd.z);
    pedestal.receiveShadow = true;
    group.add(pedestal);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.06, 8, 40), ringMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(cd.x, 0.46, cd.z);
    group.add(glowRing);

    const turntable = new THREE.Group();
    turntable.position.set(cd.x, 0.44, cd.z);
    turntable.rotation.y = cd.initYaw;

    const rig = buildPrototypeRaceCar(cd.id);
    turntable.add(rig.group);
    group.add(turntable);

    slots.push({
      id: cd.id,
      turntable,
      ringMat,
      spotTargetY: 0.44,
      baseX: cd.x,
    });
  }

  return { group, slots };
}

