import * as THREE from 'three';
import type { RimStyle } from './types';

export interface RimStyleMeta {
  id: RimStyle;
  label: string;
  shortLabel: string;
  tag: string;
}

export const RIM_STYLES: RimStyleMeta[] = [
  { id: 'split5', label: 'Twin 5-Spoke Y', shortLabel: 'Split-5', tag: 'Sport' },
  { id: 'star5', label: 'Concave 5-Star', shortLabel: '5-Star', tag: 'Muscle' },
  { id: 'multi10', label: '10-Spoke Executive', shortLabel: '10-Spoke', tag: 'Luxury' },
  { id: 'mesh', label: 'BBS Cross-Mesh', shortLabel: 'Mesh', tag: 'Touring' },
  { id: 'deepdish', label: 'Classic Deep-Dish', shortLabel: 'Deep Dish', tag: 'Retro' },
  { id: 'offroad', label: 'Beadlock 6-Spoke', shortLabel: 'Beadlock', tag: '4x4' },
  { id: 'aero', label: 'Turbofan Aero', shortLabel: 'Aero Fan', tag: 'Hyper' },
  { id: 'forged_ring', label: 'Track Center-Lock', shortLabel: 'Center-Lock', tag: 'GT Race' },
];

/**
 * Builds a hollow LatheGeometry tire with realistically rounded sidewalls.
 * Axle is along local X so the inner wheel rim, spokes, rotor, and caliper
 * are 100% visible (never occluded by a solid cylinder cap).
 */
export function buildHollowTireGeometry(
  radius: number,
  width: number,
  rRim: number,
  segments = 28,
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const prof = [
    new THREE.Vector2(rRim, -hw * 0.94),
    new THREE.Vector2(THREE.MathUtils.lerp(rRim, radius, 0.52), -hw),
    new THREE.Vector2(radius * 0.955, -hw * 0.9),
    new THREE.Vector2(radius, -hw * 0.72),
    new THREE.Vector2(radius, hw * 0.72),
    new THREE.Vector2(radius * 0.955, hw * 0.9),
    new THREE.Vector2(THREE.MathUtils.lerp(rRim, radius, 0.52), hw),
    new THREE.Vector2(rRim, hw * 0.94),
  ];
  const geo = new THREE.LatheGeometry(prof, segments);
  geo.rotateZ(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Places a radial spoke centered at distance `midR` along angle `angle` in the YZ plane
 * (rotation around +X by +angle sends local +Y to (0, cos(angle), sin(angle))).
 */
function addRadialSpoke(
  parent: THREE.Group,
  xPos: number,
  angle: number,
  innerR: number,
  outerR: number,
  thicknessX: number,
  widthZ: number,
  mat: THREE.Material,
  tiltX = 0,
  extraYaw = 0,
  concaveTiltZ = 0,
): THREE.Mesh {
  const len = Math.max(0.02, outerR - innerR);
  const midR = (innerR + outerR) * 0.5;
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(thicknessX, len, widthZ), mat);
  spoke.position.set(xPos, Math.cos(angle) * midR, Math.sin(angle) * midR);
  spoke.rotation.order = 'XYZ';
  spoke.rotation.x = angle + tiltX;
  if (extraYaw !== 0) spoke.rotation.y = extraYaw;
  if (concaveTiltZ !== 0) spoke.rotation.z = concaveTiltZ;
  parent.add(spoke);
  return spoke;
}

/**
 * Builds unmistakably distinct 3D rim spoke geometry attached to a wheel group.
 * Axle axis is local X; `outSign` is +1 (right wheels) or -1 (left wheels).
 */
export function buildRimSpokesGroup(
  style: RimStyle,
  rRim: number,
  hw: number,
  outSign: 1 | -1,
  rimMat: THREE.Material,
  rotorMat: THREE.Material,
  accentMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const centerAccent = accentMat ?? rotorMat;

  // Contrast dark barrel recess behind spokes so every rim silhouette pops cleanly
  const backRing = new THREE.Mesh(
    new THREE.RingGeometry(rRim * 0.16, rRim * 0.99, 28),
    new THREE.MeshStandardMaterial({
      color: 0x090b10,
      roughness: 0.85,
      metalness: 0.25,
      side: THREE.DoubleSide,
    }),
  );
  backRing.rotation.y = Math.PI / 2;
  backRing.position.x = outSign * (hw * 0.22);
  g.add(backRing);

  // Outer machined bead/lip flange positioned proud so tire never swallows the rim
  const isDeepDish = style === 'deepdish';
  const isOffroad = style === 'offroad';
  const lipTube = isDeepDish ? rRim * 0.095 : isOffroad ? rRim * 0.115 : rRim * 0.072;
  const lipX = outSign * (isDeepDish ? hw * 0.99 : hw * 0.95);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(rRim * 0.97, lipTube, 10, 32), rimMat);
  lip.rotation.y = Math.PI / 2;
  lip.position.x = lipX;
  g.add(lip);

  // Inner lip barrel depth (shiny bright deep-dish step for deepdish & mesh)
  if (isDeepDish || style === 'mesh') {
    const depthLen = isDeepDish ? hw * 0.82 : hw * 0.34;
    const dishMat = isDeepDish ? rotorMat : rimMat;
    const innerBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(rRim * 0.96, rRim * 0.94, depthLen, 28, 1, true),
      dishMat,
    );
    innerBarrel.rotation.z = Math.PI / 2;
    innerBarrel.position.x = outSign * (hw * (isDeepDish ? 0.62 : 0.82));
    innerBarrel.material = dishMat;
    g.add(innerBarrel);
  }

  // Face plane X depth (recessed deep for deep-dish, proud & dramatic for aero/forged/multi10)
  const faceX = outSign * (isDeepDish ? hw * 0.34 : style === 'aero' ? hw * 0.94 : hw * 0.9);
  const hubX = outSign * (isDeepDish ? hw * 0.42 : style === 'aero' ? hw * 0.98 : isOffroad ? hw * 1.0 : hw * 0.94);

  // Center hub bell & lug pattern
  const hubRadius =
    style === 'forged_ring'
      ? rRim * 0.28
      : style === 'offroad'
        ? rRim * 0.27
        : style === 'aero'
          ? rRim * 0.3
          : style === 'mesh'
            ? rRim * 0.24
            : rRim * 0.21;
  const hubSides = style === 'forged_ring' || style === 'mesh' ? 6 : 16;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(hubRadius * 0.88, hubRadius * 1.12, hw * 0.24, hubSides),
    style === 'forged_ring' || style === 'aero' ? centerAccent : rimMat,
  );
  hub.rotation.z = Math.PI / 2;
  hub.position.x = hubX - outSign * (hw * 0.06);
  g.add(hub);

  // Crisp center emblem cap / locknut face
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(hubRadius * 0.56, hubRadius * 0.56, hw * 0.14, 12),
    style === 'forged_ring' ? rimMat : rotorMat,
  );
  cap.rotation.z = Math.PI / 2;
  cap.position.x = hubX + outSign * (hw * 0.035);
  g.add(cap);

  // 5 small chrome lug nuts for realistic street / muscle / offroad wheels
  if (style !== 'forged_ring' && style !== 'aero') {
    const lugCount = isOffroad ? 6 : 5;
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(
        new THREE.CylinderGeometry(rRim * 0.04, rRim * 0.04, 0.04, 6),
        rotorMat,
      );
      lug.rotation.z = Math.PI / 2;
      lug.position.set(
        hubX + outSign * 0.02,
        Math.cos(a) * rRim * 0.15,
        Math.sin(a) * rRim * 0.15,
      );
      g.add(lug);
    }
  }

  if (style === 'split5') {
    // 5 dramatic concave forked Y-spokes (real BMW M / AMG / Huracan style!)
    for (let i = 0; i < 5; i++) {
      const base = (i / 5) * Math.PI * 2;
      // Short thick trunk from hub
      addRadialSpoke(g, faceX - outSign * 0.015, base, hubRadius * 0.72, rRim * 0.44, 0.044, rRim * 0.125, rimMat);
      // Forked V-arms fanning out cleanly to the outer lip
      [-1, 1].forEach((side) => {
        const innerA = base + side * 0.06;
        const outerA = base + side * 0.36;
        const p1y = Math.cos(innerA) * rRim * 0.38;
        const p1z = Math.sin(innerA) * rRim * 0.38;
        const p2y = Math.cos(outerA) * rRim * 0.96;
        const p2z = Math.sin(outerA) * rRim * 0.96;
        const dy = p2y - p1y;
        const dz = p2z - p1z;
        const len = Math.hypot(dy, dz);
        const ang = Math.atan2(dz, dy);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.038, len, rRim * 0.088), rimMat);
        arm.position.set(faceX, (p1y + p2y) * 0.5, (p1z + p2z) * 0.5);
        arm.rotation.x = ang;
        g.add(arm);
      });
    }
  } else if (style === 'star5') {
    // Ultra-bold muscular wide tapered 5-spoke star (TE37 / Hellcat / Koenigsegg 5-spoke!)
    const starShape = new THREE.Shape();
    const outerR = rRim * 0.96;
    const innerR = hubRadius * 0.85;
    starShape.moveTo(-rRim * 0.155, innerR);
    starShape.lineTo(-rRim * 0.105, outerR);
    starShape.lineTo(rRim * 0.105, outerR);
    starShape.lineTo(rRim * 0.155, innerR);
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    starGeo.translate(0, 0, -0.024);
    starGeo.rotateY(Math.PI / 2);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(starGeo, rimMat);
      spoke.position.x = faceX - outSign * 0.005;
      spoke.rotation.x = a;
      g.add(spoke);

      // Machined bright center crease along each thick spoke
      addRadialSpoke(g, faceX + outSign * 0.028, a, rRim * 0.28, rRim * 0.84, 0.014, rRim * 0.045, rotorMat);
    }
  } else if (style === 'multi10') {
    // Sleek crisp 10-spoke executive turbine (Cadillac / Alpina / Mercedes luxury)
    const innerCollar = new THREE.Mesh(
      new THREE.TorusGeometry(rRim * 0.36, rRim * 0.032, 8, 28),
      rimMat,
    );
    innerCollar.rotation.y = Math.PI / 2;
    innerCollar.position.x = faceX + outSign * 0.008;
    g.add(innerCollar);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      addRadialSpoke(g, faceX, a, hubRadius * 0.72, rRim * 0.96, 0.038, rRim * 0.068, rimMat);
      // Alternating subtle machined bevel strip
      if (i % 2 === 0) {
        addRadialSpoke(g, faceX + outSign * 0.022, a, rRim * 0.36, rRim * 0.92, 0.01, rRim * 0.026, rotorMat);
      }
    }
  } else if (style === 'mesh') {
    // Iconic BBS RS cross-lace golden/bronze honeycomb mesh + stepped silver lip
    const laceR1 = hubRadius * 0.9;
    const laceR2 = rRim * 0.93;
    const midRing = new THREE.Mesh(
      new THREE.TorusGeometry(rRim * 0.62, rRim * 0.028, 6, 28),
      rimMat,
    );
    midRing.rotation.y = Math.PI / 2;
    midRing.position.x = faceX - outSign * 0.01;
    g.add(midRing);

    const pairs = 10;
    for (let i = 0; i < pairs; i++) {
      const base = (i / pairs) * Math.PI * 2;
      [-1, 1].forEach((s) => {
        const a1 = base;
        const a2 = base + s * 0.42;
        const y1 = Math.cos(a1) * laceR1;
        const z1 = Math.sin(a1) * laceR1;
        const y2 = Math.cos(a2) * laceR2;
        const z2 = Math.sin(a2) * laceR2;
        const dy = y2 - y1;
        const dz = z2 - z1;
        const len = Math.hypot(dy, dz);
        const ang = Math.atan2(dz, dy);
        const wire = new THREE.Mesh(new THREE.BoxGeometry(0.032, len, rRim * 0.045), rimMat);
        wire.position.set(faceX - outSign * 0.012, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
        wire.rotation.x = ang;
        g.add(wire);
      });
    }
    // Bright outer step rivet ring
    const rivetBand = new THREE.Mesh(
      new THREE.TorusGeometry(rRim * 0.91, rRim * 0.026, 8, 28),
      rotorMat,
    );
    rivetBand.rotation.y = Math.PI / 2;
    rivetBand.position.x = outSign * (hw * 0.93);
    g.add(rivetBand);
  } else if (style === 'deepdish') {
    // Classic retro stance deep-dish: massive recessed polished barrel + 5 chunky dish spokes + rivets
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      addRadialSpoke(g, faceX, a, hubRadius * 0.68, rRim * 0.92, 0.056, rRim * 0.23, rimMat);
      // Center recessed slot accent for authentic Work Meister / SSR vibe
      addRadialSpoke(g, faceX + outSign * 0.028, a, rRim * 0.34, rRim * 0.78, 0.014, rRim * 0.06, centerAccent);
    }
    // 16 bright perimeter bolts sitting right on the deep dish step
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rivet = new THREE.Mesh(
        new THREE.CylinderGeometry(rRim * 0.028, rRim * 0.028, 0.036, 6),
        rotorMat,
      );
      rivet.rotation.z = Math.PI / 2;
      rivet.position.set(
        outSign * (hw * 0.93),
        Math.cos(a) * rRim * 0.91,
        Math.sin(a) * rRim * 0.91,
      );
      g.add(rivet);
    }
  } else if (style === 'offroad') {
    // Rugged TRD Pro / Method Beadlock: heavy 6-hole ring, thick notched clamp ring & 16 hex bolts!
    const clampRing = new THREE.Mesh(
      new THREE.TorusGeometry(rRim * 0.91, rRim * 0.088, 10, 28),
      rotorMat,
    );
    clampRing.rotation.y = Math.PI / 2;
    clampRing.position.x = outSign * (hw * 0.94);
    g.add(clampRing);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addRadialSpoke(g, faceX, a, hubRadius * 0.72, rRim * 0.9, 0.064, rRim * 0.22, rimMat);
      // Recessed weight cutout ridge
      addRadialSpoke(g, faceX + outSign * 0.03, a, rRim * 0.34, rRim * 0.74, 0.016, rRim * 0.055, centerAccent);
    }
    // 16 heavy hex beadlock ring bolts around the outer clamp
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(rRim * 0.042, rRim * 0.042, 0.05, 6),
        rimMat,
      );
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(
        outSign * (hw * 1.02),
        Math.cos(a) * rRim * 0.91,
        Math.sin(a) * rRim * 0.91,
      );
      g.add(bolt);
    }
  } else if (style === 'aero') {
    // Hypercar / Rally Turbofan Disc: unmistakable solid sculpted disc with swept cooling vanes!
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(rRim * 0.94, rRim * 0.94, hw * 0.14, 32),
      rimMat,
    );
    disc.rotation.z = Math.PI / 2;
    disc.position.x = faceX - outSign * (hw * 0.06);
    g.add(disc);

    // Contrasting outer shroud ring
    const shroud = new THREE.Mesh(
      new THREE.TorusGeometry(rRim * 0.76, rRim * 0.045, 8, 32),
      centerAccent,
    );
    shroud.rotation.y = Math.PI / 2;
    shroud.position.x = faceX + outSign * 0.016;
    g.add(shroud);

    // 12 sculpted angled turbine fins standing proud off the aero disc face
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, rRim * 0.56, rRim * 0.085),
        i % 2 === 0 ? rotorMat : rimMat,
      );
      fin.position.set(
        faceX + outSign * 0.022,
        Math.cos(a) * rRim * 0.61,
        Math.sin(a) * rRim * 0.61,
      );
      fin.rotation.x = a + 0.42;
      g.add(fin);
    }

    // Center aero turbine cap ring
    const capRing = new THREE.Mesh(
      new THREE.TorusGeometry(hubRadius * 1.05, rRim * 0.028, 8, 24),
      rotorMat,
    );
    capRing.rotation.y = Math.PI / 2;
    capRing.position.x = hubX + outSign * 0.04;
    g.add(capRing);
  } else {
    // 'forged_ring' — Motorsport GT Center-Lock: bright anodized outer pinstripe ring + twin-strut 6-spoke + giant hex nut!
    const outerStripe = new THREE.Mesh(
      new THREE.TorusGeometry(rRim * 0.94, rRim * 0.042, 8, 32),
      centerAccent,
    );
    outerStripe.rotation.y = Math.PI / 2;
    outerStripe.position.x = outSign * (hw * 0.98);
    g.add(outerStripe);

    const innerBrace = new THREE.Mesh(
      new THREE.TorusGeometry(rRim * 0.54, rRim * 0.036, 8, 28),
      rimMat,
    );
    innerBrace.rotation.y = Math.PI / 2;
    innerBrace.position.x = faceX + outSign * 0.008;
    g.add(innerBrace);

    for (let i = 0; i < 6; i++) {
      const base = (i / 6) * Math.PI * 2;
      [-0.08, 0.08].forEach((offset) => {
        addRadialSpoke(g, faceX, base + offset, hubRadius * 0.85, rRim * 0.95, 0.04, rRim * 0.056, rimMat);
      });
    }

    // Giant anodized center-lock hex nut
    const lockNut = new THREE.Mesh(
      new THREE.CylinderGeometry(rRim * 0.16, rRim * 0.18, hw * 0.24, 6),
      centerAccent,
    );
    lockNut.rotation.z = Math.PI / 2;
    lockNut.position.x = hubX + outSign * 0.045;
    g.add(lockNut);
  }

  return g;
}
